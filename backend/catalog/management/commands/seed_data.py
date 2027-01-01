import math
import os
from datetime import timedelta
from decimal import Decimal
from pathlib import Path

from django.conf import settings
from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone
from PIL import Image, ImageDraw, ImageFilter, ImageFont

from catalog.models import Product, ProductSizeStock, Review, WishlistItem
from orders.models import Coupon, Order, OrderItem

User = get_user_model()


def _hex_to_rgb(hex_color: str, fallback=(109, 40, 217)):
    h = (hex_color or '').strip().lstrip('#')
    if len(h) == 6:
        try:
            return tuple(int(h[i : i + 2], 16) for i in (0, 2, 4))
        except ValueError:
            pass
    return fallback


def _shade(rgb, factor: float):
    return tuple(max(0, min(255, int(c * factor))) for c in rgb)


def _tint(rgb, factor: float):
    return tuple(max(0, min(255, int(c + (255 - c) * factor))) for c in rgb)


def render_shoe_png(output_path: Path, style: str, primary_hex: str, accent_hex: str, sole_hex: str = '#F8FAFC'):
    """Render a crisp 800x600 studio-lit sneaker/shoe illustration using Pillow."""
    output_path.parent.mkdir(parents=True, exist_ok=True)
    W, H = 800, 600
    primary = _hex_to_rgb(primary_hex)
    accent = _hex_to_rgb(accent_hex, (250, 204, 21))
    sole = _hex_to_rgb(sole_hex, (248, 250, 252))

    # Soft studio background gradient
    img = Image.new('RGBA', (W, H), (244, 243, 248, 255))
    bg = ImageDraw.Draw(img)
    bg_top = _tint(primary, 0.90)
    bg_bot = _tint(primary, 0.80)
    for y in range(H):
        t = y / H
        col = tuple(int(bg_top[i] * (1 - t) + bg_bot[i] * t) for i in range(3)) + (255,)
        bg.line([(0, y), (W, y)], fill=col)

    # Subtle studio glow behind shoe
    glow = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse([130, 80, 670, 500], fill=_tint(primary, 0.65) + (90,))
    glow = glow.filter(ImageFilter.GaussianBlur(48))
    img = Image.alpha_composite(img, glow)

    # Ground contact shadow
    shadow = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    sd = ImageDraw.Draw(shadow)
    sd.ellipse([130, 445, 675, 495], fill=(15, 10, 30, 85))
    shadow = shadow.filter(ImageFilter.GaussianBlur(18))
    img = Image.alpha_composite(img, shadow)

    # Shoe layer (drawn at 2x supersampled resolution for crisp anti-aliased curves)
    S = 2
    shoe = Image.new('RGBA', (W * S, H * S), (0, 0, 0, 0))
    d = ImageDraw.Draw(shoe)

    style_key = (style or 'sneakers').lower()

    if style_key in ('formal', 'loafers'):
        # Sleek dress shoe / loafer silhouette
        upper_poly = [
            (170 * S, 395 * S),
            (180 * S, 275 * S),
            (255 * S, 255 * S),
            (325 * S, 295 * S),
            (465 * S, 325 * S),
            (635 * S, 365 * S),
            (655 * S, 405 * S),
            (615 * S, 422 * S),
            (170 * S, 415 * S),
        ]
        d.polygon(upper_poly, fill=primary + (255,))
        # Gloss highlight
        d.polygon(
            [(220 * S, 295 * S), (330 * S, 315 * S), (490 * S, 355 * S), (585 * S, 385 * S), (340 * S, 355 * S)],
            fill=_tint(primary, 0.25) + (160,),
        )
        # Heel & thin sole
        d.polygon(
            [(168 * S, 412 * S), (650 * S, 404 * S), (646 * S, 424 * S), (390 * S, 434 * S), (285 * S, 432 * S), (280 * S, 450 * S), (168 * S, 450 * S)],
            fill=_shade(primary, 0.45) + (255,),
        )
        if style_key == 'loafers':
            # Penny strap accent
            d.rounded_rectangle([355 * S, 298 * S, 435 * S, 345 * S], radius=14 * S, fill=accent + (240,))
        else:
            # Fine lace lines
            for i in range(4):
                lx = (335 + i * 22) * S
                ly = (300 + i * 7) * S
                d.line([(lx, ly), (lx + 18 * S, ly - 10 * S)], fill=accent + (240,), width=4 * S)

    elif style_key == 'flats':
        # Women's streamlined comfort flat / slip-on
        upper_poly = [
            (170 * S, 395 * S),
            (185 * S, 315 * S),
            (250 * S, 325 * S),
            (310 * S, 368 * S),
            (470 * S, 368 * S),
            (625 * S, 372 * S),
            (650 * S, 408 * S),
            (170 * S, 415 * S),
        ]
        d.polygon(upper_poly, fill=primary + (255,))
        d.polygon(
            [(168 * S, 412 * S), (650 * S, 406 * S), (642 * S, 432 * S), (170 * S, 436 * S)],
            fill=sole + (255,),
        )
        d.rounded_rectangle([510 * S, 364 * S, 565 * S, 386 * S], radius=10 * S, fill=accent + (255,))

    else:
        # Athletic sneaker / high-top / boot / runner silhouette
        is_high = style_key in ('boots',) or ('high' in str(output_path.stem).lower())
        collar_y = 185 if is_high else 235

        # Upper body
        upper_poly = [
            (165 * S, 395 * S),
            (175 * S, collar_y * S),
            (285 * S, (collar_y + 18) * S),
            (355 * S, 275 * S),
            (490 * S, 310 * S),
            (625 * S, 345 * S),
            (652 * S, 388 * S),
            (640 * S, 412 * S),
            (165 * S, 412 * S),
        ]
        d.polygon(upper_poly, fill=primary + (255,))

        # Heel counter overlay
        heel_poly = [
            (165 * S, 395 * S),
            (173 * S, (collar_y + 45) * S),
            (255 * S, (collar_y + 65) * S),
            (290 * S, 405 * S),
            (165 * S, 412 * S),
        ]
        d.polygon(heel_poly, fill=_shade(primary, 0.72) + (255,))

        # Padded ankle collar
        d.rounded_rectangle(
            [172 * S, (collar_y - 6) * S, 292 * S, (collar_y + 34) * S],
            radius=16 * S,
            fill=_tint(primary, 0.18) + (255,),
        )

        # Signature NT dynamic swoosh / wing stripe
        stripe_poly = [
            (235 * S, 358 * S),
            (395 * S, 340 * S),
            (545 * S, 388 * S),
            (385 * S, 382 * S),
            (230 * S, 378 * S),
        ]
        d.polygon(stripe_poly, fill=accent + (255,))

        # Toe cap overlay
        toe_poly = [
            (530 * S, 352 * S),
            (625 * S, 348 * S),
            (652 * S, 388 * S),
            (642 * S, 412 * S),
            (515 * S, 412 * S),
        ]
        d.polygon(toe_poly, fill=_shade(primary, 0.85) + (235,))

        # Sculpted midsole
        midsole_poly = [
            (158 * S, 404 * S),
            (655 * S, 396 * S),
            (662 * S, 428 * S),
            (580 * S, 444 * S),
            (162 * S, 448 * S),
        ]
        d.polygon(midsole_poly, fill=sole + (255,))

        # Air / Cushion unit in heel midsole
        if style_key in ('sneakers', 'running', 'training'):
            d.rounded_rectangle([195 * S, 414 * S, 305 * S, 438 * S], radius=10 * S, fill=accent + (235,))

        # Outsole tread base
        outsole_poly = [
            (162 * S, 444 * S),
            (580 * S, 438 * S),
            (660 * S, 424 * S),
            (654 * S, 436 * S),
            (575 * S, 452 * S),
            (166 * S, 458 * S),
        ]
        d.polygon(outsole_poly, fill=_shade(accent, 0.78) + (255,))

        # Laces
        lace_count = 6 if is_high else 4
        for i in range(lace_count):
            t = i / max(1, lace_count - 1)
            lx = int((340 + t * 125) * S)
            ly = int((260 + t * 55) * S)
            d.rounded_rectangle([lx - 14 * S, ly - 4 * S, lx + 22 * S, ly + 5 * S], radius=4 * S, fill=sole + (255,))
            d.ellipse([lx - 6 * S, ly - 3 * S, lx + 4 * S, ly + 7 * S], fill=accent + (255,))

    # Downsample shoe cleanly
    shoe_small = shoe.resize((W, H), Image.Resampling.LANCZOS)
    img = Image.alpha_composite(img, shoe_small)

    # Subtle NT watermark pill in bottom-right corner
    wm = ImageDraw.Draw(img)
    wm.rounded_rectangle([675, 535, 765, 568], radius=12, fill=(17, 16, 29, 210))
    font = ImageFont.load_default()
    wm.text((696, 545), 'NT PRO', fill=(250, 204, 21, 255), font=font)

    img.convert('RGB').save(output_path, format='PNG', optimize=True)


PRODUCTS_SEED = [
    {
        'sku': 'NT-AP-001',
        'name': 'NT Air Pulse Purple',
        'category': 'men',
        'style': 'sneakers',
        'description': 'Signature NT Footwear flagship sneaker with dual-density air cushioning, breathable knit upper, and electric purple gradient overlays.',
        'price': Decimal('3499.00'),
        'original_price': Decimal('4999.00'),
        'discount_percent': 30,
        'color_name': 'Purple',
        'color_hex': '#6D28D9',
        'accent_hex': '#FACC15',
        'available_colors': [
            {'name': 'Purple', 'hex': '#6D28D9'},
            {'name': 'Black', 'hex': '#111827'},
            {'name': 'White', 'hex': '#F8FAFC'},
        ],
        'rating': Decimal('4.90'),
        'badge': 'NEW',
        'is_new_arrival': True,
        'is_best_seller': True,
        'is_limited_edition': False,
        'is_sustainable': True,
        'days_ago': 2,
        'stocks': {'UK 6': 14, 'UK 7': 18, 'UK 8': 22, 'UK 9': 16, 'UK 10': 10, 'UK 11': 6},
    },
    {
        'sku': 'NT-UR-002',
        'name': 'Urban Runner Black',
        'category': 'men',
        'style': 'running',
        'description': 'Featherlight road running shoe built with high-rebound EVA midsole and engineered mesh ventilation for daily mileage.',
        'price': Decimal('2799.00'),
        'original_price': Decimal('3999.00'),
        'discount_percent': 30,
        'color_name': 'Black',
        'color_hex': '#111827',
        'accent_hex': '#7C3AED',
        'available_colors': [
            {'name': 'Black', 'hex': '#111827'},
            {'name': 'Grey', 'hex': '#6B7280'},
        ],
        'rating': Decimal('4.80'),
        'badge': 'BEST SELLER',
        'is_new_arrival': False,
        'is_best_seller': True,
        'is_limited_edition': False,
        'is_sustainable': False,
        'days_ago': 18,
        'stocks': {'UK 6': 10, 'UK 7': 20, 'UK 8': 24, 'UK 9': 18, 'UK 10': 12, 'UK 11': 8},
    },
    {
        'sku': 'NT-CB-003',
        'name': 'NT Court Blue High-Top',
        'category': 'men',
        'style': 'sneakers',
        'description': 'Retro-inspired court high-top with ankle support collar, tumbled synthetic leather upper, and crisp cupsole traction.',
        'price': Decimal('3299.00'),
        'original_price': Decimal('4499.00'),
        'discount_percent': 27,
        'color_name': 'Blue',
        'color_hex': '#2563EB',
        'accent_hex': '#FACC15',
        'available_colors': [
            {'name': 'Blue', 'hex': '#2563EB'},
            {'name': 'White', 'hex': '#F8FAFC'},
        ],
        'rating': Decimal('4.70'),
        'badge': 'TOP RATED',
        'is_new_arrival': True,
        'is_best_seller': False,
        'is_limited_edition': True,
        'is_sustainable': False,
        'days_ago': 4,
        'stocks': {'UK 6': 5, 'UK 7': 8, 'UK 8': 10, 'UK 9': 7, 'UK 10': 4, 'UK 11': 2},
    },
    {
        'sku': 'NT-RF-004',
        'name': "Rose Flex Women's Sneaker",
        'category': 'women',
        'style': 'sneakers',
        'description': 'Ultra-flexible everyday women’s sneaker crafted with cloud-foam sockliner and pastel rose-blush breathable mesh.',
        'price': Decimal('2599.00'),
        'original_price': Decimal('3499.00'),
        'discount_percent': 26,
        'color_name': 'Pink',
        'color_hex': '#EC4899',
        'accent_hex': '#F8FAFC',
        'available_colors': [
            {'name': 'Pink', 'hex': '#EC4899'},
            {'name': 'White', 'hex': '#F8FAFC'},
            {'name': 'Purple', 'hex': '#A855F7'},
        ],
        'rating': Decimal('4.85'),
        'badge': 'BEST SELLER',
        'is_new_arrival': True,
        'is_best_seller': True,
        'is_limited_edition': False,
        'is_sustainable': True,
        'days_ago': 5,
        'stocks': {'UK 4': 12, 'UK 5': 16, 'UK 6': 20, 'UK 7': 14, 'UK 8': 8},
    },
    {
        'sku': 'NT-CW-005',
        'name': 'Cloud Walk All-White',
        'category': 'unisex',
        'style': 'casual',
        'description': 'Clean minimalist all-white court sneaker with stain-resistant vegan leather and plush memory foam insole.',
        'price': Decimal('2299.00'),
        'original_price': Decimal('2999.00'),
        'discount_percent': 23,
        'color_name': 'White',
        'color_hex': '#E2E8F0',
        'accent_hex': '#6D28D9',
        'available_colors': [
            {'name': 'White', 'hex': '#F8FAFC'},
            {'name': 'Beige', 'hex': '#D6D3D1'},
        ],
        'rating': Decimal('4.90'),
        'badge': 'BEST SELLER',
        'is_new_arrival': False,
        'is_best_seller': True,
        'is_limited_edition': False,
        'is_sustainable': True,
        'days_ago': 14,
        'stocks': {'UK 5': 14, 'UK 6': 20, 'UK 7': 22, 'UK 8': 18, 'UK 9': 14, 'UK 10': 8},
    },
    {
        'sku': 'NT-VR-006',
        'name': "Velocity Men's Red Trainer",
        'category': 'men',
        'style': 'training',
        'description': 'Explosive gym and HIIT training shoe with lateral stability cage, flat heel platform, and crimson knit upper.',
        'price': Decimal('3199.00'),
        'original_price': Decimal('4299.00'),
        'discount_percent': 26,
        'color_name': 'Red',
        'color_hex': '#DC2626',
        'accent_hex': '#111827',
        'available_colors': [
            {'name': 'Red', 'hex': '#DC2626'},
            {'name': 'Black', 'hex': '#111827'},
        ],
        'rating': Decimal('4.75'),
        'badge': 'NEW',
        'is_new_arrival': True,
        'is_best_seller': False,
        'is_limited_edition': False,
        'is_sustainable': False,
        'days_ago': 3,
        'stocks': {'UK 6': 9, 'UK 7': 15, 'UK 8': 18, 'UK 9': 12, 'UK 10': 9, 'UK 11': 4},
    },
    {
        'sku': 'NT-SL-007',
        'name': 'NT Shadow Casual Low',
        'category': 'men',
        'style': 'casual',
        'description': 'Sleek low-profile charcoal-black everyday sneaker designed for effortless all-day street comfort.',
        'price': Decimal('2199.00'),
        'original_price': Decimal('2999.00'),
        'discount_percent': 27,
        'color_name': 'Black',
        'color_hex': '#1F2937',
        'accent_hex': '#F59E0B',
        'available_colors': [
            {'name': 'Black', 'hex': '#1F2937'},
            {'name': 'Navy', 'hex': '#1E3A8A'},
        ],
        'rating': Decimal('4.60'),
        'badge': 'TOP RATED',
        'is_new_arrival': False,
        'is_best_seller': True,
        'is_limited_edition': False,
        'is_sustainable': False,
        'days_ago': 22,
        'stocks': {'UK 6': 2, 'UK 7': 3, 'UK 8': 4, 'UK 9': 2, 'UK 10': 1},  # Low Stock alert!
    },
    {
        'sku': 'NT-VS-008',
        'name': 'Volt Strike Streetwear',
        'category': 'men',
        'style': 'sneakers',
        'description': 'Bold futuristic street sneaker featuring neon volt accents, sculpted chunky midsole, and reflective heel tab.',
        'price': Decimal('3899.00'),
        'original_price': Decimal('5499.00'),
        'discount_percent': 29,
        'color_name': 'Yellow',
        'color_hex': '#EAB308',
        'accent_hex': '#111827',
        'available_colors': [
            {'name': 'Yellow', 'hex': '#EAB308'},
            {'name': 'Black', 'hex': '#111827'},
        ],
        'rating': Decimal('4.80'),
        'badge': 'LIMITED',
        'is_new_arrival': True,
        'is_best_seller': False,
        'is_limited_edition': True,
        'is_sustainable': False,
        'days_ago': 1,
        'stocks': {'UK 6': 3, 'UK 7': 4, 'UK 8': 4, 'UK 9': 2, 'UK 10': 1},  # Low stock
    },
    {
        'sku': 'NT-KT-009',
        'name': "Kids' Turbo Run Athletic",
        'category': 'kids',
        'style': 'running',
        'age_group': 'little_kids',
        'description': 'Lightweight kids’ athletic runner with easy slip-on elastic laces, velcro lock strap, and non-marking grip sole.',
        'price': Decimal('1499.00'),
        'original_price': Decimal('1999.00'),
        'discount_percent': 25,
        'color_name': 'Blue',
        'color_hex': '#0EA5E9',
        'accent_hex': '#FACC15',
        'available_colors': [
            {'name': 'Blue', 'hex': '#0EA5E9'},
            {'name': 'Red', 'hex': '#EF4444'},
        ],
        'rating': Decimal('4.90'),
        'badge': 'BEST SELLER',
        'is_new_arrival': True,
        'is_best_seller': True,
        'is_limited_edition': False,
        'is_sustainable': False,
        'days_ago': 6,
        'stocks': {'11C': 12, '12C': 15, '13C': 14, '1Y': 12, '2Y': 10, '3Y': 8},
    },
    {
        'sku': 'NT-CO-010',
        'name': 'Classic Black Oxford Leather',
        'category': 'men',
        'style': 'formal',
        'description': 'Hand-finished Ambur full-grain leather Oxford dress shoe with cushioned leather footbed and stitched welt sole.',
        'price': Decimal('3699.00'),
        'original_price': Decimal('4799.00'),
        'discount_percent': 23,
        'color_name': 'Black',
        'color_hex': '#0F172A',
        'accent_hex': '#92400E',
        'available_colors': [
            {'name': 'Black', 'hex': '#0F172A'},
            {'name': 'Brown', 'hex': '#78350F'},
        ],
        'rating': Decimal('4.85'),
        'badge': 'BEST SELLER',
        'is_new_arrival': False,
        'is_best_seller': True,
        'is_limited_edition': False,
        'is_sustainable': False,
        'days_ago': 25,
        'stocks': {'UK 6': 8, 'UK 7': 14, 'UK 8': 16, 'UK 9': 14, 'UK 10': 10, 'UK 11': 6},
    },
    {
        'sku': 'NT-UB-011',
        'name': 'Urban High-Top Street Boot',
        'category': 'men',
        'style': 'boots',
        'description': 'Rugged all-weather street boot with water-repellent matte upper, padded ankle collar, and deep lugged traction.',
        'price': Decimal('4199.00'),
        'original_price': Decimal('5699.00'),
        'discount_percent': 26,
        'color_name': 'Brown',
        'color_hex': '#78350F',
        'accent_hex': '#F59E0B',
        'available_colors': [
            {'name': 'Brown', 'hex': '#78350F'},
            {'name': 'Black', 'hex': '#111827'},
        ],
        'rating': Decimal('4.75'),
        'badge': 'LIMITED',
        'is_new_arrival': True,
        'is_best_seller': False,
        'is_limited_edition': True,
        'is_sustainable': False,
        'days_ago': 8,
        'stocks': {'UK 6': 6, 'UK 7': 9, 'UK 8': 11, 'UK 9': 8, 'UK 10': 5, 'UK 11': 3},
    },
    {
        'sku': 'NT-LF-012',
        'name': 'NT Shadow Casual Loafer',
        'category': 'men',
        'style': 'loafers',
        'description': 'Slip-on suede-finish casual loafer crafted in Ambur for smart-casual office days and weekend drives.',
        'price': Decimal('2499.00'),
        'original_price': Decimal('3299.00'),
        'discount_percent': 24,
        'color_name': 'Brown',
        'color_hex': '#57534E',
        'accent_hex': '#D97706',
        'available_colors': [
            {'name': 'Brown', 'hex': '#57534E'},
            {'name': 'Navy', 'hex': '#1E3A8A'},
        ],
        'rating': Decimal('4.65'),
        'badge': 'TOP RATED',
        'is_new_arrival': False,
        'is_best_seller': True,
        'is_limited_edition': False,
        'is_sustainable': False,
        'days_ago': 19,
        'stocks': {'UK 6': 7, 'UK 7': 10, 'UK 8': 12, 'UK 9': 10, 'UK 10': 6},
    },
    {
        'sku': 'NT-CR-013',
        'name': 'Cyber Runner 2026 Black',
        'category': 'men',
        'style': 'running',
        'description': 'Drop 2026 carbon-inspired propulsion runner with 3D-knitted upper and responsive nitrogen-infused heel pod.',
        'price': Decimal('4499.00'),
        'original_price': Decimal('5999.00'),
        'discount_percent': 25,
        'color_name': 'Black',
        'color_hex': '#18181B',
        'accent_hex': '#A855F7',
        'available_colors': [
            {'name': 'Black', 'hex': '#18181B'},
            {'name': 'Purple', 'hex': '#7C3AED'},
        ],
        'rating': Decimal('4.95'),
        'badge': 'NEW',
        'is_new_arrival': True,
        'is_best_seller': True,
        'is_limited_edition': True,
        'is_sustainable': True,
        'days_ago': 1,
        'stocks': {'UK 6': 10, 'UK 7': 14, 'UK 8': 18, 'UK 9': 14, 'UK 10': 8, 'UK 11': 5},
    },
    {
        'sku': 'NT-LC-014',
        'name': 'Lilac Cloud Walk Sneakers',
        'category': 'women',
        'style': 'sneakers',
        'description': 'Soft lilac pastel women’s platform sneaker with pillowy arch support and ultra-light EVA outsole.',
        'price': Decimal('2699.00'),
        'original_price': Decimal('3599.00'),
        'discount_percent': 25,
        'color_name': 'Purple',
        'color_hex': '#A855F7',
        'accent_hex': '#FDE047',
        'available_colors': [
            {'name': 'Purple', 'hex': '#A855F7'},
            {'name': 'White', 'hex': '#F8FAFC'},
        ],
        'rating': Decimal('4.85'),
        'badge': 'NEW',
        'is_new_arrival': True,
        'is_best_seller': True,
        'is_limited_edition': False,
        'is_sustainable': True,
        'days_ago': 3,
        'stocks': {'UK 4': 10, 'UK 5': 15, 'UK 6': 18, 'UK 7': 12, 'UK 8': 7},
    },
    {
        'sku': 'NT-WB-015',
        'name': 'Aura Women Ballet Flat',
        'category': 'women',
        'style': 'flats',
        'description': 'Minimalist cushioned ballet flat with breathable micro-suede lining for effortless office-to-evening comfort.',
        'price': Decimal('1599.00'),
        'original_price': Decimal('2199.00'),
        'discount_percent': 27,
        'color_name': 'Beige',
        'color_hex': '#D6B89C',
        'accent_hex': '#6D28D9',
        'available_colors': [
            {'name': 'Beige', 'hex': '#D6B89C'},
            {'name': 'Black', 'hex': '#111827'},
        ],
        'rating': Decimal('4.70'),
        'badge': 'TOP RATED',
        'is_new_arrival': False,
        'is_best_seller': True,
        'is_limited_edition': False,
        'is_sustainable': True,
        'days_ago': 20,
        'stocks': {'UK 4': 11, 'UK 5': 14, 'UK 6': 16, 'UK 7': 10, 'UK 8': 6},
    },
    {
        'sku': 'NT-WR-016',
        'name': 'Strider Pro Women Runner',
        'category': 'women',
        'style': 'running',
        'description': 'Ergonomic women’s distance runner engineered with heel-strike shock absorption and breathable rose-violet mesh.',
        'price': Decimal('2999.00'),
        'original_price': Decimal('3999.00'),
        'discount_percent': 25,
        'color_name': 'Purple',
        'color_hex': '#7E22CE',
        'accent_hex': '#F472B6',
        'available_colors': [
            {'name': 'Purple', 'hex': '#7E22CE'},
            {'name': 'Pink', 'hex': '#EC4899'},
        ],
        'rating': Decimal('4.80'),
        'badge': 'NEW',
        'is_new_arrival': True,
        'is_best_seller': False,
        'is_limited_edition': False,
        'is_sustainable': False,
        'days_ago': 4,
        'stocks': {'UK 4': 8, 'UK 5': 12, 'UK 6': 15, 'UK 7': 11, 'UK 8': 6},
    },
    {
        'sku': 'NT-WL-017',
        'name': 'Velvet Step Women Loafer',
        'category': 'women',
        'style': 'loafers',
        'description': 'Chic slip-on women’s loafer with gold-tone accent detail and soft anatomical arch support.',
        'price': Decimal('2199.00'),
        'original_price': Decimal('2899.00'),
        'discount_percent': 24,
        'color_name': 'Black',
        'color_hex': '#1E293B',
        'accent_hex': '#FACC15',
        'available_colors': [
            {'name': 'Black', 'hex': '#1E293B'},
            {'name': 'Brown', 'hex': '#92400E'},
        ],
        'rating': Decimal('4.60'),
        'badge': '',
        'is_new_arrival': False,
        'is_best_seller': False,
        'is_limited_edition': False,
        'is_sustainable': False,
        'days_ago': 28,
        'stocks': {'UK 4': 6, 'UK 5': 8, 'UK 6': 9, 'UK 7': 6, 'UK 8': 4},
    },
    {
        'sku': 'NT-WF-018',
        'name': 'Mint Breeze Women Casual',
        'category': 'women',
        'style': 'casual',
        'description': 'Eco-knit women’s slip-on casual sneaker made from recycled yarns and natural rubber outsole.',
        'price': Decimal('1899.00'),
        'original_price': Decimal('2499.00'),
        'discount_percent': 24,
        'color_name': 'Green',
        'color_hex': '#10B981',
        'accent_hex': '#F8FAFC',
        'available_colors': [
            {'name': 'Green', 'hex': '#10B981'},
            {'name': 'White', 'hex': '#F8FAFC'},
        ],
        'rating': Decimal('4.75'),
        'badge': 'TOP RATED',
        'is_new_arrival': True,
        'is_best_seller': False,
        'is_limited_edition': False,
        'is_sustainable': True,
        'days_ago': 7,
        'stocks': {'UK 4': 2, 'UK 5': 3, 'UK 6': 3, 'UK 7': 2, 'UK 8': 1},  # Low stock
    },
    {
        'sku': 'NT-KS-019',
        'name': 'Junior Scholar Black School Shoe',
        'category': 'kids',
        'style': 'school',
        'age_group': 'big_kids',
        'description': 'Durable scuff-resistant school shoe with cushioned collar, breathable lining, and anti-slip sole for all-day school wear.',
        'price': Decimal('1199.00'),
        'original_price': Decimal('1599.00'),
        'discount_percent': 25,
        'color_name': 'Black',
        'color_hex': '#111827',
        'accent_hex': '#374151',
        'available_colors': [
            {'name': 'Black', 'hex': '#111827'},
        ],
        'rating': Decimal('4.80'),
        'badge': 'BEST SELLER',
        'is_new_arrival': False,
        'is_best_seller': True,
        'is_limited_edition': False,
        'is_sustainable': False,
        'days_ago': 30,
        'stocks': {'1Y': 14, '2Y': 18, '3Y': 16, 'UK 2': 12, 'UK 3': 10, 'UK 4': 8},
    },
    {
        'sku': 'NT-KT-020',
        'name': 'Toddler Hop Velcro Sneaker',
        'category': 'kids',
        'style': 'casual',
        'age_group': 'toddler',
        'description': 'Ultra-soft toddler sneaker with wide dual-strap velcro opening, toe bumper protection, and cheerful purple-yellow trim.',
        'price': Decimal('999.00'),
        'original_price': Decimal('1399.00'),
        'discount_percent': 29,
        'color_name': 'Purple',
        'color_hex': '#7C3AED',
        'accent_hex': '#FACC15',
        'available_colors': [
            {'name': 'Purple', 'hex': '#7C3AED'},
            {'name': 'Pink', 'hex': '#EC4899'},
        ],
        'rating': Decimal('4.90'),
        'badge': 'NEW',
        'is_new_arrival': True,
        'is_best_seller': False,
        'is_limited_edition': False,
        'is_sustainable': False,
        'days_ago': 5,
        'stocks': {'11C': 10, '12C': 12, '13C': 10},
    },
    {
        'sku': 'NT-KP-021',
        'name': 'Junior Play Spark Sneaker',
        'category': 'kids',
        'style': 'sneakers',
        'age_group': 'big_kids',
        'description': 'High-energy kids’ playground sneaker with reinforced toe cap and springy EVA cushioning.',
        'price': Decimal('1699.00'),
        'original_price': Decimal('2299.00'),
        'discount_percent': 26,
        'color_name': 'Red',
        'color_hex': '#EF4444',
        'accent_hex': '#FACC15',
        'available_colors': [
            {'name': 'Red', 'hex': '#EF4444'},
            {'name': 'Blue', 'hex': '#2563EB'},
        ],
        'rating': Decimal('4.70'),
        'badge': 'TOP RATED',
        'is_new_arrival': True,
        'is_best_seller': False,
        'is_limited_edition': False,
        'is_sustainable': False,
        'days_ago': 9,
        'stocks': {'1Y': 9, '2Y': 12, '3Y': 10, 'UK 2': 8, 'UK 3': 7},
    },
    {
        'sku': 'NT-MF-022',
        'name': 'Heritage Tan Derby Formal',
        'category': 'men',
        'style': 'formal',
        'description': 'Rich cognac-tan Derby leather shoe crafted by master artisans in Ambur with cushioned comfort insole.',
        'price': Decimal('3599.00'),
        'original_price': Decimal('4699.00'),
        'discount_percent': 23,
        'color_name': 'Brown',
        'color_hex': '#92400E',
        'accent_hex': '#F59E0B',
        'available_colors': [
            {'name': 'Brown', 'hex': '#92400E'},
            {'name': 'Black', 'hex': '#111827'},
        ],
        'rating': Decimal('4.80'),
        'badge': 'TOP RATED',
        'is_new_arrival': False,
        'is_best_seller': True,
        'is_limited_edition': False,
        'is_sustainable': False,
        'days_ago': 16,
        'stocks': {'UK 6': 7, 'UK 7': 10, 'UK 8': 14, 'UK 9': 10, 'UK 10': 6},
    },
    {
        'sku': 'NT-MT-023',
        'name': 'Apex Nitro Marathon Runner',
        'category': 'men',
        'style': 'running',
        'description': 'Long-distance tempo runner with high-stack foam geometry and breathable open-weave upper.',
        'price': Decimal('4299.00'),
        'original_price': Decimal('5499.00'),
        'discount_percent': 22,
        'color_name': 'Blue',
        'color_hex': '#1D4ED8',
        'accent_hex': '#38BDF8',
        'available_colors': [
            {'name': 'Blue', 'hex': '#1D4ED8'},
            {'name': 'Yellow', 'hex': '#EAB308'},
        ],
        'rating': Decimal('4.85'),
        'badge': 'NEW',
        'is_new_arrival': True,
        'is_best_seller': False,
        'is_limited_edition': False,
        'is_sustainable': True,
        'days_ago': 2,
        'stocks': {'UK 6': 8, 'UK 7': 12, 'UK 8': 14, 'UK 9': 12, 'UK 10': 8, 'UK 11': 4},
    },
    {
        'sku': 'NT-WS-024',
        'name': 'Nova Women Training Flex',
        'category': 'women',
        'style': 'training',
        'description': 'Supportive studio & cross-training shoe with sculpted arch cradle and breathable charcoal-purple knit.',
        'price': Decimal('2799.00'),
        'original_price': Decimal('3699.00'),
        'discount_percent': 24,
        'color_name': 'Grey',
        'color_hex': '#475569',
        'accent_hex': '#A855F7',
        'available_colors': [
            {'name': 'Grey', 'hex': '#475569'},
            {'name': 'Pink', 'hex': '#EC4899'},
        ],
        'rating': Decimal('4.75'),
        'badge': '',
        'is_new_arrival': False,
        'is_best_seller': True,
        'is_limited_edition': False,
        'is_sustainable': False,
        'days_ago': 12,
        'stocks': {'UK 4': 9, 'UK 5': 11, 'UK 6': 13, 'UK 7': 10, 'UK 8': 5},
    },
    {
        'sku': 'NT-UX-025',
        'name': 'NT Eclipse 2026 Edition',
        'category': 'unisex',
        'style': 'sneakers',
        'description': 'Collector-grade NT Eclipse drop featuring royal purple suede accents, gold lace tips, and air-pod cushioning.',
        'price': Decimal('4799.00'),
        'original_price': Decimal('6499.00'),
        'discount_percent': 26,
        'color_name': 'Purple',
        'color_hex': '#4C1D95',
        'accent_hex': '#FACC15',
        'available_colors': [
            {'name': 'Purple', 'hex': '#4C1D95'},
            {'name': 'Black', 'hex': '#0F172A'},
        ],
        'rating': Decimal('4.95'),
        'badge': 'LIMITED',
        'is_new_arrival': True,
        'is_best_seller': True,
        'is_limited_edition': True,
        'is_sustainable': True,
        'days_ago': 1,
        'stocks': {'UK 5': 4, 'UK 6': 6, 'UK 7': 8, 'UK 8': 8, 'UK 9': 6, 'UK 10': 4},
    },
    {
        'sku': 'NT-WB-026',
        'name': 'Sienna Ankle Chelsea Boot',
        'category': 'women',
        'style': 'boots',
        'description': 'Sleek pull-on women’s Chelsea ankle boot with elastic side gussets and cushioned block heel.',
        'price': Decimal('3399.00'),
        'original_price': Decimal('4499.00'),
        'discount_percent': 24,
        'color_name': 'Brown',
        'color_hex': '#6B4423',
        'accent_hex': '#F59E0B',
        'available_colors': [
            {'name': 'Brown', 'hex': '#6B4423'},
            {'name': 'Black', 'hex': '#111827'},
        ],
        'rating': Decimal('4.70'),
        'badge': '',
        'is_new_arrival': False,
        'is_best_seller': False,
        'is_limited_edition': False,
        'is_sustainable': False,
        'days_ago': 21,
        'stocks': {'UK 4': 0, 'UK 5': 0, 'UK 6': 0, 'UK 7': 0},  # Out of Stock example for Admin table!
    },
]

