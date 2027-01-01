import io
import json
import tempfile
from datetime import timedelta
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings
from django.utils import timezone
from PIL import Image
from rest_framework import status
from rest_framework.test import APITestCase

from catalog.models import Product, ProductSizeStock
from nt_footwear.realtime import get_events_since, get_latest_event_id
from orders.models import Coupon, Order

User = get_user_model()


def _make_test_png():
    buf = io.BytesIO()
    img = Image.new('RGB', (64, 64), (109, 40, 217))
    img.save(buf, format='PNG')
    buf.seek(0)
    return SimpleUploadedFile('test_shoe.png', buf.read(), content_type='image/png')


class NTFootwearAPITests(APITestCase):
    def setUp(self):
        self.owner = User.objects.create_superuser(
            email='naveen@ntfootwear.in',
            full_name='Naveen Kumar T.',
            phone='9876543210',
            password='Admin@123',
        )
        self.customer = User.objects.create_user(
            email='customer@ntfootwear.in',
            full_name='Rahul Kumar',
            phone='9876501234',
            password='User@123',
        )

        self.shoe_men = Product.objects.create(
            sku='NT-TST-001',
            name='NT Air Pulse Purple',
            category='men',
            style='sneakers',
            price=Decimal('3499.00'),
            original_price=Decimal('4999.00'),
            discount_percent=30,
            color_name='Purple',
            color_hex='#6D28D9',
            rating=Decimal('4.90'),
            badge='NEW',
            is_new_arrival=True,
            is_best_seller=True,
        )
        ProductSizeStock.objects.create(product=self.shoe_men, size='UK 8', quantity=5)
        ProductSizeStock.objects.create(product=self.shoe_men, size='UK 9', quantity=2)

        self.shoe_kids = Product.objects.create(
            sku='NT-TST-002',
            name="Kids' Turbo Run",
            category='kids',
            style='running',
            age_group='little_kids',
            price=Decimal('799.00'),
            original_price=Decimal('999.00'),
            discount_percent=20,
            color_name='Blue',
            color_hex='#2563EB',
            rating=Decimal('4.40'),
            badge='BEST SELLER',
            is_new_arrival=False,
            is_best_seller=True,
            created_at=timezone.now() - timedelta(days=20),
        )
        ProductSizeStock.objects.create(product=self.shoe_kids, size='1Y', quantity=10)

        self.coupon_flat = Coupon.objects.create(
            code='NTFIRST500',
            discount_type='flat',
            discount_value=Decimal('500.00'),
            min_order_amount=Decimal('1499.00'),
            is_active=True,
            expiry_date=timezone.localdate() + timedelta(days=30),
        )
        self.coupon_pct = Coupon.objects.create(
            code='STEP20',
            discount_type='percent',
            discount_value=Decimal('20.00'),
            min_order_amount=Decimal('1999.00'),
            is_active=True,
            expiry_date=timezone.localdate() + timedelta(days=30),
        )

    def test_health_endpoint(self):
        res = self.client.get('/api/health/')
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data['status'], 'ok')
        self.assertTrue(res.data['database']['connected'])

    def test_register_and_login_by_email_or_phone(self):
        reg = self.client.post(
            '/api/auth/register/',
            {
                'full_name': 'Sneha Nair',
                'email': 'sneha@example.com',
                'phone': '9123456789',
                'password': 'Password123',
            },
            format='json',
        )
        self.assertEqual(reg.status_code, status.HTTP_201_CREATED)
        self.assertIn('token', reg.data)
        self.assertEqual(reg.data['user']['email'], 'sneha@example.com')

        # Login via email
        login_email = self.client.post(
            '/api/auth/login/',
            {'identifier': 'sneha@example.com', 'password': 'Password123'},
            format='json',
        )
        self.assertEqual(login_email.status_code, status.HTTP_200_OK)
        token = login_email.data['token']

        # Login via 10-digit phone
        login_phone = self.client.post(
            '/api/auth/login/',
            {'identifier': '9123456789', 'password': 'Password123'},
            format='json',
        )
        self.assertEqual(login_phone.status_code, status.HTTP_200_OK)

        # /api/auth/me/ with Bearer prefix
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {token}')
        me = self.client.get('/api/auth/me/')
        self.assertEqual(me.status_code, status.HTTP_200_OK)
        self.assertEqual(me.data['phone'], '9123456789')

    def test_product_filtering_and_reviews(self):
        res = self.client.get('/api/products/?category=men&min_price=3000&color=purple&collection=new_arrival')
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data['count'], 1)
        self.assertEqual(res.data['results'][0]['sku'], 'NT-TST-001')

        kids_res = self.client.get('/api/products/?category=kids&age_group=little_kids&size=1Y')
        self.assertEqual(kids_res.status_code, status.HTTP_200_OK)
        self.assertEqual(kids_res.data['count'], 1)
        self.assertEqual(kids_res.data['results'][0]['sku'], 'NT-TST-002')

        # Post review and check rating update
        rev = self.client.post(
            f'/api/products/{self.shoe_kids.slug}/reviews/',
            {'user_name': 'Tester', 'rating': 5, 'comment': 'Kids love these!'},
            format='json',
        )
        self.assertEqual(rev.status_code, status.HTTP_201_CREATED)
        self.shoe_kids.refresh_from_db()
        self.assertEqual(self.shoe_kids.review_count, 1)

    def test_wishlist_toggle(self):
        login = self.client.post(
            '/api/auth/login/',
            {'identifier': 'customer@ntfootwear.in', 'password': 'User@123'},
            format='json',
        )
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {login.data['token']}")
        t1 = self.client.post('/api/wishlist/toggle/', {'product_id': self.shoe_men.id}, format='json')
        self.assertEqual(t1.status_code, status.HTTP_200_OK)
        self.assertTrue(t1.data['wishlisted'])

        lst = self.client.get('/api/wishlist/')
        self.assertEqual(lst.status_code, status.HTTP_200_OK)
        self.assertEqual(len(lst.data), 1)

        t2 = self.client.post('/api/wishlist/toggle/', {'product_id': self.shoe_men.id}, format='json')
        self.assertFalse(t2.data['wishlisted'])

    def test_coupon_validation(self):
        ok = self.client.post(
            '/api/coupons/validate/',
            {'code': 'NTFIRST500', 'subtotal': '3499.00'},
            format='json',
        )
        self.assertEqual(ok.status_code, status.HTTP_200_OK)
        self.assertTrue(ok.data['valid'])
        self.assertEqual(Decimal(ok.data['discount_amount']), Decimal('500.00'))

        too_low = self.client.post(
            '/api/coupons/validate/',
            {'code': 'NTFIRST500', 'subtotal': '800.00'},
            format='json',
        )
        self.assertEqual(too_low.status_code, status.HTTP_400_BAD_REQUEST)

    def test_atomic_order_creation_and_stock_rollback(self):
        # Attempt multi-item order where second item exceeds stock -> must roll back first item too!
        bad_order = self.client.post(
            '/api/orders/',
            {
                'full_name': 'Guest Buyer',
                'phone': '9998887776',
                'street_address': '10 MG Road',
                'area': 'Central',
                'city': 'Chennai',
                'state': 'Tamil Nadu',
                'pincode': '600001',
                'address_type': 'home',
                'payment_method': 'upi',
                'items': [
                    {'product_id': self.shoe_men.id, 'size': 'UK 8', 'quantity': 2},
                    {'product_id': self.shoe_men.id, 'size': 'UK 9', 'quantity': 99},
                ],
            },
            format='json',
        )
        self.assertEqual(bad_order.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(
            ProductSizeStock.objects.get(product=self.shoe_men, size='UK 8').quantity,
            5,
        )

        # Valid order with coupon NTFIRST500 and free shipping (>= 999)
        good_order = self.client.post(
            '/api/orders/',
            {
                'full_name': 'Guest Buyer',
                'phone': '9998887776',
                'street_address': '10 MG Road',
                'area': 'Central',
                'city': 'Chennai',
                'state': 'Tamil Nadu',
                'pincode': '600001',
                'address_type': 'home',
                'payment_method': 'upi',
                'coupon_code': 'NTFIRST500',
                'items': [
                    {'product_id': self.shoe_men.id, 'size': 'UK 8', 'quantity': 2},
                ],
            },
            format='json',
        )
        self.assertEqual(good_order.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Decimal(good_order.data['subtotal']), Decimal('6998.00'))
        self.assertEqual(Decimal(good_order.data['shipping_fee']), Decimal('0.00'))
        self.assertEqual(Decimal(good_order.data['discount_amount']), Decimal('500.00'))
        self.assertEqual(Decimal(good_order.data['total_amount']), Decimal('6498.00'))
        self.assertEqual(
            ProductSizeStock.objects.get(product=self.shoe_men, size='UK 8').quantity,
            3,
        )

        # Track order publicly
        order_num = good_order.data['order_number']
        track = self.client.get(f'/api/orders/track/{order_num}/')
        self.assertEqual(track.status_code, status.HTTP_200_OK)
        self.assertEqual(track.data['order_number'], order_num)

        # Under-999 order gets ₹99 shipping
        small_order = self.client.post(
            '/api/orders/',
            {
                'full_name': 'Small Buyer',
                'phone': '9998887771',
                'street_address': '12 Lake View',
                'city': 'Madurai',
                'state': 'Tamil Nadu',
                'pincode': '625001',
                'address_type': 'home',
                'payment_method': 'cod',
                'items': [{'product_id': self.shoe_kids.id, 'size': '1Y', 'quantity': 1}],
            },
            format='json',
        )
        self.assertEqual(small_order.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Decimal(small_order.data['shipping_fee']), Decimal('99.00'))
        self.assertEqual(Decimal(small_order.data['total_amount']), Decimal('898.00'))

    def test_contact_and_newsletter(self):
        c = self.client.post(
            '/api/contact/',
            {'name': 'Kiran', 'email': 'kiran@example.com', 'subject': 'Bulk Order', 'message': 'Need 20 pairs.'},
            format='json',
        )
        self.assertEqual(c.status_code, status.HTTP_201_CREATED)

        n = self.client.post('/api/newsletter/', {'email': 'kiran@example.com'}, format='json')
        self.assertEqual(n.status_code, status.HTTP_201_CREATED)

    def test_admin_permissions_and_crud(self):
        # Customer forbidden
        cust_login = self.client.post(
            '/api/auth/login/',
            {'identifier': 'customer@ntfootwear.in', 'password': 'User@123'},
            format='json',
        )
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {cust_login.data['token']}")
        self.assertEqual(self.client.get('/api/admin/stats/').status_code, status.HTTP_403_FORBIDDEN)

        # Owner allowed
        owner_login = self.client.post(
            '/api/auth/login/',
            {'identifier': 'naveen@ntfootwear.in', 'password': 'Admin@123'},
            format='json',
        )
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {owner_login.data['token']}")

        stats = self.client.get('/api/admin/stats/')
        self.assertEqual(stats.status_code, status.HTTP_200_OK)
        self.assertEqual(stats.data['total_skus'], 2)

        # Create product with multipart image + size_stocks JSON inside isolated temp MEDIA_ROOT
        with tempfile.TemporaryDirectory() as tmp_media:
            with override_settings(MEDIA_ROOT=tmp_media):
                created = self.client.post(
                    '/api/admin/products/',
                    {
                        'sku': 'NT-ADM-100',
                        'name': 'Admin Created Runner',
                        'category': 'women',
                        'style': 'running',
                        'price': '2999.00',
                        'color_name': 'Purple',
                        'color_hex': '#6D28D9',
                        'image': _make_test_png(),
                        'size_stocks': json.dumps([{'size': 'UK 5', 'quantity': 8}, {'size': 'UK 6', 'quantity': 12}]),
                    },
                    format='multipart',
                )
        self.assertEqual(created.status_code, status.HTTP_201_CREATED)
        pid = created.data['id']
        self.assertEqual(created.data['total_stock'], 20)

        # Restock
        restocked = self.client.post(
            f'/api/admin/products/{pid}/restock/',
            {'size': 'UK 5', 'quantity': 5, 'mode': 'add'},
            format='json',
        )
        self.assertEqual(restocked.status_code, status.HTTP_200_OK)
        self.assertEqual(restocked.data['total_stock'], 25)

        # Export CSV
        csv_res = self.client.get('/api/admin/products/export-csv/')
        self.assertEqual(csv_res.status_code, status.HTTP_200_OK)
        self.assertIn('NT-ADM-100', csv_res.content.decode('utf-8'))

        # Admin order status update
        order = Order.objects.create(
            full_name='Test User',
            phone='9000011111',
            street_address='1 Main St',
            city='Chennai',
            state='TN',
            pincode='600001',
            subtotal=Decimal('2999.00'),
            total_amount=Decimal('2999.00'),
        )
        ord_patch = self.client.patch(
            f'/api/admin/orders/{order.id}/',
            {'status': 'shipped'},
            format='json',
        )
        self.assertEqual(ord_patch.status_code, status.HTTP_200_OK)
        self.assertEqual(ord_patch.data['status'], 'shipped')

        # Admin customers & coupons
        self.assertEqual(self.client.get('/api/admin/customers/').status_code, status.HTTP_200_OK)
        c_create = self.client.post(
            '/api/admin/coupons/',
            {'code': 'FLAT250', 'discount_type': 'flat', 'discount_value': '250.00', 'min_order_amount': '1000.00'},
            format='json',
        )
        self.assertEqual(c_create.status_code, status.HTTP_201_CREATED)
        cid = c_create.data['id']
        self.assertEqual(self.client.patch(f'/api/admin/coupons/{cid}/', {'is_active': False}, format='json').status_code, status.HTTP_200_OK)
        self.assertEqual(self.client.delete(f'/api/admin/coupons/{cid}/').status_code, status.HTTP_204_NO_CONTENT)
        self.assertEqual(self.client.delete(f'/api/admin/products/{pid}/').status_code, status.HTTP_204_NO_CONTENT)

    def test_realtime_events_and_sse_handshake(self):
        before = self.client.get('/api/events/latest/')
        self.assertEqual(before.status_code, status.HTTP_200_OK)
        start_id = before.data['event_id']

        # Order creation emits order.created and stock.updated
        order_res = self.client.post(
            '/api/orders/',
            {
                'full_name': 'SSE Buyer',
                'phone': '9887766554',
                'street_address': '21 Park Ave',
                'city': 'Chennai',
                'state': 'Tamil Nadu',
                'pincode': '600001',
                'address_type': 'home',
                'payment_method': 'upi',
                'items': [{'product_id': self.shoe_men.id, 'size': 'UK 8', 'quantity': 1}],
            },
            format='json',
        )
        self.assertEqual(order_res.status_code, status.HTTP_201_CREATED)
        events_after_order = get_events_since(start_id)
        event_types = [e['type'] for e in events_after_order]
        self.assertIn('order.created', event_types)
        self.assertIn('stock.updated', event_types)

        # Admin restock emits stock.updated and product.changed
        mid_id = get_latest_event_id()
        owner_login = self.client.post(
            '/api/auth/login/',
            {'identifier': 'naveen@ntfootwear.in', 'password': 'Admin@123'},
            format='json',
        )
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {owner_login.data['token']}")
        restock_res = self.client.post(
            f'/api/admin/products/{self.shoe_men.id}/restock/',
            {'size': 'UK 8', 'quantity': 3, 'mode': 'add'},
            format='json',
        )
        self.assertEqual(restock_res.status_code, status.HTTP_200_OK)
        events_after_restock = get_events_since(mid_id)
        restock_types = [e['type'] for e in events_after_restock]
        self.assertIn('stock.updated', restock_types)
        self.assertIn('product.changed', restock_types)

        # SSE stream initial handshake
        self.client.credentials()
        sse = self.client.get('/api/events/stream/')
        self.assertEqual(sse.status_code, status.HTTP_200_OK)
        self.assertTrue(sse['Content-Type'].startswith('text/event-stream'))
        self.assertEqual(sse['Cache-Control'], 'no-cache')
        self.assertEqual(sse['X-Accel-Buffering'], 'no')
        stream_iter = iter(sse.streaming_content)
        first_chunk = next(stream_iter)
        if isinstance(first_chunk, bytes):
            first_chunk = first_chunk.decode('utf-8')
        self.assertIn('"type": "connected"', first_chunk)
        sse.close()

    def test_cart_persistence_sync_and_validate(self):
        # Anonymous cart validation
        ok_val = self.client.post(
            '/api/cart/validate/',
            {'items': [{'product_id': self.shoe_men.id, 'size': 'UK 8', 'quantity': 2}]},
            format='json',
        )
        self.assertEqual(ok_val.status_code, status.HTTP_200_OK)
        self.assertTrue(ok_val.data['valid'])
        self.assertEqual(len(ok_val.data['errors']), 0)

        bad_val = self.client.post(
            '/api/cart/validate/',
            {'items': [{'product_id': self.shoe_men.id, 'size': 'UK 9', 'quantity': 10}]},
            format='json',
        )
        self.assertEqual(bad_val.status_code, status.HTTP_200_OK)
        self.assertFalse(bad_val.data['valid'])
        self.assertEqual(len(bad_val.data['errors']), 1)

        # Authenticated cart sync (merge + replace + delete)
        login = self.client.post(
            '/api/auth/login/',
            {'identifier': 'customer@ntfootwear.in', 'password': 'User@123'},
            format='json',
        )
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {login.data['token']}")

        sync1 = self.client.post(
            '/api/cart/sync/',
            {'items': [{'product_id': self.shoe_men.id, 'size': 'UK 8', 'quantity': 1}], 'mode': 'replace'},
            format='json',
        )
        self.assertEqual(sync1.status_code, status.HTTP_200_OK)
        self.assertEqual(len(sync1.data['items']), 1)
        self.assertEqual(sync1.data['items'][0]['quantity'], 1)

        # Merge adds quantities for same product+size
        sync2 = self.client.post(
            '/api/cart/sync/',
            {
                'items': [
                    {'product_id': self.shoe_men.id, 'size': 'UK 8', 'quantity': 2},
                    {'product_id': self.shoe_kids.id, 'size': '1Y', 'quantity': 1},
                ],
                'mode': 'merge',
            },
            format='json',
        )
        self.assertEqual(sync2.status_code, status.HTTP_200_OK)
        self.assertEqual(len(sync2.data['items']), 2)
        qty_map = {(i['product']['id'], i['size']): i['quantity'] for i in sync2.data['items']}
        self.assertEqual(qty_map[(self.shoe_men.id, 'UK 8')], 3)
        self.assertEqual(qty_map[(self.shoe_kids.id, '1Y')], 1)

        # GET /api/cart/
        fetched = self.client.get('/api/cart/')
        self.assertEqual(fetched.status_code, status.HTTP_200_OK)
        self.assertEqual(len(fetched.data['items']), 2)

        # DELETE /api/cart/
        cleared = self.client.delete('/api/cart/')
        self.assertEqual(cleared.status_code, status.HTTP_200_OK)
        self.assertEqual(cleared.data['items'], [])
