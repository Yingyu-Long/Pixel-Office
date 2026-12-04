const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { DatabaseSync } = require('node:sqlite');
const {
  BASE_WORLD_W,
  TERRACE_WORLD_W,
  WORLD_W,
  WORLD_H,
  STARTER_COINS,
  SQLITE_MAGIC,
  REQUIRED_TABLES,
  VALID_HAIR_STYLES,
  FREE_OUTFIT_STYLES,
  FREE_ACCESSORIES,
  FREE_TRAILS,
  VALID_DIRS,
  VALID_STATES,
  MAX_DESKS,
  MAX_DECOR,
  MAX_NOTES,
  DESK_MUG_PALETTE,
} = require('../config/constants');
const { SHOP_BY_ID, SHOP_BY_TYPE_VALUE } = require('../config/shop-catalog');
const {
  sanitizeDeskLabel,
  buildDeskGeometry,
  createDefaultDesks,
  createDefaultDecor,
  sanitizeDecorItem,
  sanitizeNoteItem,
  findDeskById,
} = require('../config/layout-helpers');
const {
  hashSecret,
  isValidHashFormat,
  normalizeUsername,
  sanitizeOfficeName,
  sanitizeColor,
  sanitizeName,
  getLocalDateKey,
} = require('../utils/crypto-auth');

let sqlite = null;
let officeMeta = null; // cached { name, adminPinHash, sessionSecret, createdAt, updatedAt }
let desksProvider = () => createDefaultDesks();
let beforeCloseHook = null;

function setDesksProvider(fn) {
  desksProvider = fn;
}

function setBeforeCloseHook(fn) {
  beforeCloseHook = fn;
}

function getSqlite() {
  return sqlite;
}

function setSqlite(conn) {
  sqlite = conn;
}

function getOfficeMeta() {
  return officeMeta;
}

function setOfficeMeta(meta) {
  officeMeta = meta;
}

function isDbInitialized() {
  return Boolean(sqlite && officeMeta);
}

function removeSqliteSidecars(filePath) {
  for (const suffix of ['-wal', '-shm', '-journal']) {
    try {
      fs.unlinkSync(`${filePath}${suffix}`);
    } catch {}
  }
}

function configureSqlitePragmas(conn) {
  conn.exec('PRAGMA journal_mode = WAL;');
  conn.exec('PRAGMA foreign_keys = ON;');
  conn.exec('PRAGMA busy_timeout = 5000;');
}

function createSchema(conn) {
  conn.exec(`
    CREATE TABLE IF NOT EXISTS office_meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS office_layout (
      key TEXT PRIMARY KEY,
      data_json TEXT NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS users (
      username TEXT PRIMARY KEY,
      password_hash TEXT NOT NULL,
      avatar_json TEXT NOT NULL,
      x REAL,
      y REAL,
      dir TEXT,
      state TEXT,
      desk_id INTEGER DEFAULT -1,
      coins INTEGER NOT NULL DEFAULT 200,
      in_office INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL,
      last_seen_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS user_inventory (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL REFERENCES users(username) ON DELETE CASCADE,
      item_id TEXT NOT NULL,
      item_type TEXT NOT NULL,
      equipped INTEGER NOT NULL DEFAULT 0,
      metadata_json TEXT NOT NULL DEFAULT '{}',
      acquired_at INTEGER NOT NULL,
      UNIQUE(username, item_id)
    );

    CREATE TABLE IF NOT EXISTS coin_ledger (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL REFERENCES users(username) ON DELETE CASCADE,
      delta INTEGER NOT NULL,
      balance_after INTEGER NOT NULL,
      reason TEXT NOT NULL,
      ref_id TEXT,
      metadata_json TEXT NOT NULL DEFAULT '{}',
      created_at INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_coin_ledger_user_time
      ON coin_ledger(username, created_at DESC);

    CREATE TABLE IF NOT EXISTS company_ledger (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      actor_username TEXT NOT NULL,
      delta INTEGER NOT NULL,
      balance_after INTEGER NOT NULL,
      reason TEXT NOT NULL,
      metadata_json TEXT NOT NULL DEFAULT '{}',
      created_at INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_company_ledger_time
      ON company_ledger(created_at DESC, id DESC);
  `);
}

function runInTransaction(conn, fn) {
  conn.exec('BEGIN IMMEDIATE');
  try {
    const res = fn();
    if (res && res.ok === false) {
      conn.exec('ROLLBACK');
      return res;
    }
    conn.exec('COMMIT');
    return res;
  } catch (err) {
    try {
      conn.exec('ROLLBACK');
    } catch {}
    throw err;
  }
}

function setMetaValue(conn, key, value) {
  conn
    .prepare('INSERT INTO office_meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value')
    .run(key, String(value));
}

function touchOfficeUpdatedAt(conn = sqlite, ts = Date.now()) {
  if (!conn) return;
  setMetaValue(conn, 'updatedAt', ts);
  if (conn === sqlite && officeMeta) {
    officeMeta.updatedAt = ts;
  }
}

