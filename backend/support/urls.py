from django.urls import path
from .views import ContactCreateView, NewsletterSubscribeView

urlpatterns = [
    path('contact/', ContactCreateView.as_view(), name='support-contact'),
    path('newsletter/', NewsletterSubscribeView.as_view(), name='support-newsletter'),
]
