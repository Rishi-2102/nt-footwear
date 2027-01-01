from django.urls import path
from .views import (
    CartSyncView,
    CartValidateView,
    CartView,
    CouponValidateView,
    OrderListCreateView,
    OrderTrackView,
)

urlpatterns = [
    path('coupons/validate/', CouponValidateView.as_view(), name='coupon-validate'),
    path('orders/', OrderListCreateView.as_view(), name='order-list-create'),
    path('orders/track/<str:order_number>/', OrderTrackView.as_view(), name='order-track'),
    path('cart/', CartView.as_view(), name='cart-detail'),
    path('cart/sync/', CartSyncView.as_view(), name='cart-sync'),
    path('cart/validate/', CartValidateView.as_view(), name='cart-validate'),
]