function readOfficeMeta(conn) {
  const rows = conn.prepare('SELECT key, value FROM office_meta').all();
  const map = {};
  for (const r of rows) map[r.key] = r.value;
  if (!isValidHashFormat(map.adminPinHash)) return null;
  const now = Date.now();
  let sessionSecret = map.sessionSecret;
  if (typeof sessionSecret !== 'string' || sessionSecret.length < 32) {
    sessionSecret = crypto.randomBytes(32).toString('hex');
    setMetaValue(conn, 'sessionSecret', sessionSecret);
  }
  let unlimitedUsers = [];
  if (typeof map.unlimitedUsers === 'string') {
    try {
      const parsed = JSON.parse(map.unlimitedUsers);
      if (Array.isArray(parsed)) {
        unlimitedUsers = [...new Set(parsed.map((u) => normalizeUsername(u)).filter(Boolean))];
      }
    } catch {}
  }
  return {
    schemaVersion: parseInt(map.schemaVersion, 10) || 2,
    name: sanitizeOfficeName(map.officeName),
    adminPinHash: map.adminPinHash,
    sessionSecret,
    companyCoins: Math.max(0, parseInt(map.companyCoins, 10) || 0),
    terraceUnlocked: map.terraceUnlocked === '1' || map.terraceUnlocked === 'true',
    unlimitedUsers,
    createdAt: parseInt(map.createdAt, 10) || now,
    updatedAt: parseInt(map.updatedAt, 10) || now
  };
}

function getCompanyCoins(conn = sqlite) {
  if (!conn) return 0;
  const row = conn.prepare("SELECT value FROM office_meta WHERE key = 'companyCoins'").get();
  if (!row) return officeMeta ? Math.max(0, Number(officeMeta.companyCoins) || 0) : 0;
  return Math.max(0, parseInt(row.value, 10) || 0);
}

function isTerraceUnlocked(conn = sqlite) {
  if (conn && conn !== sqlite) {
    const row = conn.prepare("SELECT value FROM office_meta WHERE key = 'terraceUnlocked'").get();
    return Boolean(row && (row.value === '1' || row.value === 'true'));
  }
  return Boolean(officeMeta && officeMeta.terraceUnlocked);
}

function getWorldW() {
  return isTerraceUnlocked() ? TERRACE_WORLD_W : BASE_WORLD_W;
}

function getCompanyOwnedFurniture(conn = sqlite) {
  if (!conn) return [];
  const row = conn.prepare("SELECT data_json FROM office_layout WHERE key = 'company_inventory'").get();
  if (!row) return [];
  try {
    const arr = JSON.parse(row.data_json);
    if (!Array.isArray(arr)) return [];
    const unique = [];
    const seen = new Set();
    for (const id of arr) {
      if (typeof id === 'string' && SHOP_BY_ID.has(id) && SHOP_BY_ID.get(id).itemType === 'furniture' && !seen.has(id)) {
        seen.add(id);
        unique.push(id);
      }
    }
    return unique;
  } catch {
    return [];
  }
}

function setCompanyOwnedFurniture(conn, list, now = Date.now()) {
  const clean = Array.isArray(list) ? [...new Set(list.filter((id) => typeof id === 'string'))] : [];
  conn
    .prepare('INSERT INTO office_layout (key, data_json, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET data_json = excluded.data_json, updated_at = excluded.updated_at')
    .run('company_inventory', JSON.stringify(clean), now);
}

function getUnlimitedUsers(conn = sqlite) {
  if (!conn) return [];
  const row = conn.prepare("SELECT value FROM office_meta WHERE key = 'unlimitedUsers'").get();
  if (!row) return officeMeta && Array.isArray(officeMeta.unlimitedUsers) ? [...officeMeta.unlimitedUsers] : [];
  try {
    const arr = JSON.parse(row.value);
    if (!Array.isArray(arr)) return [];
    return [...new Set(arr.map((u) => normalizeUsername(u)).filter(Boolean))];
  } catch {
    return [];
  }
}

function isUserUnlimited(username, conn = sqlite) {
  const uname = normalizeUsername(username);
  if (!uname || !conn) return false;
  return getUnlimitedUsers(conn).includes(uname);
}

function setUserUnlimited(username, enabled, conn = sqlite) {
  const uname = normalizeUsername(username);
  if (!uname || !conn) return false;
  const nextFlag = Boolean(enabled);
  const current = getUnlimitedUsers(conn);
  const set = new Set(current);
  if (nextFlag) set.add(uname);
  else set.delete(uname);
  const nextList = [...set];
  setMetaValue(conn, 'unlimitedUsers', JSON.stringify(nextList));
  if (conn === sqlite && officeMeta) {
    officeMeta.unlimitedUsers = nextList;
  }
  touchOfficeUpdatedAt(conn, Date.now());
  return nextFlag;
}

