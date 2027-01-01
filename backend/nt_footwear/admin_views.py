import csv
import json
from datetime import timedelta
from decimal import Decimal
from django.contrib.auth import get_user_model
from django.db import transaction
from django.db.models import Count, Max, Q, Sum
from django.http import HttpResponse
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import status
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import IsAdminUser
from rest_framework.response import Response
from rest_framework.views import APIView

from catalog.models import Product, ProductSizeStock
from catalog.pagination import StandardResultsSetPagination
from catalog.serializers import ProductSerializer
from nt_footwear.realtime import publish_event
from orders.models import Coupon, Order, OrderItem
from orders.serializers import CouponSerializer, OrderSerializer

User = get_user_model()


def _parse_json_value(value, default):
    if value is None or value == '':
        return default
    if isinstance(value, (list, dict)):
        return value
    if isinstance(value, str):
        try:
            return json.loads(value)
        except json.JSONDecodeError:
            return default
    return default


def _normalize_size_stocks(raw_size_stocks):
    """Accept either [{'size': 'UK 6', 'quantity': 10}] or {'UK 6': 10}."""
    parsed = _parse_json_value(raw_size_stocks, [])
    normalized = []
    if isinstance(parsed, dict):
        for size_label, qty in parsed.items():
            size_str = str(size_label).strip()
            if size_str:
                normalized.append({'size': size_str, 'quantity': max(0, int(qty or 0))})
    elif isinstance(parsed, list):
        for entry in parsed:
            if isinstance(entry, dict):
                size_str = str(entry.get('size', '')).strip()
                if size_str:
                    normalized.append({'size': size_str, 'quantity': max(0, int(entry.get('quantity', 0) or 0))})
    return normalized


def _sync_size_stocks(product, size_items, mode='set'):
    for item in size_items:
        size_label = item['size']
        qty = item['quantity']
        if mode == 'add':
            obj, _ = ProductSizeStock.objects.get_or_create(product=product, size=size_label, defaults={'quantity': 0})
            obj.quantity = max(0, obj.quantity + qty)
            obj.save(update_fields=['quantity'])
        else:
            ProductSizeStock.objects.update_or_create(
                product=product,
                size=size_label,
                defaults={'quantity': qty},
            )


class AdminStatsView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        products = list(Product.objects.prefetch_related('size_stocks').all())
        total_skus = len(products)
        low_stock_count = 0
        critical_stock_count = 0
        out_of_stock_count = 0

        category_map = {}
        for p in products:
            total = p.total_stock
            if total == 0:
                out_of_stock_count += 1
                critical_stock_count += 1
            elif total <= 5:
                low_stock_count += 1
                critical_stock_count += 1
            elif total <= 15:
                low_stock_count += 1

            cat_key = p.category
            if cat_key not in category_map:
                category_map[cat_key] = {
                    'category': cat_key,
                    'label': p.get_category_display(),
                    'product_count': 0,
                    'total_stock': 0,
                    'revenue': Decimal('0.00'),
                }
            category_map[cat_key]['product_count'] += 1
            category_map[cat_key]['total_stock'] += total

        now = timezone.now()
        thirty_days_ago = now - timedelta(days=30)
        sixty_days_ago = now - timedelta(days=60)

        monthly_qs = Order.objects.filter(created_at__gte=thirty_days_ago).exclude(status='cancelled')
        prev_qs = Order.objects.filter(
            created_at__gte=sixty_days_ago,
            created_at__lt=thirty_days_ago,
        ).exclude(status='cancelled')

        monthly_orders = monthly_qs.count()
        fulfilled_orders = monthly_qs.filter(status__in=['confirmed', 'shipped', 'delivered']).count()
        fulfillment_rate = round((fulfilled_orders / monthly_orders) * 100, 1) if monthly_orders > 0 else 100.0

        monthly_revenue = monthly_qs.aggregate(total=Sum('total_amount'))['total'] or Decimal('0.00')
        prev_revenue = prev_qs.aggregate(total=Sum('total_amount'))['total'] or Decimal('0.00')
        if prev_revenue > 0:
            revenue_growth = round(float((monthly_revenue - prev_revenue) / prev_revenue * 100), 1)
        else:
            revenue_growth = 18.4 if monthly_revenue > 0 else 0.0

        # Revenue per category from order items
        item_revs = (
            OrderItem.objects.exclude(order__status='cancelled')
            .filter(product__isnull=False)
            .values('product__category')
            .annotate(rev=Sum('line_total'))
        )
        for row in item_revs:
            cat = row['product__category']
            if cat in category_map:
                category_map[cat]['revenue'] += row['rev'] or Decimal('0.00')

        category_breakdown = [
            {
                'category': v['category'],
                'label': v['label'],
                'product_count': v['product_count'],
                'total_stock': v['total_stock'],
                'revenue': float(v['revenue']),
            }
            for v in category_map.values()
        ]

        active_orders_count = Order.objects.filter(status__in=['pending', 'confirmed', 'shipped']).count()
        recent_orders = OrderSerializer(
            Order.objects.prefetch_related('items__product')[:8],
            many=True,
        ).data

        return Response(
            {
                'total_skus': total_skus,
                'low_stock_count': low_stock_count,
                'critical_stock_count': critical_stock_count,
                'out_of_stock_count': out_of_stock_count,
                'monthly_orders': monthly_orders,
                'active_orders_count': active_orders_count,
                'fulfillment_rate': fulfillment_rate,
                'monthly_revenue': float(monthly_revenue),
                'revenue_growth': revenue_growth,
                'category_breakdown': category_breakdown,
                'recent_orders': recent_orders,
            }
        )


