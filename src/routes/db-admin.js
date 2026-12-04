const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { DatabaseSync } = require('node:sqlite');
const {
  DB_PATH,
  DATA_DIR,
  SQLITE_MAGIC,
  BASE_URL,
  JOIN_URL,
} = require('../config/constants');
const { createDefaultDesks, createDefaultDecor } = require('../config/layout-helpers');
const {
  hashSecret,
  verifySecret,
  validateAdminPin,
  sanitizeOfficeName,
  extractAdminPin,
  extractBearerToken,
  normalizeUsername,
} = require('../utils/crypto-auth');
const {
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
  readOfficeMeta,
  getCompanyCoins,
  isTerraceUnlocked,
  getWorldW,
  isUserUnlimited,
  setUserUnlimited,
  getUserByUsername,
  verifySessionToken,
  getAllUsersSummary,
  closeSqliteSafely,
  getRegisteredUserCount,
  validateAndNormalizeJsonBackup,
  writeNormalizedDataIntoSqlite,
  buildJsonBackupSnapshot,
  validateTempSqliteFile,
  openSqliteAt,
} = require('../db/store');
const {
  getEconomySnapshot,
  getCompanyStatus,
  adjustUserCoins,
  grantCompanyCoins,
} = require('../db/economy');

function registerDbAdminRoutes(app, world) {
  const {
    flushDirtyPositions,
    hydrateWorldFromDb,
    pushEvent,
    adminDeleteUser,
    notifyAccountUpdate,
    broadcastCompanyUpdate,
  } = world;

app.get('/api/config', (req, res) => {
  res.json({
    joinUrl: JOIN_URL,
    baseUrl: BASE_URL,
    onlineCount: world.players.size,
    initialized: isDbInitialized(),
    officeName: getOfficeMeta() ? getOfficeMeta().name : 'Office Pixel World',
    userCount: getRegisteredUserCount(),
    worldW: getWorldW(),
    terraceUnlocked: isTerraceUnlocked(),
    companyCoins: getCompanyCoins(),
    economy: getEconomySnapshot(),
    serverTime: Date.now()
  });
});

// ---- Admin & Portable Database Endpoints (SQLite .db + JSON) ----
app.get('/api/db/status', (req, res) => {
  if (!isDbInitialized()) {
    return res.json({
      initialized: false,
      officeName: null,
      userCount: 0,
      updatedAt: null,
      createdAt: null,
      storageEngine: 'sqlite'
    });
  }
  res.json({
    initialized: true,
    officeName: getOfficeMeta().name,
    userCount: getRegisteredUserCount(),
    updatedAt: getOfficeMeta().updatedAt,
    createdAt: getOfficeMeta().createdAt,
    storageEngine: 'sqlite'
  });
});

app.post('/api/db/init', (req, res) => {
  const { officeName, adminPin } = req.body || {};

  // If already initialized, require existing valid Admin PIN
  if (isDbInitialized()) {
    const existingPin = extractAdminPin(req);
    if (!verifySecret(existingPin, getOfficeMeta().adminPinHash)) {
      return res.status(401).json({ error: 'Office is already initialized. Valid Admin PIN required.' });
    }
  }

  const validPin = validateAdminPin(adminPin);
  if (!validPin) {
    return res.status(400).json({ error: 'Admin PIN must be 4 to 6 numeric digits.' });
  }

  const now = Date.now();
  const normalized = {
    schemaVersion: 2,
    office: {
      name: sanitizeOfficeName(officeName),
      adminPinHash: hashSecret(validPin),
      sessionSecret: crypto.randomBytes(32).toString('hex'),
      createdAt: now,
      updatedAt: now
    },
    layout: {
      desks: createDefaultDesks(),
      decor: createDefaultDecor(),
      notes: []
    },
    users: {},
    inventory: [],
    coinLedger: []
  };

  try {
    closeSqliteSafely();
    fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
    removeSqliteSidecars(DB_PATH);
    try {
      fs.unlinkSync(DB_PATH);
    } catch {}

    const conn = new DatabaseSync(DB_PATH);
    configureSqlitePragmas(conn);
    createSchema(conn);
    writeNormalizedDataIntoSqlite(conn, normalized);
    setSqlite(conn);
    setOfficeMeta(readOfficeMeta(conn));
    hydrateWorldFromDb(true);
  } catch (err) {
    console.error('[DB] SQLite init failed:', err);
    return res.status(500).json({ error: 'Failed to initialize SQLite database.' });
  }

  res.status(201).json({
    ok: true,
    initialized: true,
    officeName: getOfficeMeta().name,
    userCount: 0,
    updatedAt: getOfficeMeta().updatedAt
  });
});

app.post('/api/db/verify-pin', (req, res) => {
  if (!isDbInitialized()) {
    return res.status(404).json({ error: 'Office database is not initialized yet.' });
  }
  const pin = extractAdminPin(req);
  if (!verifySecret(pin, getOfficeMeta().adminPinHash)) {
    return res.status(401).json({ error: 'Incorrect Admin PIN.' });
  }
  res.json({
    ok: true,
    officeName: getOfficeMeta().name,
    userCount: getRegisteredUserCount(),
    updatedAt: getOfficeMeta().updatedAt
  });
});

app.get('/api/db/export', (req, res) => {
  if (!isDbInitialized()) {
    return res.status(404).json({ error: 'Office database is not initialized yet.' });
  }
  const pin = extractAdminPin(req);
  if (!verifySecret(pin, getOfficeMeta().adminPinHash)) {
    return res.status(401).json({ error: 'Invalid or missing Admin PIN.' });
  }

  // Ensure every moving coworker's latest position is persisted before export
  flushDirtyPositions();

  const format = String(req.query.format || 'sqlite').toLowerCase();
  const dateStr = new Date().toISOString().slice(0, 10);

  if (format === 'json') {
    const snapshot = buildJsonBackupSnapshot();
    const filename = `office-pixel-world-backup-${dateStr}.json`;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    return res.send(JSON.stringify(snapshot, null, 2));
  }

  if (format !== 'sqlite') {
    return res.status(400).json({ error: 'Unsupported export format. Use "sqlite" or "json".' });
  }

  // Compact, WAL-free snapshot via VACUUM INTO (never raw-copy a live WAL DB!)
  const tempExportPath = path.join(
    path.dirname(DB_PATH),
    `.office-export-${Date.now()}-${process.pid}-${crypto.randomBytes(4).toString('hex')}.db`
  );
  try {
    getSqlite().prepare('VACUUM INTO ?').run(tempExportPath);
    const bytes = fs.readFileSync(tempExportPath);
    const filename = `office-pixel-world-backup-${dateStr}.db`;
    res.setHeader('Content-Type', 'application/x-sqlite3');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Length', String(bytes.length));
    return res.send(bytes);
  } catch (err) {
    console.error('[DB] SQLite VACUUM INTO export failed:', err);
    return res.status(500).json({ error: 'Failed to export SQLite backup.' });
  } finally {
    try {
      fs.unlinkSync(tempExportPath);
    } catch {}
    removeSqliteSidecars(tempExportPath);
  }
});

app.post('/api/db/import', (req, res) => {
  // Require Admin PIN if DB already exists; allow without PIN during first-time onboarding
  if (isDbInitialized()) {
    const pin = extractAdminPin(req);
    if (!verifySecret(pin, getOfficeMeta().adminPinHash)) {
      return res.status(401).json({ error: 'Invalid or missing Admin PIN.' });
    }
  }

  // Detect binary SQLite .db payload (raw Buffer OR JSON { sqliteBase64 })
  let sqliteBuffer = null;
  if (Buffer.isBuffer(req.body)) {
    sqliteBuffer = req.body;
  } else if (req.body && typeof req.body === 'object' && typeof req.body.sqliteBase64 === 'string') {
    try {
      sqliteBuffer = Buffer.from(req.body.sqliteBase64, 'base64');
    } catch {
      return res.status(400).json({ error: 'Invalid base64 SQLite payload.' });
    }
  }

  if (sqliteBuffer) {
    if (sqliteBuffer.length < 100 || !sqliteBuffer.subarray(0, 16).equals(SQLITE_MAGIC)) {
      return res.status(400).json({ error: 'Uploaded file is not a valid SQLite 3 database.' });
    }

    fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
    const tmpPath = `${DB_PATH}.import.${Date.now()}.${process.pid}.tmp`;
    try {
      fs.writeFileSync(tmpPath, sqliteBuffer);
      const check = validateTempSqliteFile(tmpPath);
      if (!check.ok) {
        try {
          fs.unlinkSync(tmpPath);
        } catch {}
        return res.status(400).json({ error: check.error });
      }

      // Close live DB, clean old WAL/SHM, atomically swap in validated DB, reopen & hydrate
      closeSqliteSafely();
      removeSqliteSidecars(DB_PATH);
      fs.renameSync(tmpPath, DB_PATH);
      if (!openSqliteAt(DB_PATH)) {
        return res.status(500).json({ error: 'Imported database could not be reopened.' });
      }
      hydrateWorldFromDb(true);
    } catch (err) {
      try {
        fs.unlinkSync(tmpPath);
      } catch {}
      removeSqliteSidecars(tmpPath);
      console.error('[DB] SQLite import failed:', err);
      return res.status(500).json({ error: 'Failed to import SQLite database.' });
    }

    return res.json({
      ok: true,
      initialized: true,
      format: 'sqlite',
      officeName: getOfficeMeta().name,
      userCount: getRegisteredUserCount(),
      updatedAt: getOfficeMeta().updatedAt
    });
  }

  // Otherwise handle JSON backup (supports both schemaVersion 2 & legacy schemaVersion 1)
  const rawPayload =
    req.body && req.body.backup && typeof req.body.backup === 'object' ? req.body.backup : req.body;
  const result = validateAndNormalizeJsonBackup(rawPayload);
  if (!result.ok) {
    return res.status(400).json({ error: result.error });
  }

  try {
    if (!getSqlite()) {
      fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
      const conn = new DatabaseSync(DB_PATH);
      configureSqlitePragmas(conn);
      createSchema(conn);
      setSqlite(conn);
    }
    writeNormalizedDataIntoSqlite(getSqlite(), result.data);
    setOfficeMeta(readOfficeMeta(getSqlite()));
    hydrateWorldFromDb(true);
  } catch (err) {
    console.error('[DB] JSON import into SQLite failed:', err);
    return res.status(500).json({ error: 'Failed to import JSON backup into SQLite.' });
  }

    return res.json({
      ok: true,
      initialized: true,
      format: 'json',
      officeName: getOfficeMeta().name,
      userCount: getRegisteredUserCount(),
      updatedAt: getOfficeMeta().updatedAt
    });
});

// ---- Admin Account Management & Testing Grant Controls ----
app.get('/api/admin/users', (req, res) => {
  if (!isDbInitialized()) {
    return res.status(503).json({ error: 'Office database is not initialized yet.' });
  }
  const pin = extractAdminPin(req);
  if (!verifySecret(pin, getOfficeMeta().adminPinHash)) {
    return res.status(401).json({ error: 'Invalid or missing Admin PIN.' });
  }
  const users = getAllUsersSummary(world.players, world.playerSockets);
  return res.json({
    users,
    userCount: users.length,
    companyCoins: getCompanyCoins(),
    economy: getEconomySnapshot(),
  });
});

app.post('/api/admin/users/:username/unlimited', (req, res) => {
  if (!isDbInitialized()) {
    return res.status(503).json({ error: 'Office database is not initialized yet.' });
  }
  const pin = extractAdminPin(req);
  if (!verifySecret(pin, getOfficeMeta().adminPinHash)) {
    return res.status(401).json({ error: 'Invalid or missing Admin PIN.' });
  }
  const uname = normalizeUsername(req.params.username);
  if (!uname || !getUserByUsername(uname)) {
    return res.status(404).json({ error: 'User not found.' });
  }
  const enabled =
    req.body && typeof req.body.enabled === 'boolean'
      ? req.body.enabled
      : !isUserUnlimited(uname);
  const unlimitedMode = setUserUnlimited(uname, enabled);
  notifyAccountUpdate(uname);
  return res.json({
    ok: true,
    username: uname,
    unlimitedMode,
  });
});

app.post('/api/admin/users/:username/grant-coins', (req, res) => {
  if (!isDbInitialized()) {
    return res.status(503).json({ error: 'Office database is not initialized yet.' });
  }
  const pin = extractAdminPin(req);
  if (!verifySecret(pin, getOfficeMeta().adminPinHash)) {
    return res.status(401).json({ error: 'Invalid or missing Admin PIN.' });
  }
  const uname = normalizeUsername(req.params.username);
  if (!uname || !getUserByUsername(uname)) {
    return res.status(404).json({ error: 'User not found.' });
  }
  const rawAmt = req.body && req.body.amount;
  const amount = Number.isInteger(rawAmt) ? rawAmt : parseInt(rawAmt, 10);
  if (!Number.isInteger(amount) || amount === 0 || amount < -100000 || amount > 100000) {
    return res.status(400).json({ error: 'Amount must be a non-zero integer between -100,000 and 100,000.' });
  }
  const outcome = adjustUserCoins(uname, amount, 'admin_grant', {
    metadata: { grantedBy: 'admin', amount },
  });
  if (!outcome.ok) {
    return res.status(400).json({ error: outcome.error });
  }
  return res.json({
    ok: true,
    username: uname,
    coins: outcome.coins,
    delta: outcome.delta,
    economy: getEconomySnapshot(),
  });
});

app.post('/api/admin/company/grant-coins', (req, res) => {
  if (!isDbInitialized()) {
    return res.status(503).json({ error: 'Office database is not initialized yet.' });
  }
  const pin = extractAdminPin(req);
  if (!verifySecret(pin, getOfficeMeta().adminPinHash)) {
    return res.status(401).json({ error: 'Invalid or missing Admin PIN.' });
  }
  const rawAmt = req.body && req.body.amount;
  const amount = Number.isInteger(rawAmt) ? rawAmt : parseInt(rawAmt, 10);
  const outcome = grantCompanyCoins('admin', amount);
  if (!outcome.ok) {
    return res.status(outcome.status || 400).json({ error: outcome.error });
  }
  broadcastCompanyUpdate();
  return res.json({
    ...outcome,
    company: getCompanyStatus(),
  });
});

app.post('/api/admin/toggle-self-unlimited', (req, res) => {
  if (!isDbInitialized()) {
    return res.status(503).json({ error: 'Office database is not initialized yet.' });
  }
  const token = extractBearerToken(req);
  const user = verifySessionToken(token);
  if (!user) {
    return res.status(401).json({ error: 'Unauthorized. Please log in first.' });
  }

  const currentlyUnlimited = isUserUnlimited(user.username);
  const requested =
    req.body && typeof req.body.enabled === 'boolean'
      ? req.body.enabled
      : !currentlyUnlimited;

  // Turning ON always requires valid Admin PIN; turning OFF allows 1-click self-revoke
  // (or valid PIN if provided).
  const pin = extractAdminPin(req);
  const needsPin = requested === true || Boolean(pin);
  if (needsPin && !verifySecret(pin, getOfficeMeta().adminPinHash)) {
    return res.status(401).json({ error: 'Invalid or missing Admin PIN.' });
  }

  const unlimitedMode = setUserUnlimited(user.username, requested);
  notifyAccountUpdate(user.username);
  return res.json({
    ok: true,
    username: user.username,
    unlimitedMode,
    coins: user.coins,
  });
});

app.delete('/api/admin/users/:username', (req, res) => {
  if (!isDbInitialized()) {
    return res.status(503).json({ error: 'Office database is not initialized yet.' });
  }
  const pin = extractAdminPin(req);
  if (!verifySecret(pin, getOfficeMeta().adminPinHash)) {
    return res.status(401).json({ error: 'Invalid or missing Admin PIN.' });
  }
  const outcome = adminDeleteUser(req.params.username);
  if (!outcome.ok) {
    return res.status(outcome.status || 400).json({ error: outcome.error });
  }
  return res.json(outcome);
});
}

module.exports = { registerDbAdminRoutes };
