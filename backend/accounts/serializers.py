from django.contrib.auth import get_user_model
from django.db.models import Q
from rest_framework import serializers
from .models import normalize_phone

User = get_user_model()


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ('id', 'full_name', 'email', 'phone', 'role', 'is_staff', 'date_joined')
        read_only_fields = ('id', 'role', 'is_staff', 'date_joined')


class RegisterSerializer(serializers.Serializer):
    full_name = serializers.CharField(max_length=150)
    email = serializers.EmailField()
    phone = serializers.CharField(max_length=20, required=False, allow_blank=True)
    password = serializers.CharField(write_only=True, min_length=6)

    def validate_email(self, value):
        email = value.strip().lower()
        if User.objects.filter(email__iexact=email).exists():
            raise serializers.ValidationError('An account with this email already exists.')
        return email

    def validate_phone(self, value):
        if not value or not value.strip():
            return None
        normalized = normalize_phone(value)
        if not normalized or len(normalized) != 10:
            raise serializers.ValidationError('Please enter a valid 10-digit phone number.')
        if User.objects.filter(phone=normalized).exists():
            raise serializers.ValidationError('An account with this phone number already exists.')
        return normalized

    def create(self, validated_data):
        return User.objects.create_user(
            email=validated_data['email'],
            full_name=validated_data['full_name'],
            phone=validated_data.get('phone'),
            password=validated_data['password'],
            role='customer',
        )


class LoginSerializer(serializers.Serializer):
    identifier = serializers.CharField(required=False, allow_blank=True)
    email = serializers.EmailField(required=False, allow_blank=True)
    phone = serializers.CharField(required=False, allow_blank=True)
    password = serializers.CharField(write_only=True)

    def validate(self, attrs):
        identifier = (
            attrs.get('identifier')
            or attrs.get('email')
            or attrs.get('phone')
            or ''
        ).strip()
        password = attrs.get('password') or ''

        if not identifier:
            raise serializers.ValidationError({'identifier': 'Email or 10-digit phone number is required.'})

        normalized_phone = normalize_phone(identifier) if '@' not in identifier else None
        query = Q(email__iexact=identifier)
        if normalized_phone:
            query |= Q(phone=normalized_phone)

        user = User.objects.filter(query).first()
        if not user or not user.check_password(password):
            raise serializers.ValidationError('Invalid email/phone or password.')
        if not user.is_active:
            raise serializers.ValidationError('This account is disabled.')

        attrs['user'] = user
        return attrs