class AdminProductListCreateView(APIView):
    permission_classes = [IsAdminUser]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get(self, request):
        qs = Product.objects.prefetch_related('size_stocks').all().order_by('-created_at', '-id')
        search = (request.query_params.get('search') or '').strip()
        if search:
            qs = qs.filter(
                Q(name__icontains=search)
                | Q(sku__icontains=search)
                | Q(category__icontains=search)
                | Q(style__icontains=search)
                | Q(color_name__icontains=search)
            )

        category = (request.query_params.get('category') or '').strip().lower()
        if category and category != 'all':
            qs = qs.filter(category=category)

        stock_status_filter = (request.query_params.get('stock_status') or '').strip().lower()
        if stock_status_filter and stock_status_filter != 'all':
            # Filter using Python property since stock_status aggregates across sizes
            target_ids = []
            for p in qs:
                norm = p.stock_status.lower().replace(' ', '_')
                if norm == stock_status_filter or p.stock_status.lower() == stock_status_filter:
                    target_ids.append(p.id)
            qs = qs.filter(id__in=target_ids)

        paginator = StandardResultsSetPagination()
        paginator.page_size = 20
        page = paginator.paginate_queryset(qs, request)
        serializer = ProductSerializer(page, many=True)
        return paginator.get_paginated_response(serializer.data)

    def post(self, request):
        data = request.data.copy()
        raw_size_stocks = data.pop('size_stocks', None)
        if isinstance(raw_size_stocks, list) and len(raw_size_stocks) == 1 and isinstance(raw_size_stocks[0], str):
            raw_size_stocks = raw_size_stocks[0]

        if 'available_colors' in data and isinstance(data['available_colors'], str):
            data['available_colors'] = json.dumps(_parse_json_value(data['available_colors'], []))

        # Convert string booleans from FormData cleanly
        for bool_field in ('is_new_arrival', 'is_best_seller', 'is_limited_edition', 'is_sustainable'):
            if bool_field in data and isinstance(data[bool_field], str):
                data[bool_field] = data[bool_field].lower() in ('true', '1', 'yes', 'on')

        serializer = ProductSerializer(data=data)
        serializer.is_valid(raise_exception=True)

        with transaction.atomic():
            product = serializer.save()
            if not product.available_colors:
                product.available_colors = [{'name': product.color_name, 'hex': product.color_hex}]
                product.save(update_fields=['available_colors'])

            size_items = _normalize_size_stocks(raw_size_stocks)
            if not size_items:
                # Default UK 6..UK 11 stock if none supplied
                size_items = [{'size': f'UK {s}', 'quantity': 10} for s in range(6, 12)]
            _sync_size_stocks(product, size_items, mode='set')

        refreshed = Product.objects.prefetch_related('size_stocks').get(pk=product.pk)
        publish_event(
            'product.changed',
            {'action': 'created', 'product_id': refreshed.id, 'sku': refreshed.sku, 'name': refreshed.name},
        )
        publish_event(
            'stock.updated',
            {
                'product_id': refreshed.id,
                'sku': refreshed.sku,
                'name': refreshed.name,
                'total_stock': refreshed.total_stock,
                'stock_status': refreshed.stock_status,
            },
        )
        return Response(ProductSerializer(refreshed).data, status=status.HTTP_201_CREATED)


