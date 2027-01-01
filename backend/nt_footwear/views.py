import json
from django.conf import settings
from django.db import connection
from django.http import StreamingHttpResponse
from django.utils import timezone
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from .realtime import get_events_since, get_latest_event_id, wait_for_events


class HealthView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        db_ok = True
        db_error = ''
        try:
            with connection.cursor() as cursor:
                cursor.execute('SELECT 1')
                cursor.fetchone()
        except Exception as exc:
            db_ok = False
            db_error = str(exc)

        return Response(
            {
                'status': 'ok' if db_ok else 'degraded',
                'service': 'NT Footwear API',
                'database': {
                    'engine': settings.ACTIVE_DB_BACKEND,
                    'vendor': connection.vendor,
                    'connected': db_ok,
                    'fallback_reason': settings.DB_FALLBACK_REASON,
                    'error': db_error,
                },
            }
        )


class LatestEventView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        return Response(
            {
                'event_id': get_latest_event_id(),
                'server_time': timezone.now().isoformat(),
            }
        )


def event_stream_view(request):
    """Server-Sent Events (SSE) endpoint streaming real-time catalog, stock, order, and support updates."""
    raw_last_id = request.GET.get('last_event_id') or request.META.get('HTTP_LAST_EVENT_ID')
    try:
        last_id = int(raw_last_id) if raw_last_id is not None else get_latest_event_id()
    except (TypeError, ValueError):
        last_id = get_latest_event_id()

    def stream():
        nonlocal last_id
        try:
            handshake = {
                'id': last_id,
                'type': 'connected',
                'payload': {'server_time': timezone.now().isoformat()},
                'timestamp': timezone.now().isoformat(),
            }
            yield f'id: {last_id}\ndata: {json.dumps(handshake)}\n\n'

            # Flush any events published between last_event_id and connect
            backlog = get_events_since(last_id)
            for evt in backlog:
                last_id = evt['id']
                yield f"id: {evt['id']}\ndata: {json.dumps(evt)}\n\n"

            while True:
                events = wait_for_events(last_id, timeout=15.0)
                if events:
                    for evt in events:
                        last_id = evt['id']
                        yield f"id: {evt['id']}\ndata: {json.dumps(evt)}\n\n"
                else:
                    yield ': heartbeat\n\n'
        except GeneratorExit:
            return

    response = StreamingHttpResponse(stream(), content_type='text/event-stream')
    response['Cache-Control'] = 'no-cache'
    response['X-Accel-Buffering'] = 'no'
    return response
