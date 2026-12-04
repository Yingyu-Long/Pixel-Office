const { STARTER_COINS } = require('../config/constants');
const {
  hashSecret,
  verifySecret,
  normalizeUsername,
  extractBearerToken,
} = require('../utils/crypto-auth');
const {
  getSqlite,
  getOfficeMeta,
  isDbInitialized,
  runInTransaction,
  touchOfficeUpdatedAt,
  getOwnedItemIdSet,
  getUserByUsername,
  createSessionToken,
  verifySessionToken,
  getActiveLayout,
  sanitizeAvatar,
  publicUserProfile,
} = require('../db/store');
const { syncInventoryEquippedFlags } = require('../db/economy');

function registerAuthRoutes(app, world) {
  const { notifyAccountUpdate, notifyEconomyChange } = world;
app.post('/api/auth/register', (req, res) => {
  if (!isDbInitialized()) {
    return res.status(503).json({
      error: 'Office database is not initialized yet. Ask the TV host to set up the office first.'
    });
  }

  const { username: rawUser, password, avatar: rawAvatar } = req.body || {};
  const username = normalizeUsername(rawUser);
  if (!username) {
    return res.status(400).json({
      error: 'Username must be 2–20 characters using only letters, numbers, "-" or "_".'
    });
  }
  if (typeof password !== 'string' || password.length < 4 || password.length > 128) {
    return res.status(400).json({ error: 'Password must be at least 4 characters long.' });
  }

  const avatar = sanitizeAvatar(rawAvatar, username);
  const passwordHash = hashSecret(password);
  const now = Date.now();

  try {
    // Strictly server-authoritative starter coins (100) + coin_ledger starter_bonus entry
    const outcome = runInTransaction(getSqlite(), () => {
      const exists = getSqlite().prepare('SELECT 1 FROM users WHERE username = ?').get(username);
      if (exists) {
        return { ok: false, status: 409, error: `Username "${username}" is already registered.` };
      }
      getSqlite()
        .prepare(`
          INSERT INTO users (
            username, password_hash, avatar_json,
            x, y, dir, state, desk_id,
            coins, in_office, created_at, last_seen_at
          ) VALUES (?, ?, ?, NULL, NULL, NULL, NULL, -1, ?, 0, ?, ?)
        `)
        .run(username, passwordHash, JSON.stringify(avatar), STARTER_COINS, now, now);

      getSqlite()
        .prepare(`
          INSERT INTO coin_ledger (username, delta, balance_after, reason, ref_id, metadata_json, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?)
        `)
        .run(username, STARTER_COINS, STARTER_COINS, 'starter_bonus', null, '{}', now);

      touchOfficeUpdatedAt(getSqlite(), now);
      return { ok: true };
    });

    if (!outcome.ok) {
      return res.status(outcome.status || 400).json({ error: outcome.error });
    }
  } catch (err) {
    console.error('[DB] Register failed:', err);
    return res.status(500).json({ error: 'Failed to create account.' });
  }

  const user = getUserByUsername(username);
  const token = createSessionToken(username);
  notifyEconomyChange();
  res.status(201).json({
    token,
    user: publicUserProfile(user),
    officeName: getOfficeMeta().name
  });
});

app.post('/api/auth/login', (req, res) => {
  if (!isDbInitialized()) {
    return res.status(503).json({
      error: 'Office database is not initialized yet. Ask the TV host to set up the office first.'
    });
  }

  const { username: rawUser, password } = req.body || {};
  const username = normalizeUsername(rawUser);
  if (!username || typeof password !== 'string') {
    return res.status(400).json({ error: 'Please enter a valid username and password.' });
  }

  const user = getUserByUsername(username);
  if (!user || !verifySecret(password, user.passwordHash)) {
    return res.status(401).json({ error: 'Invalid username or password.' });
  }

  const now = Date.now();
  getSqlite().prepare('UPDATE users SET last_seen_at = ? WHERE username = ?').run(now, username);
  user.lastSeenAt = now;

  const token = createSessionToken(username);
  res.json({
    token,
    user: publicUserProfile(user),
    officeName: getOfficeMeta().name
  });
});

app.get('/api/auth/me', (req, res) => {
  if (!isDbInitialized()) {
    return res.status(503).json({ error: 'Office database is not initialized yet.' });
  }
  const token = extractBearerToken(req);
  const user = verifySessionToken(token);
  if (!user) {
    return res.status(401).json({ error: 'Session expired or invalid. Please log in.' });
  }

  res.json({
    user: publicUserProfile(user),
    officeName: getOfficeMeta().name,
    layout: getActiveLayout()
  });
});

app.patch('/api/auth/avatar', (req, res) => {
  if (!isDbInitialized()) {
    return res.status(503).json({ error: 'Office database is not initialized yet.' });
  }
  const token = extractBearerToken(req);
  const user = verifySessionToken(token);
  if (!user) {
    return res.status(401).json({ error: 'Unauthorized.' });
  }

  const ownedSet = getOwnedItemIdSet(user.username);
  const newAvatar = sanitizeAvatar(req.body && req.body.avatar ? req.body.avatar : req.body, user.username, ownedSet);
  const now = Date.now();

  runInTransaction(getSqlite(), () => {
    getSqlite()
      .prepare('UPDATE users SET avatar_json = ?, last_seen_at = ? WHERE username = ?')
      .run(JSON.stringify(newAvatar), now, user.username);
    syncInventoryEquippedFlags(getSqlite(), user.username, newAvatar);
    touchOfficeUpdatedAt(getSqlite(), now);
  });

  const live = world.players.get(user.username);
  if (live) {
    live.name = newAvatar.name;
    live.hairStyle = newAvatar.hairStyle;
    live.hairColor = newAvatar.hairColor;
    live.shirtColor = newAvatar.shirtColor;
    live.skinColor = newAvatar.skinColor;
    live.outfitStyle = newAvatar.outfitStyle;
    live.accessory = newAvatar.accessory;
    live.trail = newAvatar.trail;
  }

  notifyAccountUpdate(user.username);
  res.json({ user: publicUserProfile(getUserByUsername(user.username)) });
});
}

module.exports = { registerAuthRoutes };
