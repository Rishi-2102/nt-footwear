from datetime import timedelta
from decimal import Decimal, InvalidOperation
from django.db.models import Q
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import generics, status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Product, Review, WishlistItem
from .pagination import StandardResultsSetPagination
from .serializers import ProductDetailSerializer, ProductSerializer, ReviewSerializer, WishlistItemSerializer


def get_product_by_slug_or_id(slug_or_id):
    if str(slug_or_id).isdigit():
        obj = Product.objects.prefetch_related('size_stocks', 'reviews').filter(pk=int(slug_or_id)).first()
        if obj:
            return obj
    return get_object_or_404(Product.objects.prefetch_related('size_stocks', 'reviews'), slug=slug_or_id)


class ProductListView(generics.ListAPIView):
    permission_classes = [AllowAny]
    serializer_class = ProductSerializer
    pagination_class = StandardResultsSetPagination

    def get_queryset(self):
        qs = Product.objects.prefetch_related('size_stocks').all()
        params = self.request.query_params

        category = (params.get('category') or '').strip().lower()
        if category and category != 'all':
            cats = [c.strip() for c in category.split(',') if c.strip()]
            qs = qs.filter(category__in=cats)

        style = (params.get('style') or '').strip().lower()
        if style and style != 'all':
            styles = [s.strip() for s in style.split(',') if s.strip()]
            qs = qs.filter(style__in=styles)

        collection = (params.get('collection') or '').strip().lower()
        if collection:
            if collection in ('new_arrival', 'new-arrivals', 'new_arrivals', 'new'):
                qs = qs.filter(is_new_arrival=True)
            elif collection in ('best_seller', 'best-sellers', 'best_sellers', 'bestseller'):
                qs = qs.filter(is_best_seller=True)
            elif collection in ('limited', 'limited_edition', 'limited-edition'):
                qs = qs.filter(is_limited_edition=True)
            elif collection == 'sustainable':
                qs = qs.filter(is_sustainable=True)
            elif collection in ('women-kids', 'women_kids'):
                qs = qs.filter(category__in=['women', 'kids'])

        size = (params.get('size') or '').strip()
        if size:
            sizes = [s.strip() for s in size.split(',') if s.strip()]
            qs = qs.filter(size_stocks__size__in=sizes, size_stocks__quantity__gt=0).distinct()

        min_price = params.get('min_price')
        if min_price:
            try:
                qs = qs.filter(price__gte=Decimal(min_price))
            except (InvalidOperation, ValueError):
                pass

        max_price = params.get('max_price')
        if max_price:
            try:
                qs = qs.filter(price__lte=Decimal(max_price))
            except (InvalidOperation, ValueError):
                pass

        color = (params.get('color') or '').strip()
        if color:
            colors = [c.strip() for c in color.split(',') if c.strip()]
            color_q = Q()
            for c in colors:
                color_q |= Q(color_name__icontains=c)
            qs = qs.filter(color_q)

        min_rating = params.get('min_rating')
        if min_rating:
            try:
                qs = qs.filter(rating__gte=Decimal(min_rating))
            except (InvalidOperation, ValueError):
                pass

        min_discount = params.get('min_discount')
        if min_discount:
            try:
                qs = qs.filter(discount_percent__gte=int(min_discount))
            except ValueError:
                pass

        arrival_days = params.get('arrival_days')
        if arrival_days:
            try:
                days = int(arrival_days)
                cutoff = timezone.now() - timedelta(days=days)
                qs = qs.filter(created_at__gte=cutoff)
            except ValueError:
                pass

        badge = (params.get('badge') or '').strip()
        if badge:
            badges = [b.strip().upper() for b in badge.split(',') if b.strip()]
            qs = qs.filter(badge__in=badges)

        age_group = (params.get('age_group') or '').strip().lower()
        if age_group:
            ages = [a.strip() for a in age_group.split(',') if a.strip()]
            qs = qs.filter(age_group__in=ages)

        search = (params.get('search') or '').strip()
        if search:
            qs = qs.filter(
                Q(name__icontains=search)
                | Q(sku__icontains=search)
                | Q(description__icontains=search)
                | Q(style__icontains=search)
                | Q(color_name__icontains=search)
                | Q(category__icontains=search)
            )

        sort = (params.get('sort') or '').strip().lower()
        if sort in ('price_asc', 'price'):
            qs = qs.order_by('price', 'id')
        elif sort in ('price_desc', '-price'):
            qs = qs.order_by('-price', 'id')
        elif sort in ('rating', 'top_rated', '-rating'):
            qs = qs.order_by('-rating', '-review_count', 'id')
        elif sort in ('best_seller', 'popular', 'bestsellers'):
            qs = qs.order_by('-is_best_seller', '-review_count', '-rating', 'id')
        elif sort in ('discount', '-discount'):
            qs = qs.order_by('-discount_percent', '-rating', 'id')
        elif sort in ('newest', '-created_at', 'featured', ''):
            qs = qs.order_by('-created_at', 'id')

        return qs


class ProductDetailView(APIView):
    permission_classes = [AllowAny]

    def get(self, request, slug_or_id):
        product = get_product_by_slug_or_id(slug_or_id)
        return Response(ProductDetailSerializer(product).data)


class ProductReviewView(APIView):
    permission_classes = [AllowAny]

    def get(self, request, slug_or_id):
        product = get_product_by_slug_or_id(slug_or_id)
        return Response(ReviewSerializer(product.reviews.all(), many=True).data)

    def post(self, request, slug_or_id):
        product = get_product_by_slug_or_id(slug_or_id)
        data = request.data.copy()
        if request.user.is_authenticated and not data.get('user_name'):
            data['user_name'] = request.user.full_name or request.user.email
        serializer = ReviewSerializer(data=data)
        serializer.is_valid(raise_exception=True)
        review = serializer.save(
            product=product,
            user=request.user if request.user.is_authenticated else None,
        )
        product.recalculate_rating()
        return Response(
            {
                'review': ReviewSerializer(review).data,
                'rating': str(product.rating),
                'review_count': product.review_count,
            },
            status=status.HTTP_201_CREATED,
        )


class WishlistListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        items = WishlistItem.objects.filter(user=request.user).select_related('product').prefetch_related('product__size_stocks')
        return Response(WishlistItemSerializer(items, many=True).data)


class WishlistToggleView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        product_id = request.data.get('product_id')
        if not product_id:
            return Response({'detail': 'product_id is required.'}, status=status.HTTP_400_BAD_REQUEST)
        product = get_object_or_404(Product, pk=product_id)
        existing = WishlistItem.objects.filter(user=request.user, product=product).first()
        if existing:
            existing.delete()
            wishlisted = False
        else:
            WishlistItem.objects.create(user=request.user, product=product)
            wishlisted = True

        product_ids = list(
            WishlistItem.objects.filter(user=request.user).values_list('product_id', flat=True)
        )
        return Response({'wishlisted': wishlisted, 'product_id': product.id, 'wishlist_ids': product_ids})
