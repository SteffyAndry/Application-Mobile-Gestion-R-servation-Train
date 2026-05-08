from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent

SECRET_KEY = 'django-insecure-*^ifivso@yyhprw$#y98l-1d^lt-y16x-nal7+!ht1tx$a48hx'

DEBUG = True

# ✅ Toutes les IP possibles autorisées
ALLOWED_HOSTS = [
    '192.168.43.84',   # ← Nouvelle IP hotspot
    '192.168.1.156',   # ancienne IP
    '172.20.10.3',     # ancienne IP hotspot
    '127.0.0.1',
    'localhost',
    '*',               # ← autorise tout en développement
]

INSTALLED_APPS = [
    'django.contrib.admin',
    'django.contrib.auth',
    'django.contrib.contenttypes',
    'django.contrib.sessions',
    'django.contrib.messages',
    'django.contrib.staticfiles',
    'corsheaders',      # ✅ CORS
    'rest_framework',
    'reservations',
]

MIDDLEWARE = [
    'corsheaders.middleware.CorsMiddleware',   # ✅ EN PREMIER obligatoirement
    'django.middleware.security.SecurityMiddleware',
    'django.contrib.sessions.middleware.SessionMiddleware',
    'django.middleware.common.CommonMiddleware',
    # ✅ CSRF désactivé pour l'API mobile (React Native ne gère pas les tokens CSRF)
    # 'django.middleware.csrf.CsrfViewMiddleware',
    'django.contrib.auth.middleware.AuthenticationMiddleware',
    'django.contrib.messages.middleware.MessageMiddleware',
    'django.middleware.clickjacking.XFrameOptionsMiddleware',
]

ROOT_URLCONF = 'train_api.urls'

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

WSGI_APPLICATION = 'train_api.wsgi.application'

DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.sqlite3',
        'NAME': BASE_DIR / 'db.sqlite3',
    }
}

AUTH_PASSWORD_VALIDATORS = [
    {'NAME': 'django.contrib.auth.password_validation.UserAttributeSimilarityValidator'},
    {'NAME': 'django.contrib.auth.password_validation.MinimumLengthValidator'},
    {'NAME': 'django.contrib.auth.password_validation.CommonPasswordValidator'},
    {'NAME': 'django.contrib.auth.password_validation.NumericPasswordValidator'},
]

LANGUAGE_CODE = 'fr-fr'
TIME_ZONE = 'Indian/Antananarivo'
USE_I18N = True
USE_TZ = True

STATIC_URL = 'static/'

# ✅ CORS — autorise tout en développement
CORS_ALLOW_ALL_ORIGINS = True

# ✅ REST FRAMEWORK — désactive l'authentification CSRF pour l'API
REST_FRAMEWORK = {
    'DEFAULT_AUTHENTICATION_CLASSES': [],
    'DEFAULT_PERMISSION_CLASSES': [],
}

# ===================================================
# ✅ EMAIL CONFIG GMAIL
# ===================================================
EMAIL_BACKEND = 'django.core.mail.backends.smtp.EmailBackend'
EMAIL_HOST = 'smtp.gmail.com'
EMAIL_PORT = 587
EMAIL_USE_TLS = True
EMAIL_HOST_USER = 'andriandrainasteffy@gmail.com'
EMAIL_HOST_PASSWORD = 'rztl nfiq fryj nsrd'
DEFAULT_FROM_EMAIL = 'Trains Madagascar <andriandrainasteffy@gmail.com>'