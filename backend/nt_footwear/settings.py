"""
Django settings for NT FOOTWEAR backend.
Supports PostgreSQL via .env with automatic SQLite fallback when local PostgreSQL is unavailable.
"""
import os
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / '.env')

SECRET_KEY = os.getenv('SECRET_KEY', 'nt-footwear-dev-secret-key-change-in-production')
DEBUG = os.getenv('DEBUG', 'True').lower() in ('1', 'true', 'yes')
ALLOWED_HOSTS = [
    h.strip() for h in os.getenv('ALLOWED_HOSTS', 'localhost,127.0.0.1').split(',') if h.strip()
]


def _resolve_database():
    """Return (DATABASES_dict, active_backend_label, fallback_reason)."""
    db_engine = os.getenv('DB_ENGINE', 'django.db.backends.postgresql').strip()
    db_name = os.getenv('DB_NAME', 'nt_footwear').strip()
    db_user = os.getenv('DB_USER', 'postgres').strip()
    db_password = os.getenv('DB_PASSWORD', 'postgres')
    db_host = os.getenv('DB_HOST', '127.0.0.1').strip()
    db_port = os.getenv('DB_PORT', '5432').strip()
    auto_fallback = os.getenv('DB_AUTO_FALLBACK', 'True').lower() in ('1', 'true', 'yes')

    sqlite_config = {
        'ENGINE': 'django.db.backends.sqlite3',
        'NAME': BASE_DIR / 'db.sqlite3',
    }

    if 'sqlite' in db_engine.lower():
        return {'default': sqlite_config}, 'sqlite3', 'Configured via DB_ENGINE'

    if 'postgresql' in db_engine.lower() or 'postgres' in db_engine.lower():
        pg_config = {
            'ENGINE': 'django.db.backends.postgresql',
            'NAME': db_name,
            'USER': db_user,
            'PASSWORD': db_password,
            'HOST': db_host,
            'PORT': db_port,
        }
        try:
            import psycopg2
            from psycopg2 import sql

            try:
                conn = psycopg2.connect(
                    dbname=db_name,
                    user=db_user,
                    password=db_password,
                    host=db_host,
                    port=db_port,
                    connect_timeout=1,
                )
                conn.close()
                return {'default': pg_config}, 'postgresql', ''
            except psycopg2.OperationalError as exc:
                # If server is reachable but target database does not exist yet, create it.
                if 'does not exist' in str(exc).lower():
                    admin_conn = psycopg2.connect(
                        dbname='postgres',
                        user=db_user,
                        password=db_password,
                        host=db_host,
                        port=db_port,
                        connect_timeout=1,
                    )
                    admin_conn.autocommit = True
                    with admin_conn.cursor() as cur:
                        cur.execute(sql.SQL('CREATE DATABASE {}').format(sql.Identifier(db_name)))
                    admin_conn.close()
                    return {'default': pg_config}, 'postgresql', ''
                raise
        except Exception as exc:
            if auto_fallback:
                return {'default': sqlite_config}, 'sqlite3', f'PostgreSQL unreachable ({exc}); using SQLite fallback'
            raise

    return {'default': sqlite_config}, 'sqlite3', 'Default SQLite'


DATABASES, ACTIVE_DB_BACKEND, DB_FALLBACK_REASON = _resolve_database()

INSTALLED_APPS = [
    'django.contrib.admin',
    'django.contrib.auth',
    'django.contrib.contenttypes',
    'django.contrib.sessions',
    'django.contrib.messages',
    'django.contrib.staticfiles',
    # Third-party
    'corsheaders',
    'rest_framework',
    'rest_framework.authtoken',
    # Local apps
    'accounts',
    'catalog',
    'orders',
    'support',
]

MIDDLEWARE = [
    'corsheaders.middleware.CorsMiddleware',
    'django.middleware.security.SecurityMiddleware',
    'django.contrib.sessions.middleware.SessionMiddleware',
    'django.middleware.common.CommonMiddleware',
    'django.middleware.csrf.CsrfViewMiddleware',
    'django.contrib.auth.middleware.AuthenticationMiddleware',
    'django.contrib.messages.middleware.MessageMiddleware',
    'django.middleware.clickjacking.XFrameOptionsMiddleware',
]

ROOT_URLCONF = 'nt_footwear.urls'

TEMPLATES = [
    {
        'BACKEND': 'django.template.backends.django.DjangoTemplates',
        'DIRS': [],
        'APP_DIRS': True,
        'OPTIONS': {
            'context_processors': [
                'django.template.context_processors.request',
                'django.contrib.auth.context_processors.auth',
                'django.contrib.messages.context_processors.messages',
            ],
        },
    },
]

WSGI_APPLICATION = 'nt_footwear.wsgi.application'
ASGI_APPLICATION = 'nt_footwear.asgi.application'

AUTH_USER_MODEL = 'accounts.User'

AUTH_PASSWORD_VALIDATORS = [
    {'NAME': 'django.contrib.auth.password_validation.MinimumLengthValidator', 'OPTIONS': {'min_length': 6}},
]

LANGUAGE_CODE = 'en-us'
TIME_ZONE = 'Asia/Kolkata'
USE_I18N = True
USE_TZ = True

STATIC_URL = '/static/'
STATIC_ROOT = BASE_DIR / 'staticfiles'

MEDIA_URL = '/media/'
MEDIA_ROOT = BASE_DIR / 'media'

DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'

CORS_ALLOW_ALL_ORIGINS = True
CORS_ALLOW_CREDENTIALS = True

REST_FRAMEWORK = {
    'DEFAULT_AUTHENTICATION_CLASSES': [
        'accounts.authentication.FlexibleTokenAuthentication',
        'rest_framework.authentication.SessionAuthentication',
    ],
    'DEFAULT_PERMISSION_CLASSES': [
        'rest_framework.permissions.AllowAny',
    ],
}
