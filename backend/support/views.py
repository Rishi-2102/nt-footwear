from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from nt_footwear.realtime import publish_event
from .models import NewsletterSubscriber
from .serializers import ContactMessageSerializer


class ContactCreateView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = ContactMessageSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        msg = serializer.save()
        publish_event(
            'contact.received',
            {'full_name': msg.name, 'subject': msg.subject},
        )
        return Response(
            {
                'message': 'Thank you for reaching out! Our team will get back to you within 24 hours.',
                'data': ContactMessageSerializer(msg).data,
            },
            status=status.HTTP_201_CREATED,
        )


class NewsletterSubscribeView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        email = (request.data.get('email') or '').strip().lower()
        if not email or '@' not in email:
            return Response({'email': ['Please provide a valid email address.']}, status=status.HTTP_400_BAD_REQUEST)
        subscriber, created = NewsletterSubscriber.objects.get_or_create(email=email)
        return Response(
            {
                'message': (
                    'Welcome to the NT Footwear Insider Club!'
                    if created
                    else 'You are already subscribed to NT Footwear updates!'
                ),
                'email': subscriber.email,
                'created': created,
            },
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )
