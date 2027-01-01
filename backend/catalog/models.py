from decimal import Decimal
from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models
from django.db.models import Avg, Count, Sum
from django.utils import timezone
from django.utils.text import slugify


class Product(models.Model):
    CATEGORY_CHOICES = [
        ('men', 'Men'),
        ('women', 'Women'),
        ('kids', 'Kids'),
        ('unisex', 'Unisex'),
    ]

    STYLE_CHOICES = [
        ('sneakers', 'Sneakers'),
        ('running', 'Running'),
        ('formal', 'Formal'),
        ('loafers', 'Loafers'),
        ('boots', 'Boots'),
        ('flats', 'Flats'),
        ('school', 'School'),
        ('training', 'Training'),
        ('casual', 'Casual'),
    ]

    AGE_GROUP_CHOICES = [
        ('', 'N/A'),
        ('toddler', 'Toddler'),
        ('little_kids', 'Little Kids'),
        ('big_kids', 'Big Kids'),
    ]

    BADGE_CHOICES = [
        ('', 'None'),
        ('NEW', 'NEW'),
        ('BEST SELLER', 'BEST SELLER'),
        ('TOP RATED', 'TOP RATED'),
        ('LIMITED', 'LIMITED'),
    ]

    sku = models.CharField(max_length=40, unique=True)
    name = models.CharField(max_length=200)
    slug = models.SlugField(max_length=220, unique=True, blank=True)
    brand = models.CharField(max_length=100, default='NT Footwear')
    category = models.CharField(max_length=20, choices=CATEGORY_CHOICES, default='men')
    style = models.CharField(max_length=30, choices=STYLE_CHOICES, default='sneakers')
    gender_group = models.CharField(max_length=40, blank=True, default='')
    age_group = models.CharField(max_length=20, choices=AGE_GROUP_CHOICES, blank=True, default='')
    description = models.TextField(blank=True, default='')
    price = models.DecimalField(max_digits=10, decimal_places=2)
    original_price = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    discount_percent = models.PositiveIntegerField(default=0)
    color_name = models.CharField(max_length=50, default='Black')
    color_hex = models.CharField(max_length=16, default='#111827')
    available_colors = models.JSONField(default=list, blank=True)
    rating = models.DecimalField(max_digits=3, decimal_places=2, default=Decimal('4.50'))
    review_count = models.PositiveIntegerField(default=0)
    badge = models.CharField(max_length=20, choices=BADGE_CHOICES, blank=True, default='')
    is_new_arrival = models.BooleanField(default=False)
    is_best_seller = models.BooleanField(default=False)
    is_limited_edition = models.BooleanField(default=False)
    is_sustainable = models.BooleanField(default=False)
    image = models.ImageField(upload_to='shoes/', null=True, blank=True)
    created_at = models.DateTimeField(default=timezone.now)

    class Meta:
        ordering = ['-created_at', 'id']

    def save(self, *args, **kwargs):
        if not self.slug:
            base_slug = slugify(self.name) or slugify(self.sku) or 'nt-shoe'
            candidate = base_slug
            counter = 1
            while Product.objects.filter(slug=candidate).exclude(pk=self.pk).exists():
                candidate = f'{base_slug}-{counter}'
                counter += 1
            self.slug = candidate

        if not self.gender_group:
            self.gender_group = self.get_category_display()

        if self.original_price and self.original_price > self.price and not self.discount_percent:
            diff = self.original_price - self.price
            self.discount_percent = int(round((diff / self.original_price) * 100))

        super().save(*args, **kwargs)

    @property
    def image_url(self):
        if self.image and self.image.name:
            return f'{settings.MEDIA_URL}{self.image.name}'
        return f'{settings.MEDIA_URL}shoes/default-shoe.png'

    @property
    def total_stock(self):
        if hasattr(self, '_prefetched_objects_cache') and 'size_stocks' in self._prefetched_objects_cache:
            return sum(s.quantity for s in self.size_stocks.all())
        agg = self.size_stocks.aggregate(total=Sum('quantity'))
        return agg['total'] or 0

    @property
    def stock_status(self):
        total = self.total_stock
        if total <= 0:
            return 'Out of Stock'
        if total <= 15:
            return 'Low Stock'
        return 'In Stock'

    def recalculate_rating(self):
        agg = Review.objects.filter(product_id=self.pk).aggregate(avg=Avg('rating'), cnt=Count('id'))
        count = agg['cnt'] or 0
        self.review_count = count
        if count > 0 and agg['avg'] is not None:
            self.rating = Decimal(str(round(float(agg['avg']), 2)))
        self.save(update_fields=['rating', 'review_count'])

    def __str__(self):
        return f'{self.name} ({self.sku})'


class ProductSizeStock(models.Model):
    product = models.ForeignKey(Product, related_name='size_stocks', on_delete=models.CASCADE)
    size = models.CharField(max_length=20)
    quantity = models.PositiveIntegerField(default=0)

    class Meta:
        unique_together = ('product', 'size')
        ordering = ['id']

    def __str__(self):
        return f'{self.product.sku} - {self.size}: {self.quantity}'


class Review(models.Model):
    product = models.ForeignKey(Product, related_name='reviews', on_delete=models.CASCADE)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL)
    user_name = models.CharField(max_length=120)
    rating = models.PositiveSmallIntegerField(validators=[MinValueValidator(1), MaxValueValidator(5)])
    comment = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f'{self.product.sku} - {self.user_name} ({self.rating}/5)'


class WishlistItem(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, related_name='wishlist_items', on_delete=models.CASCADE)
    product = models.ForeignKey(Product, related_name='wishlisted_by', on_delete=models.CASCADE)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('user', 'product')
        ordering = ['-created_at']

    def __str__(self):
        return f'{self.user.email} -> {self.product.sku}'
