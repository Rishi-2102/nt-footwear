from django.conf import settings
from django.contrib import admin
from django.urls import include, path, re_path
from django.views.static import serve

from .views import HealthView, LatestEventView, event_stream_view

urlpatterns = [
    path('django-admin/', admin.site.urls),
    path('api/health/', HealthView.as_view(), name='api-health'),
    path('api/events/stream/', event_stream_view, name='api-events-stream'),
    path('api/events/latest/', LatestEventView.as_view(), name='api-events-latest'),
    path('api/auth/', include('accounts.urls')),
    path('api/', include('catalog.urls')),
    path('api/', include('orders.urls')),
    path('api/', include('support.urls')),
    path('api/admin/', include('nt_footwear.admin_urls')),
    re_path(r'^media/(?P<path>.*)$', serve, {'document_root': settings.MEDIA_ROOT}),
]