function getAllUsersSummary(livePlayers = null, playerSockets = null) {
  if (!isDbInitialized()) return [];
  const unlimitedSet = new Set(getUnlimitedUsers(sqlite));
  const rows = sqlite
    .prepare('SELECT username, avatar_json, coins, in_office, created_at, last_seen_at FROM users ORDER BY created_at ASC')
    .all();
  return rows.map((r) => {
    let name = r.username;
    try {
      const av = JSON.parse(r.avatar_json || '{}');
      if (av && typeof av.name === 'string' && av.name.trim()) name = av.name.trim();
    } catch {}
    const live = livePlayers ? livePlayers.get(r.username) : null;
    const isOnline = Boolean(playerSockets && playerSockets.has(r.username));
    return {
      username: r.username,
      name,
      coins: Number(r.coins) || 0,
      inOffice: Boolean(r.in_office || live),
      online: isOnline,
      isOnline,
      unlimitedMode: unlimitedSet.has(r.username),
      createdAt: Number(r.created_at) || 0,
      lastSeenAt: Number(r.last_seen_at) || 0,
    };
  });
}

function closeSqliteSafely() {
  if (typeof beforeCloseHook === 'function') {
    try { beforeCloseHook(); } catch {}
  }
  if (sqlite) {
    try {
      sqlite.exec('PRAGMA wal_checkpoint(TRUNCATE);');
    } catch {}
    try {
      sqlite.close();
    } catch {}
    sqlite = null;
  }
  officeMeta = null;
}

function getRegisteredUserCount() {
  if (!isDbInitialized()) return 0;
  const row = sqlite.prepare('SELECT COUNT(*) AS cnt FROM users').get();
  return row ? Number(row.cnt) : 0;
}

function getUserInventory(username) {
  if (!isDbInitialized()) return [];
  const rows = sqlite
    .prepare(
      'SELECT item_id, item_type, equipped, metadata_json, acquired_at FROM user_inventory WHERE username = ? ORDER BY acquired_at ASC, id ASC'
    )
    .all(username);
  return rows.map((r) => {
    let metadata = {};
    try {
      metadata = JSON.parse(r.metadata_json || '{}');
    } catch {}
    return {
      itemId: r.item_id,
      itemType: r.item_type,
      equipped: Boolean(r.equipped),
      metadata,
      acquiredAt: Number(r.acquired_at)
    };
  });
}

function getOwnedItemIdSet(username) {
  if (!isDbInitialized() || !username) return new Set();
  const rows = sqlite.prepare('SELECT item_id FROM user_inventory WHERE username = ?').all(username);
  return new Set(rows.map((r) => r.item_id));
}

function isAvatarChoiceAllowed(itemType, value, ownedItemIds = null) {
  if (typeof value !== 'string') return false;
  if (itemType === 'outfit') {
    if (FREE_OUTFIT_STYLES.has(value)) return true;
  } else if (itemType === 'accessory') {
    if (FREE_ACCESSORIES.has(value)) return true;
  } else if (itemType === 'trail') {
    if (FREE_TRAILS.has(value)) return true;
  } else {
    return false;
  }
  const shopItem = SHOP_BY_TYPE_VALUE.get(`${itemType}:${value}`);
  return Boolean(shopItem && ownedItemIds && ownedItemIds.has(shopItem.id));
}

function hasCheckedInToday(username, dateKey = getLocalDateKey()) {
  if (!isDbInitialized() || !username) return false;
  const row = sqlite
    .prepare("SELECT id FROM coin_ledger WHERE username = ? AND reason = 'daily_checkin' AND ref_id = ? LIMIT 1")
    .get(username, dateKey);
  return Boolean(row);
}

function rowToUserRecord(row) {
  if (!row) return null;
  let parsedAvatar = {};
  try {
    parsedAvatar = JSON.parse(row.avatar_json || '{}');
  } catch {}
  const inventory = getUserInventory(row.username);
  const ownedSet = new Set(inventory.map((i) => i.itemId));
  const position =
    row.x !== null && row.y !== null && Number.isFinite(row.x) && Number.isFinite(row.y)
      ? {
          x: Number(row.x),
          y: Number(row.y),
          dir: VALID_DIRS.has(row.dir) ? row.dir : 'down',
          state: VALID_STATES.has(row.state) ? (row.state === 'walk' ? 'idle' : row.state) : 'idle',
          deskId: Number.isInteger(row.desk_id) ? row.desk_id : -1
        }
      : null;

  return {
    username: row.username,
    passwordHash: row.password_hash,
    avatar: sanitizeAvatar(parsedAvatar, row.username, ownedSet),
    position,
    coins: Number(row.coins),
    inventory,
    inOffice: Boolean(row.in_office),
    createdAt: Number(row.created_at),
    lastSeenAt: Number(row.last_seen_at)
  };
}

function getUserByUsername(username) {
  if (!isDbInitialized() || !username) return null;
  const row = sqlite.prepare('SELECT * FROM users WHERE username = ?').get(username);
  return rowToUserRecord(row);
}

function createSessionToken(username) {
  if (!isDbInitialized() || !officeMeta.sessionSecret) return null;
  const payloadStr = JSON.stringify({ u: username, iat: Date.now() });
  const payloadB64 = Buffer.from(payloadStr, 'utf8').toString('base64url');
  const sigB64 = crypto
    .createHmac('sha256', officeMeta.sessionSecret)
    .update(payloadB64)
    .digest('base64url');
  return `${payloadB64}.${sigB64}`;
}