SAMPLE_REVIEWS = [
    ('Rahul Kumar', 5, 'Super comfortable cushioning! Wore them all day in Chennai without any foot fatigue.'),
    ('Priya Sharma', 5, 'Love the color finish and true-to-size UK fit. Delivery was super quick too.'),
    ('Arjun Mehta', 4, 'Great grip and premium build quality for the price. Worth every rupee.'),
    ('Sneha Nair', 5, 'Stylish design and feels featherlight on morning walks.'),
    ('Vikram Patel', 5, 'Best Indian footwear brand right now. Ambur craftsmanship really shows.'),
]


class Command(BaseCommand):
    help = 'Seeds NT Footwear products, generated shoe artwork, coupons, users, reviews, and sample orders.'

    def add_arguments(self, parser):
        parser.add_argument(
            '--regenerate-images',
            action='store_true',
            help='Overwrite existing shoe PNG files in media/shoes/ with freshly generated placeholders.',
        )

    @transaction.atomic
    def handle(self, *args, **options):
        regenerate_images = options.get('regenerate_images', False)
        media_shoes_dir = Path(settings.MEDIA_ROOT) / 'shoes'
        media_shoes_dir.mkdir(parents=True, exist_ok=True)

        # Generate fallback default shoe PNG
        default_png = media_shoes_dir / 'default-shoe.png'
        if regenerate_images or not default_png.exists():
            render_shoe_png(default_png, 'sneakers', '#6D28D9', '#FACC15')

        # 1. Users
        owner, created_owner = User.objects.get_or_create(
            email='naveen@ntfootwear.in',
            defaults={
                'full_name': 'Naveen Kumar T.',
                'phone': '9876543210',
                'role': 'owner',
                'is_staff': True,
                'is_superuser': True,
            },
        )
        owner.set_password('Admin@123')
        owner.role = 'owner'
        owner.is_staff = True
        owner.is_superuser = True
        owner.save()

        customer, _ = User.objects.get_or_create(
            email='customer@ntfootwear.in',
            defaults={
                'full_name': 'Rahul Kumar',
                'phone': '9876501234',
                'role': 'customer',
            },
        )
        customer.set_password('User@123')
        customer.save()

        priya, _ = User.objects.get_or_create(
            email='priya@example.com',
            defaults={
                'full_name': 'Priya Sharma',
                'phone': '9840123456',
                'role': 'customer',
            },
        )
        priya.set_password('User@123')
        priya.save()

        arjun, _ = User.objects.get_or_create(
            email='arjun@example.com',
            defaults={
                'full_name': 'Arjun Mehta',
                'phone': '9820112233',
                'role': 'customer',
            },
        )
        arjun.set_password('User@123')
        arjun.save()

        # 2. Products & Shoe PNG Artwork
        now = timezone.now()
        seeded_products = []
        for idx, item in enumerate(PRODUCTS_SEED):
            filename = f"{item['sku'].lower()}.png"
            rel_path = f'shoes/{filename}'
            full_path = media_shoes_dir / filename
            if regenerate_images or not full_path.exists():
                render_shoe_png(
                    full_path,
                    style=item['style'],
                    primary_hex=item['color_hex'],
                    accent_hex=item.get('accent_hex', '#FACC15'),
                )

            product, _ = Product.objects.update_or_create(
                sku=item['sku'],
                defaults={
                    'name': item['name'],
                    'brand': 'NT Footwear',
                    'category': item['category'],
                    'style': item['style'],
                    'gender_group': item['category'].title(),
                    'age_group': item.get('age_group', ''),
                    'description': item['description'],
                    'price': item['price'],
                    'original_price': item['original_price'],
                    'discount_percent': item['discount_percent'],
                    'color_name': item['color_name'],
                    'color_hex': item['color_hex'],
                    'available_colors': item['available_colors'],
                    'rating': item['rating'],
                    'badge': item['badge'],
                    'is_new_arrival': item['is_new_arrival'],
                    'is_best_seller': item['is_best_seller'],
                    'is_limited_edition': item['is_limited_edition'],
                    'is_sustainable': item['is_sustainable'],
                    'image': rel_path,
                    'created_at': now - timedelta(days=item.get('days_ago', 10)),
                },
            )
            for size_label, qty in item['stocks'].items():
                ProductSizeStock.objects.update_or_create(
                    product=product,
                    size=size_label,
                    defaults={'quantity': qty},
                )

            # Seed sample reviews if none exist yet
            if product.reviews.count() == 0:
                r1 = SAMPLE_REVIEWS[idx % len(SAMPLE_REVIEWS)]
                r2 = SAMPLE_REVIEWS[(idx + 1) % len(SAMPLE_REVIEWS)]
                Review.objects.create(product=product, user_name=r1[0], rating=r1[1], comment=r1[2])
                Review.objects.create(product=product, user_name=r2[0], rating=r2[1], comment=r2[2])
                product.recalculate_rating()

            seeded_products.append(product)

        # Wishlist demo items
        if seeded_products:
            WishlistItem.objects.get_or_create(user=customer, product=seeded_products[0])
            WishlistItem.objects.get_or_create(user=customer, product=seeded_products[3])

        # 3. Coupons
        future_date = timezone.localdate() + timedelta(days=180)
        coupons_seed = [
            ('NTFIRST500', 'flat', Decimal('500.00'), Decimal('1499.00')),
            ('WELCOME10', 'percent', Decimal('10.00'), Decimal('999.00')),
            ('STEP20', 'percent', Decimal('20.00'), Decimal('1999.00')),
        ]
        for code, dtype, dval, min_amt in coupons_seed:
            Coupon.objects.update_or_create(
                code=code,
                defaults={
                    'discount_type': dtype,
                    'discount_value': dval,
                    'min_order_amount': min_amt,
                    'is_active': True,
                    'expiry_date': future_date,
                },
            )

        # 4. Sample Orders
        sample_orders = [
            {
                'order_number': 'NT-84920',
                'user': customer,
                'full_name': 'Rahul Kumar',
                'phone': '9876501234',
                'street_address': '42 Anna Salai, Nungambakkam',
                'area': 'Central Chennai',
                'city': 'Chennai',
                'state': 'Tamil Nadu',
                'pincode': '600034',
                'address_type': 'home',
                'payment_method': 'upi',
                'coupon_code': 'NTFIRST500',
                'status': 'shipped',
                'days_ago': 2,
                'items': [(seeded_products[0], 'UK 8', 1), (seeded_products[4], 'UK 8', 1)],
            },
            {
                'order_number': 'NT-84921',
                'user': priya,
                'full_name': 'Priya Sharma',
                'phone': '9840123456',
                'street_address': '18 Indiranagar 100ft Road',
                'area': 'Indiranagar',
                'city': 'Bengaluru',
                'state': 'Karnataka',
                'pincode': '560038',
                'address_type': 'work',
                'payment_method': 'card',
                'coupon_code': 'STEP20',
                'status': 'delivered',
                'days_ago': 6,
                'items': [(seeded_products[3], 'UK 6', 1), (seeded_products[13], 'UK 6', 1)],
            },
            {
                'order_number': 'NT-84922',
                'user': arjun,
                'full_name': 'Arjun Mehta',
                'phone': '9820112233',
                'street_address': '702 Sea Breeze Towers, Bandra West',
                'area': 'Bandra',
                'city': 'Mumbai',
                'state': 'Maharashtra',
                'pincode': '400050',
                'address_type': 'home',
                'payment_method': 'netbanking',
                'coupon_code': '',
                'status': 'confirmed',
                'days_ago': 1,
                'items': [(seeded_products[12], 'UK 9', 1)],
            },
            {
                'order_number': 'NT-84923',
                'user': customer,
                'full_name': 'Rahul Kumar',
                'phone': '9876501234',
                'street_address': '42 Anna Salai, Nungambakkam',
                'area': 'Central Chennai',
                'city': 'Chennai',
                'state': 'Tamil Nadu',
                'pincode': '600034',
                'address_type': 'home',
                'payment_method': 'cod',
                'coupon_code': '',
                'status': 'delivered',
                'days_ago': 12,
                'items': [(seeded_products[9], 'UK 8', 1)],
            },
            {
                'order_number': 'NT-84924',
                'user': None,
                'full_name': 'Karthik Subramanian',
                'phone': '9790123456',
                'street_address': '15 S.K. Road, Ambur',
                'area': 'Ambur',
                'city': 'Tirupattur',
                'state': 'Tamil Nadu',
                'pincode': '635802',
                'address_type': 'home',
                'payment_method': 'upi',
                'coupon_code': 'WELCOME10',
                'status': 'pending',
                'days_ago': 0,
                'items': [(seeded_products[8], '1Y', 2)],
            },
        ]

        for odata in sample_orders:
            if Order.objects.filter(order_number=odata['order_number']).exists():
                continue
            subtotal = sum(p.price * q for p, _, q in odata['items'])
            shipping = Decimal('0.00') if subtotal >= Decimal('999.00') else Decimal('99.00')
            discount = Decimal('0.00')
            if odata['coupon_code']:
                coupon = Coupon.objects.filter(code=odata['coupon_code']).first()
                if coupon:
                    discount, _ = coupon.evaluate(subtotal)
            total = max(Decimal('0.00'), subtotal - discount + shipping)

            order = Order.objects.create(
                order_number=odata['order_number'],
                user=odata['user'],
                full_name=odata['full_name'],
                phone=odata['phone'],
                street_address=odata['street_address'],
                area=odata['area'],
                city=odata['city'],
                state=odata['state'],
                pincode=odata['pincode'],
                address_type=odata['address_type'],
                payment_method=odata['payment_method'],
                coupon_code=odata['coupon_code'],
                subtotal=subtotal,
                shipping_fee=shipping,
                discount_amount=discount,
                total_amount=total,
                status=odata['status'],
                created_at=now - timedelta(days=odata['days_ago']),
            )
            for prod, size_label, qty in odata['items']:
                OrderItem.objects.create(
                    order=order,
                    product=prod,
                    product_name=prod.name,
                    product_sku=prod.sku,
                    size=size_label,
                    quantity=qty,
                    unit_price=prod.price,
                    line_total=prod.price * qty,
                )

        self.stdout.write(
            self.style.SUCCESS(
                f'Seeded {Product.objects.count()} products, {Coupon.objects.count()} coupons, '
                f'{Order.objects.count()} orders, and demo accounts (naveen@ntfootwear.in / customer@ntfootwear.in).'
            )
        )