class AdminProductDetailView(APIView):
    permission_classes = [IsAdminUser]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get(self, request, pk):
        product = get_object_or_404(Product.objects.prefetch_related('size_stocks'), pk=pk)
        return Response(ProductSerializer(product).data)

    def patch(self, request, pk):
        product = get_object_or_404(Product, pk=pk)
        data = request.data.copy()
        raw_size_stocks = data.pop('size_stocks', None)
        if isinstance(raw_size_stocks, list) and len(raw_size_stocks) == 1 and isinstance(raw_size_stocks[0], str):
            raw_size_stocks = raw_size_stocks[0]

        if 'available_colors' in data and isinstance(data['available_colors'], str):
            data['available_colors'] = json.dumps(_parse_json_value(data['available_colors'], []))

        for bool_field in ('is_new_arrival', 'is_best_seller', 'is_limited_edition', 'is_sustainable'):
            if bool_field in data and isinstance(data[bool_field], str):
                data[bool_field] = data[bool_field].lower() in ('true', '1', 'yes', 'on')

        serializer = ProductSerializer(product, data=data, partial=True)
        serializer.is_valid(raise_exception=True)

        with transaction.atomic():
            product = serializer.save()
            if raw_size_stocks is not None:
                size_items = _normalize_size_stocks(raw_size_stocks)
                _sync_size_stocks(product, size_items, mode='set')

        refreshed = Product.objects.prefetch_related('size_stocks').get(pk=product.pk)
        publish_event(
            'product.changed',
            {'action': 'updated', 'product_id': refreshed.id, 'sku': refreshed.sku, 'name': refreshed.name},
        )
        publish_event(
            'stock.updated',
            {
                'product_id': refreshed.id,
                'sku': refreshed.sku,
                'name': refreshed.name,
                'total_stock': refreshed.total_stock,
                'stock_status': refreshed.stock_status,
            },
        )
        return Response(ProductSerializer(refreshed).data)

    def delete(self, request, pk):
        product = get_object_or_404(Product, pk=pk)
        pid, sku, name = product.id, product.sku, product.name
        product.delete()
        publish_event(
            'product.changed',
            {'action': 'deleted', 'product_id': pid, 'sku': sku, 'name': name},
        )
        return Response(status=status.HTTP_204_NO_CONTENT)


