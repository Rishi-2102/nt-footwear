from rest_framework import serializers
from .models import Product, ProductSizeStock, Review, WishlistItem


class ProductSizeStockSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductSizeStock
        fields = ('id', 'size', 'quantity')


class ReviewSerializer(serializers.ModelSerializer):
    class Meta:
        model = Review
        fields = ('id', 'user_name', 'rating', 'comment', 'created_at')
        read_only_fields = ('id', 'created_at')


class ProductSerializer(serializers.ModelSerializer):
    size_stocks = ProductSizeStockSerializer(many=True, read_only=True)
    image_url = serializers.ReadOnlyField()
    total_stock = serializers.ReadOnlyField()
    stock_status = serializers.ReadOnlyField()

    class Meta:
        model = Product
        fields = (
            'id',
            'sku',
            'name',
            'slug',
            'brand',
            'category',
            'style',
            'gender_group',
            'age_group',
            'description',
            'price',
            'original_price',
            'discount_percent',
            'color_name',
            'color_hex',
            'available_colors',
            'rating',
            'review_count',
            'badge',
            'is_new_arrival',
            'is_best_seller',
            'is_limited_edition',
            'is_sustainable',
            'image',
            'image_url',
            'total_stock',
            'stock_status',
            'size_stocks',
            'created_at',
        )


class ProductDetailSerializer(ProductSerializer):
    reviews = ReviewSerializer(many=True, read_only=True)

    class Meta(ProductSerializer.Meta):
        fields = ProductSerializer.Meta.fields + ('reviews',)


class WishlistItemSerializer(serializers.ModelSerializer):
    product = ProductSerializer(read_only=True)

    class Meta:
        model = WishlistItem
        fields = ('id', 'product', 'created_at')
