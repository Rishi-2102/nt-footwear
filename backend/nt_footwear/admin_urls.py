from django.urls import path
from .admin_views import (
    AdminCouponDetailView,
    AdminCouponListCreateView,
    AdminCustomerListView,
    AdminOrderDetailView,
    AdminOrderListView,
    AdminProductDetailView,
    AdminProductExportCSVView,
    AdminProductListCreateView,
    AdminProductRestockView,
    AdminStatsView,
)

urlpatterns = [
    path('stats/', AdminStatsView.as_view(), name='admin-stats'),
    path('products/', AdminProductListCreateView.as_view(), name='admin-product-list'),
    path('products/export-csv/', AdminProductExportCSVView.as_view(), name='admin-product-export-csv'),
    path('products/<int:pk>/', AdminProductDetailView.as_view(), name='admin-product-detail'),
    path('products/<int:pk>/restock/', AdminProductRestockView.as_view(), name='admin-product-restock'),
    path('orders/', AdminOrderListView.as_view(), name='admin-order-list'),
    path('orders/<int:pk>/', AdminOrderDetailView.as_view(), name='admin-order-detail'),
    path('customers/', AdminCustomerListView.as_view(), name='admin-customer-list'),
    path('coupons/', AdminCouponListCreateView.as_view(), name='admin-coupon-list'),
    path('coupons/<int:pk>/', AdminCouponDetailView.as_view(), name='admin-coupon-detail'),
]