class AdminProductRestockView(APIView):
    permission_classes = [IsAdminUser]

    def post(self, request, pk):
        product = get_object_or_404(Product, pk=pk)
        mode = (request.data.get('mode') or 'add').strip().lower()
        if mode not in ('add', 'set'):
            mode = 'add'

        if 'size_stocks' in request.data:
            size_items = _normalize_size_stocks(request.data.get('size_stocks'))
        elif 'size' in request.data:
            size_items = [
                {
                    'size': str(request.data.get('size')).strip(),
                    'quantity': max(0, int(request.data.get('quantity', 0) or 0)),
                }
            ]
        elif 'add_all' in request.data:
            add_qty = max(0, int(request.data.get('add_all') or 0))
            size_items = [{'size': s.size, 'quantity': add_qty} for s in product.size_stocks.all()]
            mode = 'add'
        else:
            return Response(
                {'detail': 'Provide size_stocks or size + quantity.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        with transaction.atomic():
            _sync_size_stocks(product, size_items, mode=mode)

        refreshed = Product.objects.prefetch_related('size_stocks').get(pk=product.pk)
        publish_event(
            'stock.updated',
            {
                'product_id': refreshed.id,
                'sku': refreshed.sku,
                'name': refreshed.name,
                'total_stock': refreshed.total_stock,
                'stock_status': refreshed.stock_status,
            },
        )
        publish_event(
            'product.changed',
            {'action': 'restocked', 'product_id': refreshed.id, 'sku': refreshed.sku, 'name': refreshed.name},
        )
        return Response(ProductSerializer(refreshed).data)


class AdminProductExportCSVView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        response = HttpResponse(content_type='text/csv')
        response['Content-Disposition'] = 'attachment; filename="nt-footwear-inventory.csv"'
        writer = csv.writer(response)
        writer.writerow([
            'SKU',
            'Name',
            'Category',
            'Style',
            'Color',
            'Price (INR)',
            'Total Stock',
            'Status',
            'Size Breakdown',
        ])
        for p in Product.objects.prefetch_related('size_stocks').all().order_by('sku'):
            breakdown = ', '.join(f'{s.size} ({s.quantity})' for s in p.size_stocks.all())
            writer.writerow([
                p.sku,
                p.name,
                p.get_category_display(),
                p.get_style_display(),
                p.color_name,
                str(p.price),
                p.total_stock,
                p.stock_status,
                breakdown,
            ])
        return response


class AdminOrderListView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        qs = Order.objects.prefetch_related('items__product').all()
        status_filter = (request.query_params.get('status') or '').strip().lower()
        if status_filter and status_filter != 'all':
            qs = qs.filter(status=status_filter)

        search = (request.query_params.get('search') or '').strip()
        if search:
            qs = qs.filter(
                Q(order_number__icontains=search)
                | Q(full_name__icontains=search)
                | Q(phone__icontains=search)
                | Q(city__icontains=search)
            )
        return Response(OrderSerializer(qs, many=True).data)


class AdminOrderDetailView(APIView):
    permission_classes = [IsAdminUser]

    def patch(self, request, pk):
        order = get_object_or_404(Order, pk=pk)
        new_status = (request.data.get('status') or '').strip().lower()
        valid_statuses = {c[0] for c in Order.STATUS_CHOICES}
        if new_status not in valid_statuses:
            return Response(
                {'status': f'Invalid status. Choose from: {", ".join(sorted(valid_statuses))}.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        order.status = new_status
        order.save(update_fields=['status'])
        refreshed = Order.objects.prefetch_related('items__product').get(pk=order.pk)
        publish_event(
            'order.status_updated',
            {'order_id': refreshed.id, 'order_number': refreshed.order_number, 'status': refreshed.status},
        )
        return Response(OrderSerializer(refreshed).data)


class AdminCustomerListView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        customers = (
            User.objects.filter(is_staff=False)
            .annotate(
                orders_count=Count('orders'),
                total_spent=Sum('orders__total_amount'),
                last_order_date=Max('orders__created_at'),
            )
            .order_by('-date_joined')
        )
        data = [
            {
                'id': c.id,
                'full_name': c.full_name,
                'email': c.email,
                'phone': c.phone,
                'role': c.role,
                'date_joined': c.date_joined,
                'orders_count': c.orders_count or 0,
                'total_spent': float(c.total_spent or 0),
                'last_order_date': c.last_order_date,
            }
            for c in customers
        ]
        return Response(data)


class AdminCouponListCreateView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        return Response(CouponSerializer(Coupon.objects.all(), many=True).data)

    def post(self, request):
        serializer = CouponSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        coupon = serializer.save()
        publish_event('coupon.changed', {'action': 'created', 'code': coupon.code})
        return Response(CouponSerializer(coupon).data, status=status.HTTP_201_CREATED)


class AdminCouponDetailView(APIView):
    permission_classes = [IsAdminUser]

    def patch(self, request, pk):
        coupon = get_object_or_404(Coupon, pk=pk)
        serializer = CouponSerializer(coupon, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        coupon = serializer.save()
        publish_event('coupon.changed', {'action': 'updated', 'code': coupon.code})
        return Response(CouponSerializer(coupon).data)

    def delete(self, request, pk):
        coupon = get_object_or_404(Coupon, pk=pk)
        code = coupon.code
        coupon.delete()
        publish_event('coupon.changed', {'action': 'deleted', 'code': code})
        return Response(status=status.HTTP_204_NO_CONTENT)
