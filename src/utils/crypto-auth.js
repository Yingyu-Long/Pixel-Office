const crypto = require('crypto');

function hashSecret(plain) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(plain), salt, 32).toString('hex');
  return `${salt}:${derived}`;
}

function verifySecret(plain, stored) {
  if (typeof plain !== 'string' || typeof stored !== 'string') return false;
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex || expectedHex.length !== 64 || !/^[0-9a-f]+$/i.test(expectedHex)) {
    return false;
  }
  try {
    const derivedBuf = crypto.scryptSync(plain, salt, 32);
    const expectedBuf = Buffer.from(expectedHex, 'hex');
    if (derivedBuf.length !== expectedBuf.length) return false;
    return crypto.timingSafeEqual(derivedBuf, expectedBuf);
  } catch {
    return false;
  }
}

function isValidHashFormat(val) {
  return typeof val === 'string' && /^[0-9a-f]{16,64}:[0-9a-f]{64}$/i.test(val);
}

function normalizeUsername(raw) {
  if (typeof raw !== 'string') return null;
  const u = raw.trim().toLowerCase();
  return /^[a-z0-9_-]{2,20}$/.test(u) ? u : null;
}

function validateAdminPin(raw) {
  return typeof raw === 'string' && /^\d{4,6}$/.test(raw.trim()) ? raw.trim() : null;
}

function sanitizeOfficeName(raw) {
  if (typeof raw !== 'string') return 'Office Pixel World';
  const cleaned = raw.replace(/[\r\n\t]+/g, ' ').trim().slice(0, 48);
  return cleaned || 'Office Pixel World';
}

function getLocalDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function extractBearerToken(req) {
  const auth = req.headers.authorization;
  if (typeof auth !== 'string') return null;
  const match = auth.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : null;
}

function extractAdminPin(req) {
  const headerPin = req.headers['x-admin-pin'];
  if (typeof headerPin === 'string' && headerPin.trim()) return headerPin.trim();
  if (req.body && !Buffer.isBuffer(req.body) && typeof req.body.adminPin === 'string' && req.body.adminPin.trim()) {
    return req.body.adminPin.trim();
  }
  return '';
}

function sanitizeColor(val, fallback) {
  if (typeof val === 'string' && /^#[0-9a-fA-F]{6}$/.test(val.trim())) {
    return val.trim();
  }
  return fallback;
}

function sanitizeName(val) {
  if (typeof val !== 'string') return 'Coworker';
  const cleaned = val.replace(/[\r\n\t]/g, ' ').trim().slice(0, 18);
  return cleaned || 'Coworker';
}

function sanitizeClientId(val) {
  if (typeof val !== 'string') return null;
  const cleaned = val.trim();
  if (/^[a-zA-Z0-9_-]{6,64}$/.test(cleaned)) return cleaned;
  return null;
}

module.exports = {
  hashSecret,
  verifySecret,
  isValidHashFormat,
  normalizeUsername,
  validateAdminPin,
  sanitizeOfficeName,
  getLocalDateKey,
  extractBearerToken,
  extractAdminPin,
  sanitizeColor,
  sanitizeName,
  sanitizeClientId,
};
