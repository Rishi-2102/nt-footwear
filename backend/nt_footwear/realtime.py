"""Thread-safe in-process event bus for NT Footwear real-time SSE updates."""
from collections import deque
import threading
from django.utils import timezone

_lock = threading.Lock()
_cond = threading.Condition(_lock)
_events = deque(maxlen=500)
_counter = 0


def publish_event(event_type: str, payload: dict | None = None) -> dict:
    """Publish a real-time event and wake all waiting SSE stream consumers."""
    global _counter
    with _cond:
        _counter += 1
        event = {
            'id': _counter,
            'type': event_type,
            'payload': payload or {},
            'timestamp': timezone.now().isoformat(),
        }
        _events.append(event)
        _cond.notify_all()
        return event


def get_latest_event_id() -> int:
    with _lock:
        return _counter


def get_events_since(last_id: int) -> list[dict]:
    with _lock:
        return [e for e in _events if e['id'] > last_id]


def wait_for_events(last_id: int, timeout: float = 15.0) -> list[dict]:
    with _cond:
        pending = [e for e in _events if e['id'] > last_id]
        if pending:
            return pending
        _cond.wait(timeout=timeout)
        return [e for e in _events if e['id'] > last_id]
