from decimal import Decimal
from django.db import transaction
from rest_framework import serializers
from catalog.models import ProductSizeStock
from catalog.serializers import ProductSerializer
from nt_footwear.realtime import publish_event
from .models import CartItem, Coupon, Order, OrderItem


class CouponSerializer(serializers.ModelSerializer):
    class Meta:
        model = Coupon
        fields = ('id', 'code', 'discount_type', 'discount_value', 'min_order_amount', 'is_active', 'expiry_date')


class CouponValidateSerializer(serializers.Serializer):
    code = serializers.CharField(max_length=40)
    subtotal = serializers.DecimalField(max_digits=10, decimal_places=2, min_value=Decimal('0.00'))


class CartItemSerializer(serializers.ModelSerializer):
    product = ProductSerializer(read_only=True)

    class Meta:
        model = CartItem
        fields = ('id', 'product', 'size', 'quantity')


class CartItemInputSerializer(serializers.Serializer):
    product_id = serializers.IntegerField()
    size = serializers.CharField(max_length=20)
    quantity = serializers.IntegerField(min_value=1)


class CartSyncSerializer(serializers.Serializer):
    items = CartItemInputSerializer(many=True)
    mode = serializers.ChoiceField(choices=['merge', 'replace'], default='merge')


class CartValidateSerializer(serializers.Serializer):
    items = CartItemInputSerializer(many=True)


class OrderItemSerializer(serializers.ModelSerializer):
    product_id = serializers.IntegerField(source='product.id', read_only=True, allow_null=True)
    image_url = serializers.SerializerMethodField()

    class Meta:
        model = OrderItem
        fields = (
            'id',
            'product_id',
            'product_name',
            'product_sku',
            'size',
            'quantity',
            'unit_price',
            'line_total',
            'image_url',
        )

    def get_image_url(self, obj):
        if obj.product:
            return obj.product.image_url
        return '/media/shoes/default-shoe.png'


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)

    class Meta:
        model = Order
        fields = (
            'id',
            'order_number',
            'full_name',
            'phone',
            'street_address',
            'area',
            'city',
            'state',
            'pincode',
            'address_type',
            'payment_method',
            'coupon_code',
            'subtotal',
            'shipping_fee',
            'discount_amount',
            'total_amount',
            'status',
            'created_at',
            'items',
        )


class OrderItemInputSerializer(serializers.Serializer):
    product_id = serializers.IntegerField()
    size = serializers.CharField(max_length=20)
    quantity = serializers.IntegerField(min_value=1)


class OrderCreateSerializer(serializers.Serializer):
    full_name = serializers.CharField(max_length=150)
    phone = serializers.CharField(max_length=20)
    street_address = serializers.CharField(max_length=255)
    area = serializers.CharField(max_length=150, required=False, allow_blank=True, default='')
    city = serializers.CharField(max_length=100)
    state = serializers.CharField(max_length=100)
    pincode = serializers.CharField(max_length=10)
    address_type = serializers.ChoiceField(choices=['home', 'work'], default='home')
    payment_method = serializers.ChoiceField(choices=['upi', 'card', 'netbanking', 'cod'], default='upi')
    coupon_code = serializers.CharField(max_length=40, required=False, allow_blank=True, default='')
    items = OrderItemInputSerializer(many=True)

    def validate_items(self, value):
        if not value:
            raise serializers.ValidationError('Order must contain at least one item.')
        return value

    def create(self, validated_data):
        items_data = validated_data.pop('items')
        coupon_code = (validated_data.pop('coupon_code', '') or '').strip().upper()
        request = self.context.get('request')
        user = request.user if request and request.user.is_authenticated else None

        affected_products = {}

        with transaction.atomic():
            subtotal = Decimal('0.00')
            prepared_items = []

            for item in items_data:
                product_id = item['product_id']
                size = item['size'].strip()
                qty = item['quantity']

                stock = (
                    ProductSizeStock.objects.select_for_update()
                    .select_related('product')
                    .filter(product_id=product_id, size=size)
                    .first()
                )
                if not stock:
                    raise serializers.ValidationError(
                        {'items': f'Selected size "{size}" is not available for product #{product_id}.'}
                    )
                if stock.quantity < qty:
                    raise serializers.ValidationError(
                        {
                            'items': (
                                f'Insufficient stock for {stock.product.name} ({size}). '
                                f'Available: {stock.quantity}, Requested: {qty}.'
                            )
                        }
                    )

                stock.quantity -= qty
                stock.save(update_fields=['quantity'])
                affected_products[stock.product.id] = stock.product

                unit_price = stock.product.price
                line_total = (unit_price * qty).quantize(Decimal('0.01'))
                subtotal += line_total
                prepared_items.append(
                    {
                        'product': stock.product,
                        'product_name': stock.product.name,
                        'product_sku': stock.product.sku,
                        'size': size,
                        'quantity': qty,
                        'unit_price': unit_price,
                        'line_total': line_total,
                    }
                )

            shipping_fee = Decimal('0.00') if subtotal >= Decimal('999.00') else Decimal('99.00')
            discount_amount = Decimal('0.00')

            if coupon_code:
                coupon = Coupon.objects.filter(code__iexact=coupon_code).first()
                if not coupon:
                    raise serializers.ValidationError({'coupon_code': f'Invalid coupon code "{coupon_code}".'})
                discount_amount, err = coupon.evaluate(subtotal)
                if err:
                    raise serializers.ValidationError({'coupon_code': err})

            total_amount = max(Decimal('0.00'), subtotal - discount_amount + shipping_fee)
            initial_status = 'pending' if validated_data['payment_method'] == 'cod' else 'confirmed'

            order = Order.objects.create(
                user=user,
                coupon_code=coupon_code,
                subtotal=subtotal,
                shipping_fee=shipping_fee,
                discount_amount=discount_amount,
                total_amount=total_amount,
                status=initial_status,
                **validated_data,
            )

            OrderItem.objects.bulk_create([OrderItem(order=order, **item) for item in prepared_items])

        # Publish real-time notifications after atomic block succeeds
        publish_event(
            'order.created',
            {
                'order_id': order.id,
                'order_number': order.order_number,
                'full_name': order.full_name,
                'total_amount': float(order.total_amount),
                'status': order.status,
                'items_count': len(prepared_items),
            },
        )
        for prod in affected_products.values():
            publish_event(
                'stock.updated',
                {
                    'product_id': prod.id,
                    'sku': prod.sku,
                    'name': prod.name,
                    'total_stock': prod.total_stock,
                    'stock_status': prod.stock_status,
                },
            )

        return Order.objects.prefetch_related('items__product').get(pk=order.pk)
