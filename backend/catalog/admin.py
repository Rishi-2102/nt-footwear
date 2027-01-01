from django.contrib import admin
from .models import Product, ProductSizeStock, Review, WishlistItem


class ProductSizeStockInline(admin.TabularInline):
    model = ProductSizeStock
    extra = 1


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ('sku', 'name', 'category', 'style', 'price', 'badge', 'total_stock', 'stock_status')
    list_filter = ('category', 'style', 'badge', 'is_new_arrival', 'is_best_seller')
    search_fields = ('sku', 'name', 'color_name')
    prepopulated_fields = {'slug': ('name',)}
    inlines = [ProductSizeStockInline]


@admin.register(Review)
class ReviewAdmin(admin.ModelAdmin):
    list_display = ('product', 'user_name', 'rating', 'created_at')
    list_filter = ('rating',)


@admin.register(WishlistItem)
class WishlistItemAdmin(admin.ModelAdmin):
    list_display = ('user', 'product', 'created_at')
