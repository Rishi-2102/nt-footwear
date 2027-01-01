from django.urls import path
from .views import (
    ProductDetailView,
    ProductListView,
    ProductReviewView,
    WishlistListView,
    WishlistToggleView,
)

urlpatterns = [
    path('products/', ProductListView.as_view(), name='product-list'),
    path('products/<str:slug_or_id>/', ProductDetailView.as_view(), name='product-detail'),
    path('products/<str:slug_or_id>/reviews/', ProductReviewView.as_view(), name='product-reviews'),
    path('wishlist/', WishlistListView.as_view(), name='wishlist-list'),
    path('wishlist/toggle/', WishlistToggleView.as_view(), name='wishlist-toggle'),
]
