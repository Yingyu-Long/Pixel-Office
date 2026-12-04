const { SHOP_BY_ID } = require('../config/shop-catalog');
const { extractBearerToken, normalizeUsername } = require('../utils/crypto-auth');
const {
  isDbInitialized,
  verifySessionToken,
  getActiveLayout,
} = require('../db/store');
const {
  getCompanyStatus,
  depositToCompanyBank,
  purchaseCompanyFurniture,
  unlockCompanyTerrace,
  spendForTreatCoffee,
} = require('../db/economy');

function registerCompanySocialRoutes(app, world) {
  app.get('/api/company/status', (req, res) => {
    if (!isDbInitialized()) {
      return res.status(503).json({ error: 'Office database is not initialized yet.' });
    }
    return res.json(getCompanyStatus());
  });

  app.post('/api/company/deposit', (req, res) => {
    if (!isDbInitialized()) {
      return res.status(503).json({ error: 'Office database is not initialized yet.' });
    }
    const token = extractBearerToken(req);
    const user = verifySessionToken(token);
    if (!user) {
      return res.status(401).json({ error: 'Unauthorized.' });
    }

    const rawAmount = req.body && req.body.amount;
    const amount = Number.isInteger(rawAmount) ? rawAmount : parseInt(rawAmount, 10);
    const outcome = depositToCompanyBank(user.username, amount);
    if (!outcome.ok) {
      return res.status(outcome.status || 400).json({ error: outcome.error });
    }

    const displayName = user.avatar.name || user.username;
    world.broadcastCompanyUpdate();
    world.pushEvent('company', `${displayName} put ${amount} coins into the Company Piggy Bank!`, {
      actorUsername: user.username,
      amount,
      companyCoins: outcome.companyCoins,
    });

    return res.json({
      ...outcome,
      company: getCompanyStatus(),
    });
  });

  app.post('/api/company/buy-furniture', (req, res) => {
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
    if (!catalogItem || catalogItem.itemType !== 'furniture') {
      return res.status(404).json({ error: 'Unknown furniture item.' });
    }

    const outcome = purchaseCompanyFurniture(user.username, catalogItem);
    if (!outcome.ok) {
      return res.status(outcome.status || 400).json({ error: outcome.error });
    }

    const displayName = user.avatar.name || user.username;
    world.broadcastCompanyUpdate();
    world.pushEvent('company', `${displayName} unlocked ${catalogItem.name} for the whole office!`, {
      actorUsername: user.username,
      itemId: catalogItem.id,
      companyCoins: outcome.companyCoins,
    });

    return res.json({
      ...outcome,
      company: getCompanyStatus(),
    });
  });

  app.post('/api/company/unlock-terrace', (req, res) => {
    if (!isDbInitialized()) {
      return res.status(503).json({ error: 'Office database is not initialized yet.' });
    }
    const token = extractBearerToken(req);
    const user = verifySessionToken(token);
    if (!user) {
      return res.status(401).json({ error: 'Unauthorized.' });
    }

    const outcome = unlockCompanyTerrace(user.username);
    if (!outcome.ok) {
      return res.status(outcome.status || 400).json({ error: outcome.error });
    }

    world.broadcastTerraceUnlocked(user.avatar.name || user.username);
    return res.json({
      ...outcome,
      layout: getActiveLayout(),
      company: getCompanyStatus(),
    });
  });

  app.post('/api/social/treat-coffee', (req, res) => {
    if (!isDbInitialized()) {
      return res.status(503).json({ error: 'Office database is not initialized yet.' });
    }
    const token = extractBearerToken(req);
    const user = verifySessionToken(token);
    if (!user) {
      return res.status(401).json({ error: 'Unauthorized.' });
    }

    const rawTarget = req.body && (req.body.targetUsername || req.body.targetId);
    const targetUsername = normalizeUsername(rawTarget);
    if (!targetUsername) {
      return res.status(400).json({ error: 'Please select a coworker to treat.' });
    }
    if (targetUsername === user.username) {
      return res.status(400).json({ error: 'You cannot treat yourself to coffee.' });
    }

    const liveTarget = world.players.get(targetUsername);
    if (!liveTarget) {
      return res.status(404).json({ error: 'That coworker is not currently in the office.' });
    }

    const spend = spendForTreatCoffee(user.username, targetUsername);
    if (!spend.ok) {
      return res.status(spend.status || 400).json({ error: spend.error });
    }

    const fromName = user.avatar.name || user.username;
    const toName = liveTarget.name || targetUsername;
    world.npcs.dispatchCoffeeTreat({
      fromUsername: user.username,
      fromName,
      toUsername: targetUsername,
      toName,
      fallbackX: liveTarget.x,
      fallbackY: liveTarget.y,
    });

    return res.json({
      ...spend,
      fromName,
      toName,
      targetUsername,
    });
  });

  app.post('/api/social/meal-rally', (req, res) => {
    if (!isDbInitialized()) {
      return res.status(503).json({ error: 'Office database is not initialized yet.' });
    }
    const token = extractBearerToken(req);
    const user = verifySessionToken(token);
    if (!user) {
      return res.status(401).json({ error: 'Unauthorized.' });
    }

    const message = req.body && typeof req.body.message === 'string' ? req.body.message : '';
    const outcome = world.triggerMealRally(user, message);
    if (!outcome.ok) {
      return res.status(outcome.status || 400).json({ error: outcome.error });
    }
    return res.json(outcome);
  });

  app.post('/api/social/meal-rally/join', (req, res) => {
    if (!isDbInitialized()) {
      return res.status(503).json({ error: 'Office database is not initialized yet.' });
    }
    const token = extractBearerToken(req);
    const user = verifySessionToken(token);
    if (!user) {
      return res.status(401).json({ error: 'Unauthorized.' });
    }

    const rallyId = req.body && typeof req.body.rallyId === 'string' ? req.body.rallyId.trim() : null;
    const outcome = world.joinMealRally(user, rallyId);
    if (!outcome.ok) {
      return res.status(outcome.status || 400).json({ error: outcome.error });
    }
    return res.json(outcome);
  });
}

module.exports = { registerCompanySocialRoutes };