function verifySessionToken(token) {
  if (!isDbInitialized() || !officeMeta.sessionSecret || typeof token !== 'string') return null;
  const dot = token.indexOf('.');
  if (dot <= 0 || dot !== token.lastIndexOf('.')) return null;
  const payloadB64 = token.slice(0, dot);
  const sigB64 = token.slice(dot + 1);
  if (!payloadB64 || !sigB64) return null;

  try {
    const expectedSig = crypto
      .createHmac('sha256', officeMeta.sessionSecret)
      .update(payloadB64)
      .digest();
    const providedSig = Buffer.from(sigB64, 'base64url');
    if (expectedSig.length !== providedSig.length) return null;
    if (!crypto.timingSafeEqual(expectedSig, providedSig)) return null;

    const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    if (!payload || typeof payload.u !== 'string') return null;
    return getUserByUsername(payload.u);
  } catch {
    return null;
  }
}

function getActiveLayout() {
  if (!isDbInitialized()) {
    return { desks: desksProvider(), decor: createDefaultDecor(), notes: [] };
  }
  const rows = sqlite.prepare('SELECT key, data_json FROM office_layout').all();
  const map = {};
  for (const r of rows) {
    try {
      map[r.key] = JSON.parse(r.data_json);
    } catch {}
  }
  return {
    desks: Array.isArray(map.desks) ? map.desks : desksProvider(),
    decor: Array.isArray(map.decor) ? map.decor : createDefaultDecor(),
    notes: Array.isArray(map.notes) ? map.notes : []
  };
}

function sanitizeAvatar(raw, fallbackName = 'Coworker', ownedItemIds = null) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const fallback =
    typeof fallbackName === 'string' && fallbackName.trim()
      ? fallbackName.trim().charAt(0).toUpperCase() + fallbackName.trim().slice(1, 18)
      : 'Coworker';
  const name =
    typeof src.name === 'string' && src.name.replace(/[\r\n\t]/g, ' ').trim()
      ? src.name.replace(/[\r\n\t]/g, ' ').trim().slice(0, 18)
      : fallback;
  const outfitStyle = isAvatarChoiceAllowed('outfit', src.outfitStyle, ownedItemIds)
    ? src.outfitStyle
    : 'tee';
  const accessory = isAvatarChoiceAllowed('accessory', src.accessory, ownedItemIds)
    ? src.accessory
    : 'none';
  const trail = isAvatarChoiceAllowed('trail', src.trail, ownedItemIds)
    ? src.trail
    : 'none';
  return {
    name,
    hairStyle: VALID_HAIR_STYLES.has(src.hairStyle) ? src.hairStyle : 'short',
    hairColor: sanitizeColor(src.hairColor, '#2b1d14'),
    shirtColor: sanitizeColor(src.shirtColor, '#3b7dd8'),
    skinColor: sanitizeColor(src.skinColor, '#f4c7a1'),
    outfitStyle,
    accessory,
    trail
  };
}

function sanitizePosition(raw, desksList = desksProvider(), worldW = getWorldW()) {
  if (!raw || typeof raw !== 'object') return null;
  if (!Number.isFinite(raw.x) || !Number.isFinite(raw.y)) return null;
  const x = Math.max(40, Math.min(worldW - 40, Math.round(raw.x * 10) / 10));
  const y = Math.max(100, Math.min(WORLD_H - 40, Math.round(raw.y * 10) / 10));
  const dir = VALID_DIRS.has(raw.dir) ? raw.dir : 'down';
  let state = VALID_STATES.has(raw.state) ? raw.state : 'idle';
  if (state === 'walk') state = 'idle';
  let deskId = Number.isInteger(raw.deskId) && findDeskById(raw.deskId, desksList) ? raw.deskId : -1;
  if (state !== 'working') deskId = -1;
  if (state === 'working' && deskId < 0) state = 'idle';
  return { x, y, dir, state, deskId };
}

function publicUserProfile(user) {
  return {
    username: user.username,
    avatar: { ...user.avatar },
    position: user.position ? { ...user.position } : null,
    coins: user.coins,
    unlimitedMode: isUserUnlimited(user.username),
    inventory: Array.isArray(user.inventory) ? [...user.inventory] : [],
    inOffice: !!user.inOffice,
    createdAt: user.createdAt,
    lastSeenAt: user.lastSeenAt
  };
}

// Validate & normalize JSON backups (supports both schemaVersion 2 and legacy schemaVersion 1)
function validateAndNormalizeJsonBackup(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, error: 'Backup file must be a JSON object.' };
  }
  if (raw.schemaVersion !== 1 && raw.schemaVersion !== 2) {
    return { ok: false, error: `Unsupported schemaVersion: ${String(raw.schemaVersion)} (expected 1 or 2).` };
  }
  if (!raw.office || typeof raw.office !== 'object') {
    return { ok: false, error: 'Missing "office" metadata section.' };
  }
  if (!isValidHashFormat(raw.office.adminPinHash)) {
    return { ok: false, error: 'Invalid or missing "office.adminPinHash".' };
  }
  if (!raw.layout || typeof raw.layout !== 'object') {
    return { ok: false, error: 'Missing "layout" section.' };
  }
  if (!raw.users || typeof raw.users !== 'object' || Array.isArray(raw.users)) {
    return { ok: false, error: 'Missing or invalid "users" object.' };
  }

  const now = Date.now();
  const backupTerraceUnlocked = Boolean(raw.office.terraceUnlocked === true || raw.office.terraceUnlocked === 1 || raw.office.terraceUnlocked === '1');
  const backupWorldW = backupTerraceUnlocked ? TERRACE_WORLD_W : BASE_WORLD_W;
  const backupCompanyCoins = Number.isInteger(raw.office.companyCoins) && raw.office.companyCoins >= 0
    ? raw.office.companyCoins
    : Math.max(0, parseInt(raw.office.companyCoins, 10) || 0);

  let normalizedDesks = createDefaultDesks();
  if (Array.isArray(raw.layout.desks)) {
    const parsedDesks = [];
    for (let i = 0; i < Math.min(raw.layout.desks.length, MAX_DESKS); i++) {
      const d = raw.layout.desks[i];
      if (
        !d ||
        typeof d !== 'object' ||
        !Number.isFinite(d.x) ||
        !Number.isFinite(d.y) ||
        !Number.isFinite(d.w) ||
        !Number.isFinite(d.h) ||
        !Number.isFinite(d.chairX) ||
        !Number.isFinite(d.chairY)
      ) {
        return { ok: false, error: `Invalid desk entry at layout.desks[${i}].` };
      }
      const deskId = Number.isInteger(d.id) && d.id >= 0 ? d.id : i;
      parsedDesks.push({
        id: deskId,
        x: d.x,
        y: d.y,
        w: d.w,
        h: d.h,
        centerX: Number.isFinite(d.centerX) ? d.centerX : d.x + d.w / 2,
        centerY: Number.isFinite(d.centerY) ? d.centerY : d.y + d.h / 2,
        chairX: d.chairX,
        chairY: d.chairY,
        sitDir: VALID_DIRS.has(d.sitDir) ? d.sitDir : 'down',
        label: sanitizeDeskLabel(d.label),
        mugColor: sanitizeColor(d.mugColor, DESK_MUG_PALETTE[(deskId + 1) % DESK_MUG_PALETTE.length]),
        hasPlant: d.hasPlant !== undefined ? Boolean(d.hasPlant) : (deskId + 1) % 3 === 0
      });
    }
    normalizedDesks = parsedDesks;
  }

  const normalizedDecor = [];
  if (Array.isArray(raw.layout.decor)) {
    for (let i = 0; i < Math.min(raw.layout.decor.length, MAX_DECOR); i++) {
      const clean = sanitizeDecorItem(raw.layout.decor[i], `decor_${i}`, backupWorldW);
      if (clean) normalizedDecor.push(clean);
    }
  } else {
    normalizedDecor.push(...createDefaultDecor());
  }

  const normalizedNotes = [];
  if (Array.isArray(raw.layout.notes)) {
    for (let i = 0; i < Math.min(raw.layout.notes.length, MAX_NOTES); i++) {
      const clean = sanitizeNoteItem(raw.layout.notes[i], `note_${i}`, backupWorldW);
      if (clean) normalizedNotes.push(clean);
    }
  }

  const rawCompFurn = Array.isArray(raw.companyOwnedFurniture)
    ? raw.companyOwnedFurniture
    : Array.isArray(raw.layout.companyOwnedFurniture)
      ? raw.layout.companyOwnedFurniture
      : [];
  const normalizedCompanyFurniture = [];
  const seenCompFurn = new Set();
  for (const id of rawCompFurn) {
    if (typeof id === 'string' && SHOP_BY_ID.has(id) && SHOP_BY_ID.get(id).itemType === 'furniture' && !seenCompFurn.has(id)) {
      seenCompFurn.add(id);
      normalizedCompanyFurniture.push(id);
    }
  }

  const normalizedUsers = {};
  const normalizedInventory = [];
  for (const [key, u] of Object.entries(raw.users)) {
    if (!u || typeof u !== 'object') {
      return { ok: false, error: `Invalid user record for "${key}".` };
    }
    const uname = normalizeUsername(u.username || key);
    if (!uname) {
      return { ok: false, error: `Invalid username "${key}" in backup.` };
    }
    if (!isValidHashFormat(u.passwordHash)) {
      return { ok: false, error: `Invalid passwordHash for user "${uname}".` };
    }
    const coins = Number.isInteger(u.coins) && u.coins >= 0 ? u.coins : STARTER_COINS;
    const createdAt = Number.isFinite(u.createdAt) ? u.createdAt : now;
    const lastSeenAt = Number.isFinite(u.lastSeenAt) ? u.lastSeenAt : now;

    // Parse user inventory first so sanitizeAvatar preserves owned shop outfits/accessories/trails
    const ownedItemIds = new Set();
    if (Array.isArray(u.inventory)) {
      for (const item of u.inventory.slice(0, 200)) {
        let itemId = null;
        let itemType = 'misc';
        let equipped = 0;
        let metadata = {};
        let acquiredAt = createdAt;
        if (typeof item === 'string' && item.trim()) {
          itemId = item.trim().slice(0, 64);
        } else if (item && typeof item === 'object' && typeof (item.itemId || item.item_id) === 'string') {
          itemId = String(item.itemId || item.item_id).trim().slice(0, 64);
          itemType = String(item.itemType || item.item_type || 'misc').trim().slice(0, 40) || 'misc';
          equipped = item.equipped ? 1 : 0;
          metadata = item.metadata && typeof item.metadata === 'object' ? item.metadata : {};
          acquiredAt = Number.isFinite(item.acquiredAt || item.acquired_at)
            ? Number(item.acquiredAt || item.acquired_at)
            : createdAt;
        }
        if (itemId && !ownedItemIds.has(itemId)) {
          ownedItemIds.add(itemId);
          normalizedInventory.push({
            username: uname,
            itemId,
            itemType,
            equipped,
            metadata,
            acquiredAt
          });
        }
      }
    }

    normalizedUsers[uname] = {
      username: uname,
      passwordHash: u.passwordHash,
      avatar: sanitizeAvatar(u.avatar, uname, ownedItemIds),
      position: sanitizePosition(u.position, normalizedDesks, backupWorldW),
      coins,
      inOffice: u.inOffice === undefined ? !!u.position : !!u.inOffice,
      createdAt,
      lastSeenAt
    };
  }

  // Normalize coin ledger (or synthesize starter_bonus entries for v1 backups without a ledger)
  const normalizedLedger = [];
  if (Array.isArray(raw.coinLedger)) {
    for (const entry of raw.coinLedger) {
      if (!entry || typeof entry !== 'object') continue;
      const uname = normalizeUsername(entry.username);
      if (!uname || !normalizedUsers[uname]) continue;
      if (!Number.isInteger(entry.delta) || !Number.isInteger(entry.balanceAfter ?? entry.balance_after)) continue;
      normalizedLedger.push({
        username: uname,
        delta: entry.delta,
        balanceAfter: entry.balanceAfter ?? entry.balance_after,
        reason: String(entry.reason || 'adjustment').slice(0, 64),
        refId: entry.refId != null ? String(entry.refId).slice(0, 80) : entry.ref_id != null ? String(entry.ref_id).slice(0, 80) : null,
        metadata: entry.metadata && typeof entry.metadata === 'object' ? entry.metadata : {},
        createdAt: Number.isFinite(entry.createdAt || entry.created_at)
          ? Number(entry.createdAt || entry.created_at)
          : now
      });
    }
  } else {
    for (const u of Object.values(normalizedUsers)) {
      normalizedLedger.push({
        username: u.username,
        delta: u.coins,
        balanceAfter: u.coins,
        reason: 'starter_bonus',
        refId: 'migrated_v1',
        metadata: { migratedFromSchema: raw.schemaVersion },
        createdAt: u.createdAt
      });
    }
  }

  const normalizedCompanyLedger = [];
  if (Array.isArray(raw.companyLedger)) {
    for (const entry of raw.companyLedger) {
      if (!entry || typeof entry !== 'object') continue;
      if (!Number.isInteger(entry.delta) || !Number.isInteger(entry.balanceAfter ?? entry.balance_after)) continue;
      normalizedCompanyLedger.push({
        actorUsername: String(entry.actorUsername || entry.actor_username || 'system').slice(0, 32),
        delta: entry.delta,
        balanceAfter: entry.balanceAfter ?? entry.balance_after,
        reason: String(entry.reason || 'adjustment').slice(0, 64),
        metadata: entry.metadata && typeof entry.metadata === 'object' ? entry.metadata : {},
        createdAt: Number.isFinite(entry.createdAt || entry.created_at)
          ? Number(entry.createdAt || entry.created_at)
          : now
      });
    }
  }

  return {
    ok: true,
    data: {
      schemaVersion: 2,
      office: {
        name: sanitizeOfficeName(raw.office.name),
        adminPinHash: raw.office.adminPinHash,
        sessionSecret:
          typeof raw.office.sessionSecret === 'string' && raw.office.sessionSecret.length >= 32
            ? raw.office.sessionSecret
            : crypto.randomBytes(32).toString('hex'),
        companyCoins: backupCompanyCoins,
        terraceUnlocked: backupTerraceUnlocked,
        unlimitedUsers: Array.isArray(raw.office.unlimitedUsers)
          ? [...new Set(raw.office.unlimitedUsers.map((u) => normalizeUsername(u)).filter((u) => u && normalizedUsers[u]))]
          : [],
        createdAt: Number.isFinite(raw.office.createdAt) ? raw.office.createdAt : now,
        updatedAt: Number.isFinite(raw.office.updatedAt) ? raw.office.updatedAt : now
      },
      layout: {
        desks: normalizedDesks,
        decor: normalizedDecor,
        notes: normalizedNotes
      },
      companyOwnedFurniture: normalizedCompanyFurniture,
      users: normalizedUsers,
      inventory: normalizedInventory,
      coinLedger: normalizedLedger,
      companyLedger: normalizedCompanyLedger
    }
  };
}

