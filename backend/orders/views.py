from django.db import transaction
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from catalog.models import Product, ProductSizeStock
from catalog.serializers import ProductSerializer
from .models import CartItem, Coupon, Order
from .serializers import (
    CartItemSerializer,
    CartSyncSerializer,
    CartValidateSerializer,
    CouponValidateSerializer,
    OrderCreateSerializer,
    OrderSerializer,
)


class CouponValidateView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = CouponValidateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        code = serializer.validated_data['code'].strip().upper()
        subtotal = serializer.validated_data['subtotal']

        coupon = Coupon.objects.filter(code__iexact=code).first()
        if not coupon:
            return Response(
                {'valid': False, 'detail': f'Coupon "{code}" not found.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        discount_amount, err = coupon.evaluate(subtotal)
        if err:
            return Response({'valid': False, 'detail': err}, status=status.HTTP_400_BAD_REQUEST)

        return Response(
            {
                'valid': True,
                'code': coupon.code,
                'discount_type': coupon.discount_type,
                'discount_value': str(coupon.discount_value),
                'discount_amount': str(discount_amount),
                'message': f'Coupon {coupon.code} applied! You save ₹{discount_amount}.',
            }
        )


class OrderListCreateView(APIView):
    def get_permissions(self):
        if self.request.method == 'GET':
            return [IsAuthenticated()]
        return [AllowAny()]

    def get(self, request):
        orders = Order.objects.filter(user=request.user).prefetch_related('items__product')
        return Response(OrderSerializer(orders, many=True).data)

    def post(self, request):
        serializer = OrderCreateSerializer(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)
        order = serializer.save()
        return Response(OrderSerializer(order).data, status=status.HTTP_201_CREATED)


class OrderTrackView(APIView):
    permission_classes = [AllowAny]

    def get(self, request, order_number):
        order = get_object_or_404(
            Order.objects.prefetch_related('items__product'),
            order_number__iexact=order_number.strip(),
        )
        return Response(OrderSerializer(order).data)


class CartView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        cart_items = (
            CartItem.objects.filter(user=request.user)
            .select_related('product')
            .prefetch_related('product__size_stocks')
        )
        return Response({'items': CartItemSerializer(cart_items, many=True).data})

    def delete(self, request):
        CartItem.objects.filter(user=request.user).delete()
        return Response({'items': []})


class CartSyncView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = CartSyncSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        items_data = serializer.validated_data['items']
        mode = serializer.validated_data['mode']

        with transaction.atomic():
            if mode == 'replace':
                CartItem.objects.filter(user=request.user).delete()

            for item in items_data:
                product = Product.objects.filter(pk=item['product_id']).first()
                if not product:
                    continue
                size_label = item['size'].strip()
                qty = item['quantity']
                if mode == 'replace':
                    CartItem.objects.update_or_create(
                        user=request.user,
                        product=product,
                        size=size_label,
                        defaults={'quantity': qty},
                    )
                else:
                    existing = CartItem.objects.filter(
                        user=request.user, product=product, size=size_label
                    ).first()
                    if existing:
                        existing.quantity = existing.quantity + qty
                        existing.save(update_fields=['quantity', 'updated_at'])
                    else:
                        CartItem.objects.create(
                            user=request.user,
                            product=product,
                            size=size_label,
                            quantity=qty,
                        )

        cart_items = (
            CartItem.objects.filter(user=request.user)
            .select_related('product')
            .prefetch_related('product__size_stocks')
        )
        return Response({'items': CartItemSerializer(cart_items, many=True).data})


class CartValidateView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = CartValidateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        items_data = serializer.validated_data['items']

        errors = []
        validated_items = []
        is_valid = True

        for item in items_data:
            pid = item['product_id']
            size_label = item['size'].strip()
            req_qty = item['quantity']

            product = Product.objects.prefetch_related('size_stocks').filter(pk=pid).first()
            if not product:
                is_valid = False
                errors.append(
                    {
                        'product_id': pid,
                        'size': size_label,
                        'requested_quantity': req_qty,
                        'available_quantity': 0,
                        'message': f'Product #{pid} is no longer available.',
                    }
                )
                continue

            stock = ProductSizeStock.objects.filter(product=product, size=size_label).first()
            avail = stock.quantity if stock else 0

            if avail < req_qty:
                is_valid = False
                msg = (
                    f'{product.name} ({size_label}) is out of stock.'
                    if avail == 0
                    else f'Only {avail} pair(s) left for {product.name} ({size_label}); you requested {req_qty}.'
                )
                errors.append(
                    {
                        'product_id': pid,
                        'size': size_label,
                        'requested_quantity': req_qty,
                        'available_quantity': avail,
                        'message': msg,
                    }
                )

            validated_items.append(
                {
                    'product_id': pid,
                    'size': size_label,
                    'quantity': req_qty,
                    'available_quantity': avail,
                    'in_stock': avail >= req_qty,
                    'product': ProductSerializer(product).data,
                }
            )

        return Response(
            {
                'valid': is_valid,
                'errors': errors,
                'items': validated_items,
            }
        )
