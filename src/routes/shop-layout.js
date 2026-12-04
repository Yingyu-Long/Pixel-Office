const {
  DAILY_CHECKIN_REWARD,
  TERRACE_UNLOCK_COST,
  TREAT_COFFEE_BASE_COST,
  MEAL_RALLY_BASE_COST,
} = require('../config/constants');
const { SHOP_CATALOG, SHOP_BY_ID } = require('../config/shop-catalog');
const { extractBearerToken, extractAdminPin, getLocalDateKey } = require('../utils/crypto-auth');
const {
  getSqlite,
  isDbInitialized,
  runInTransaction,
  touchOfficeUpdatedAt,
  getCompanyCoins,
  isTerraceUnlocked,
  getCompanyOwnedFurniture,
  isUserUnlimited,
  getUserInventory,
  getOwnedItemIdSet,
  isAvatarChoiceAllowed,
  hasCheckedInToday,
  getUserByUsername,
  verifySessionToken,
} = require('../db/store');
const {
  getEconomySnapshot,
  getInflatedPrice,
  adjustUserCoins,
  purchaseInventoryItem,
  getRecentCoinLedger,
  syncInventoryEquippedFlags,
} = require('../db/economy');

function registerShopLayoutRoutes(app, world) {
  const { applyLayoutAction, notifyAccountUpdate, notifyEconomyChange } = world;

app.get('/api/coins/ledger', (req, res) => {
  if (!isDbInitialized()) {
    return res.status(503).json({ error: 'Office database is not initialized yet.' });
  }
  const token = extractBearerToken(req);
  const user = verifySessionToken(token);
  if (!user) {
    return res.status(401).json({ error: 'Unauthorized.' });
  }

  const rawLimit = parseInt(req.query.limit, 10);
  const limit = Number.isInteger(rawLimit) ? Math.max(1, Math.min(100, rawLimit)) : 30;
  const transactions = getRecentCoinLedger(user.username, limit);

  res.json({
    coins: user.coins,
    transactions
  });
});

app.post('/api/coins/checkin', (req, res) => {
  if (!isDbInitialized()) {
    return res.status(503).json({ error: 'Office database is not initialized yet.' });
  }
  const token = extractBearerToken(req);
  const user = verifySessionToken(token);
  if (!user) {
    return res.status(401).json({ error: 'Unauthorized.' });
  }

  const todayKey = getLocalDateKey();
  const now = Date.now();
  const result = runInTransaction(getSqlite(), () => {
    const userRow = getSqlite().prepare('SELECT coins FROM users WHERE username = ?').get(user.username);
    if (!userRow) return { ok: false, status: 404, error: 'User not found.' };

    const existing = getSqlite()
      .prepare("SELECT id FROM coin_ledger WHERE username = ? AND reason = 'daily_checkin' AND ref_id = ? LIMIT 1")
      .get(user.username, todayKey);
    if (existing) {
      return {
        ok: true,
        claimed: false,
        alreadyClaimed: true,
        coins: Number(userRow.coins),
        reward: DAILY_CHECKIN_REWARD,
        date: todayKey
      };
    }

    const nextBalance = Number(userRow.coins) + DAILY_CHECKIN_REWARD;
    getSqlite().prepare('UPDATE users SET coins = ?, last_seen_at = ? WHERE username = ?').run(nextBalance, now, user.username);
    getSqlite()
      .prepare(`
        INSERT INTO coin_ledger (username, delta, balance_after, reason, ref_id, metadata_json, created_at)
        VALUES (?, ?, ?, 'daily_checkin', ?, '{}', ?)
      `)
      .run(user.username, DAILY_CHECKIN_REWARD, nextBalance, todayKey, now);
    touchOfficeUpdatedAt(getSqlite(), now);
    return {
      ok: true,
      claimed: true,
      alreadyClaimed: false,
      coins: nextBalance,
      reward: DAILY_CHECKIN_REWARD,
      date: todayKey
    };
  });

  if (!result.ok) {
    return res.status(result.status || 400).json({ error: result.error });
  }
  if (result.claimed) {
    notifyAccountUpdate(user.username);
    notifyEconomyChange();
  }
  res.json({
    ...result,
    economy: getEconomySnapshot(),
  });
});

app.get('/api/shop/catalog', (req, res) => {
  if (!isDbInitialized()) {
    return res.status(503).json({ error: 'Office database is not initialized yet.' });
  }
  const token = extractBearerToken(req);
  const user = verifySessionToken(token);
  if (!user) {
    return res.status(401).json({ error: 'Unauthorized.' });
  }

  const economy = getEconomySnapshot();
  const companyCoins = getCompanyCoins();
  const companyOwnedFurniture = getCompanyOwnedFurniture();
  const companyOwnedSet = new Set(companyOwnedFurniture);
  const ownedSet = new Set((user.inventory || []).map((i) => i.itemId));
  const items = SHOP_CATALOG.map((item) => {
    const equipped =
      (item.itemType === 'outfit' && user.avatar.outfitStyle === item.value) ||
      (item.itemType === 'accessory' && user.avatar.accessory === item.value) ||
      (item.itemType === 'trail' && user.avatar.trail === item.value);
    const effectivePrice = getInflatedPrice(item.price, economy.multiplier);
    return {
      ...item,
      basePrice: item.price,
      effectivePrice,
      owned: ownedSet.has(item.id),
      companyOwned: item.itemType === 'furniture' ? companyOwnedSet.has(item.id) : false,
      equipped
    };
  });

  res.json({
    coins: user.coins,
    unlimitedMode: isUserUnlimited(user.username),
    companyCoins,
    terraceUnlocked: isTerraceUnlocked(),
    terraceUnlockCost: TERRACE_UNLOCK_COST,
    companyOwnedFurniture,
    economy,
    socialCosts: {
      treatCoffeeBase: TREAT_COFFEE_BASE_COST,
      treatCoffeeEffective: getInflatedPrice(TREAT_COFFEE_BASE_COST, economy.multiplier),
      mealRallyBase: MEAL_RALLY_BASE_COST,
      mealRallyEffective: getInflatedPrice(MEAL_RALLY_BASE_COST, economy.multiplier),
    },
    checkedInToday: hasCheckedInToday(user.username),
    dailyReward: DAILY_CHECKIN_REWARD,
    avatar: user.avatar,
    items,
    ledger: getRecentCoinLedger(user.username, 30)
  });
});

app.post('/api/shop/buy', (req, res) => {
  if (!isDbInitialized()) {
    return res.status(503).json({ error: 'Office database is not initialized yet.' });
  }
  const token = extractBearerToken(req);
  const user = verifySessionToken(token);
  if (!user) {
    return res.status(401).json({ error: 'Unauthorized.' });
  }

  const itemId = req.body && typeof req.body.itemId === 'string' ? req.body.itemId.trim() : '';
  const catalogItem = SHOP_BY_ID.get(itemId);
  if (!catalogItem) {
    return res.status(404).json({ error: 'Unknown shop item.' });
  }

  const purchase = purchaseInventoryItem(user.username, {
    itemId: catalogItem.id,
    itemType: catalogItem.itemType,
    basePrice: catalogItem.price,
    price: catalogItem.price,
    useInflation: true,
    metadata: { value: catalogItem.value, name: catalogItem.name }
  });

  if (!purchase.ok) {
    const status = purchase.error === 'Item already owned' ? 409 : 400;
    return res.status(status).json({ error: purchase.error });
  }

  res.json({
    ok: true,
    coins: purchase.coins,
    unlimitedMode: Boolean(purchase.unlimitedMode),
    pricePaid: purchase.pricePaid,
    basePrice: purchase.basePrice,
    multiplier: purchase.multiplier,
    economy: purchase.economy,
    item: { ...catalogItem, basePrice: catalogItem.price, effectivePrice: purchase.pricePaid, owned: true, equipped: false },
    inventory: getUserInventory(user.username)
  });
});

app.post('/api/shop/equip', (req, res) => {
  if (!isDbInitialized()) {
    return res.status(503).json({ error: 'Office database is not initialized yet.' });
  }
  const token = extractBearerToken(req);
  const user = verifySessionToken(token);
  if (!user) {
    return res.status(401).json({ error: 'Unauthorized.' });
  }

  const rawType = req.body && typeof req.body.itemType === 'string' ? req.body.itemType.trim() : '';
  const itemType = rawType === 'outfitStyle' ? 'outfit' : rawType;
  const value = req.body && typeof req.body.value === 'string' ? req.body.value.trim() : '';
  if (!['outfit', 'accessory', 'trail'].includes(itemType) || !value) {
    return res.status(400).json({ error: 'itemType (outfit|accessory|trail) and value are required.' });
  }

  const ownedSet = getOwnedItemIdSet(user.username);
  if (!isAvatarChoiceAllowed(itemType, value, ownedSet)) {
    return res.status(403).json({ error: 'You do not own this item yet.' });
  }

  const updatedAvatar = { ...user.avatar };
  if (itemType === 'outfit') updatedAvatar.outfitStyle = value;
  else if (itemType === 'accessory') updatedAvatar.accessory = value;
  else if (itemType === 'trail') updatedAvatar.trail = value;

  const now = Date.now();
  runInTransaction(getSqlite(), () => {
    getSqlite()
      .prepare('UPDATE users SET avatar_json = ?, last_seen_at = ? WHERE username = ?')
      .run(JSON.stringify(updatedAvatar), now, user.username);
    syncInventoryEquippedFlags(getSqlite(), user.username, updatedAvatar);
    touchOfficeUpdatedAt(getSqlite(), now);
  });

  const live = world.players.get(user.username);
  if (live) {
    live.outfitStyle = updatedAvatar.outfitStyle;
    live.accessory = updatedAvatar.accessory;
    live.trail = updatedAvatar.trail;
  }

  notifyAccountUpdate(user.username);
  res.json({
    ok: true,
    avatar: updatedAvatar,
    coins: user.coins,
    inventory: getUserInventory(user.username)
  });
});

app.post('/api/layout/action', (req, res) => {
  if (!isDbInitialized()) {
    return res.status(503).json({ error: 'Office database is not initialized yet.' });
  }
  const token = extractBearerToken(req);
  const user = verifySessionToken(token);
  if (!user) {
    return res.status(401).json({ error: 'Unauthorized.' });
  }

  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const adminPin = extractAdminPin(req);
  const outcome = applyLayoutAction(user.avatar.name || user.username, body, adminPin, user.username);
  if (!outcome.ok) {
    return res.status(outcome.status || 400).json({ error: outcome.error });
  }
  res.json(outcome);
});
}

module.exports = { registerShopLayoutRoutes };