function writeNormalizedDataIntoSqlite(conn, normalized) {
  const now = Date.now();
  runInTransaction(conn, () => {
    conn.exec('DELETE FROM company_ledger;');
    conn.exec('DELETE FROM coin_ledger;');
    conn.exec('DELETE FROM user_inventory;');
    conn.exec('DELETE FROM users;');
    conn.exec('DELETE FROM office_layout;');
    conn.exec('DELETE FROM office_meta;');

    setMetaValue(conn, 'schemaVersion', '2');
    setMetaValue(conn, 'officeName', normalized.office.name);
    setMetaValue(conn, 'adminPinHash', normalized.office.adminPinHash);
    setMetaValue(conn, 'sessionSecret', normalized.office.sessionSecret);
    setMetaValue(conn, 'companyCoins', String(Math.max(0, Number(normalized.office.companyCoins) || 0)));
    setMetaValue(conn, 'terraceUnlocked', normalized.office.terraceUnlocked ? '1' : '0');
    setMetaValue(
      conn,
      'unlimitedUsers',
      JSON.stringify(Array.isArray(normalized.office.unlimitedUsers) ? normalized.office.unlimitedUsers : [])
    );
    setMetaValue(conn, 'createdAt', normalized.office.createdAt);
    setMetaValue(conn, 'updatedAt', normalized.office.updatedAt || now);
    setMetaValue(conn, 'decorSeeded', '1');

    const insLayout = conn.prepare(
      'INSERT INTO office_layout (key, data_json, updated_at) VALUES (?, ?, ?)'
    );
    insLayout.run('desks', JSON.stringify(normalized.layout.desks), now);
    insLayout.run('decor', JSON.stringify(normalized.layout.decor), now);
    insLayout.run('notes', JSON.stringify(normalized.layout.notes), now);
    insLayout.run('company_inventory', JSON.stringify(normalized.companyOwnedFurniture || []), now);

    const insUser = conn.prepare(`
      INSERT INTO users (
        username, password_hash, avatar_json,
        x, y, dir, state, desk_id,
        coins, in_office, created_at, last_seen_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const u of Object.values(normalized.users)) {
      const p = u.position;
      insUser.run(
        u.username,
        u.passwordHash,
        JSON.stringify(u.avatar),
        p ? p.x : null,
        p ? p.y : null,
        p ? p.dir : null,
        p ? p.state : null,
        p ? p.deskId : -1,
        u.coins,
        u.inOffice ? 1 : 0,
        u.createdAt,
        u.lastSeenAt
      );
    }

    const insInv = conn.prepare(`
      INSERT INTO user_inventory (username, item_id, item_type, equipped, metadata_json, acquired_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    for (const item of normalized.inventory) {
      insInv.run(
        item.username,
        item.itemId,
        item.itemType,
        item.equipped ? 1 : 0,
        JSON.stringify(item.metadata || {}),
        item.acquiredAt
      );
    }

    const insLedger = conn.prepare(`
      INSERT INTO coin_ledger (username, delta, balance_after, reason, ref_id, metadata_json, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    for (const entry of normalized.coinLedger) {
      insLedger.run(
        entry.username,
        entry.delta,
        entry.balanceAfter,
        entry.reason,
        entry.refId,
        JSON.stringify(entry.metadata || {}),
        entry.createdAt
      );
    }

    const insCompLedger = conn.prepare(`
      INSERT INTO company_ledger (actor_username, delta, balance_after, reason, metadata_json, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    for (const entry of normalized.companyLedger || []) {
      insCompLedger.run(
        entry.actorUsername,
        entry.delta,
        entry.balanceAfter,
        entry.reason,
        JSON.stringify(entry.metadata || {}),
        entry.createdAt
      );
    }
  });
}

function buildJsonBackupSnapshot() {
  const layout = getActiveLayout();
  const userRows = sqlite.prepare('SELECT * FROM users ORDER BY created_at ASC').all();
  const usersObj = {};
  for (const row of userRows) {
    const u = rowToUserRecord(row);
    usersObj[u.username] = {
      username: u.username,
      passwordHash: u.passwordHash,
      avatar: u.avatar,
      position: u.position,
      coins: u.coins,
      inventory: u.inventory,
      inOffice: u.inOffice,
      createdAt: u.createdAt,
      lastSeenAt: u.lastSeenAt
    };
  }
  const ledgerRows = sqlite
    .prepare(
      'SELECT id, username, delta, balance_after, reason, ref_id, metadata_json, created_at FROM coin_ledger ORDER BY id ASC'
    )
    .all();
  const compLedgerRows = sqlite
    .prepare(
      'SELECT id, actor_username, delta, balance_after, reason, metadata_json, created_at FROM company_ledger ORDER BY id ASC'
    )
    .all();

  return {
    schemaVersion: 2,
    office: {
      name: officeMeta.name,
      adminPinHash: officeMeta.adminPinHash,
      sessionSecret: officeMeta.sessionSecret,
      companyCoins: getCompanyCoins(),
      terraceUnlocked: isTerraceUnlocked(),
      unlimitedUsers: getUnlimitedUsers(),
      createdAt: officeMeta.createdAt,
      updatedAt: officeMeta.updatedAt
    },
    layout,
    companyOwnedFurniture: getCompanyOwnedFurniture(),
    users: usersObj,
    coinLedger: ledgerRows.map((r) => {
      let metadata = {};
      try {
        metadata = JSON.parse(r.metadata_json || '{}');
      } catch {}
      return {
        id: Number(r.id),
        username: r.username,
        delta: Number(r.delta),
        balanceAfter: Number(r.balance_after),
        reason: r.reason,
        refId: r.ref_id,
        metadata,
        createdAt: Number(r.created_at)
      };
    }),
    companyLedger: compLedgerRows.map((r) => {
      let metadata = {};
      try {
        metadata = JSON.parse(r.metadata_json || '{}');
      } catch {}
      return {
        id: Number(r.id),
        actorUsername: r.actor_username,
        delta: Number(r.delta),
        balanceAfter: Number(r.balance_after),
        reason: r.reason,
        metadata,
        createdAt: Number(r.created_at)
      };
    })
  };
}

function validateTempSqliteFile(tmpPath) {
  let tempDb = null;
  try {
    tempDb = new DatabaseSync(tmpPath);
    const qc = tempDb.prepare('PRAGMA quick_check').get();
    if (!qc || qc.quick_check !== 'ok') {
      return { ok: false, error: 'SQLite integrity check failed.' };
    }

    const tables = new Set(
      tempDb
        .prepare("SELECT name FROM sqlite_master WHERE type = 'table'")
        .all()
        .map((r) => r.name)
    );
    for (const reqTable of REQUIRED_TABLES) {
      if (!tables.has(reqTable)) {
        return { ok: false, error: `Uploaded SQLite file is missing required table "${reqTable}".` };
      }
    }

    const meta = readOfficeMeta(tempDb);
    if (!meta) {
      return { ok: false, error: 'Uploaded SQLite file has invalid or missing office_meta/adminPinHash.' };
    }

    // Verify users table & office_layout readability
    tempDb.prepare('SELECT username, password_hash, avatar_json, coins FROM users LIMIT 1').all();
    const desksRow = tempDb.prepare("SELECT data_json FROM office_layout WHERE key = 'desks'").get();
    if (!desksRow) {
      tempDb
        .prepare('INSERT INTO office_layout (key, data_json, updated_at) VALUES (?, ?, ?)')
        .run('desks', JSON.stringify(createDefaultDesks()), Date.now());
    } else {
      const parsed = JSON.parse(desksRow.data_json);
      if (!Array.isArray(parsed)) {
        return { ok: false, error: 'Uploaded SQLite file has corrupted office_layout desks.' };
      }
    }

    // Collapse WAL into single file cleanly before closing & swapping
    tempDb.exec('PRAGMA journal_mode = DELETE;');
    tempDb.close();
    tempDb = null;
    removeSqliteSidecars(tmpPath);
    return { ok: true };
  } catch (err) {
    if (tempDb) {
      try {
        tempDb.close();
      } catch {}
    }
    removeSqliteSidecars(tmpPath);
    return { ok: false, error: `Invalid SQLite database file: ${err.message}` };
  }
}

function openSqliteAt(filePath) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const conn = new DatabaseSync(filePath);
  configureSqlitePragmas(conn);
  createSchema(conn);
  const meta = readOfficeMeta(conn);
  if (!meta) {
    conn.close();
    return false;
  }
  // One-time seed of default movable plants & area rugs for legacy DBs created before Build Mode
  const seededRow = conn.prepare("SELECT value FROM office_meta WHERE key = 'decorSeeded'").get();
  if (!seededRow) {
    const decorRow = conn.prepare("SELECT data_json FROM office_layout WHERE key = 'decor'").get();
    let existingDecor = [];
    try {
      existingDecor = decorRow ? JSON.parse(decorRow.data_json) : [];
    } catch {}
    if (!Array.isArray(existingDecor) || existingDecor.length === 0) {
      const now = Date.now();
      conn
        .prepare('INSERT INTO office_layout (key, data_json, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET data_json = excluded.data_json, updated_at = excluded.updated_at')
        .run('decor', JSON.stringify(createDefaultDecor()), now);
    }
    setMetaValue(conn, 'decorSeeded', '1');
  }
  sqlite = conn;
  officeMeta = meta;
  return true;
}

module.exports = {
  setDesksProvider,
  setBeforeCloseHook,
  getSqlite,
  setSqlite,
  getOfficeMeta,
  setOfficeMeta,
  isDbInitialized,
  removeSqliteSidecars,
  configureSqlitePragmas,
  createSchema,
  runInTransaction,
  setMetaValue,
  touchOfficeUpdatedAt,
  readOfficeMeta,
  getCompanyCoins,
  isTerraceUnlocked,
  getWorldW,
  getCompanyOwnedFurniture,
  setCompanyOwnedFurniture,
  getUnlimitedUsers,
  isUserUnlimited,
  setUserUnlimited,
  getAllUsersSummary,
  closeSqliteSafely,
  getRegisteredUserCount,
  getUserInventory,
  getOwnedItemIdSet,
  isAvatarChoiceAllowed,
  hasCheckedInToday,
  rowToUserRecord,
  getUserByUsername,
  createSessionToken,
  verifySessionToken,
  getActiveLayout,
  sanitizeAvatar,
  sanitizePosition,
  publicUserProfile,
  validateAndNormalizeJsonBackup,
  writeNormalizedDataIntoSqlite,
  buildJsonBackupSnapshot,
  validateTempSqliteFile,
  openSqliteAt,
};
