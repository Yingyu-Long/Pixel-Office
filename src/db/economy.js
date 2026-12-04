const {
  INFLATION_TIERS,
  PIGGY_BANK_MIN_DEPOSIT,
  TERRACE_UNLOCK_COST,
  TERRACE_WORLD_W,
  TREAT_COFFEE_BASE_COST,
  TREAT_COFFEE_RECIPIENT_BONUS,
  MEAL_RALLY_BASE_COST,
} = require('../config/constants');
const {
  isDbInitialized,
  getSqlite,
  getOfficeMeta,
  setMetaValue,
  runInTransaction,
  touchOfficeUpdatedAt,
  getCompanyCoins,
  isTerraceUnlocked,
  getCompanyOwnedFurniture,
  setCompanyOwnedFurniture,
  isUserUnlimited,
} = require('./store');
const { normalizeUsername } = require('../utils/crypto-auth');
const { SHOP_BY_TYPE_VALUE } = require('../config/shop-catalog');

let onAccountUpdate = () => {};
let onEconomyChange = () => {};

function setAccountUpdateNotifier(fn) {
  onAccountUpdate = fn;
}

function setEconomyChangeNotifier(fn) {
  onEconomyChange = fn;
}

function notifyAccountUpdate(username) {
  onAccountUpdate(username);
}

function notifyEconomyChange() {
  onEconomyChange();
}

// ---- Dynamic Inflation & Economy Circulation Helpers ----
function computeEconomyFromTotal(totalCoins, userCoins = null, companyCoins = null) {
  const cleanTotal = Math.max(0, Math.round(Number(totalCoins) || 0));
  let matched = INFLATION_TIERS[INFLATION_TIERS.length - 1];
  for (const tier of INFLATION_TIERS) {
    if (cleanTotal <= tier.max) {
      matched = tier;
      break;
    }
  }
  return {
    totalCoins: cleanTotal,
    userCoins: userCoins != null ? userCoins : cleanTotal,
    companyCoins: companyCoins != null ? companyCoins : 0,
    multiplier: matched.multiplier,
    inflationPct: matched.inflationPct,
    tierName: matched.tierName,
    nextThreshold: matched.nextThreshold,
  };
}

function getInflatedPrice(basePrice, multiplier = 1.0) {
  const base = Math.max(0, Math.round(Number(basePrice) || 0));
  const mult = Number.isFinite(multiplier) && multiplier > 0 ? multiplier : 1.0;
  if (mult <= 1.0) return base;
  return Math.max(base, Math.round((base * mult) / 5) * 5);
}

function getEconomySnapshot(conn = null) {
  const db = conn || (isDbInitialized() ? getSqlite() : null);
  if (!db) return computeEconomyFromTotal(0, 0, 0);
  const row = db.prepare('SELECT COALESCE(SUM(coins), 0) AS total FROM users').get();
  const userCoins = row ? Math.max(0, Number(row.total) || 0) : 0;
  const companyCoins = getCompanyCoins(db);
  return computeEconomyFromTotal(userCoins + companyCoins, userCoins, companyCoins);
}

// ---- Transactional Coin & Inventory Primitives (Server-Authoritative) ----
function adjustUserCoins(
  username,
  delta,
  reason = 'adjustment',
  { refId = null, metadata = {}, allowNegative = false } = {}
) {
  if (!isDbInitialized()) return { ok: false, error: 'Database not initialized' };
  const uname = normalizeUsername(username);
  if (!uname) return { ok: false, error: 'Invalid username' };
  if (!Number.isInteger(delta)) return { ok: false, error: 'Coin delta must be an integer' };
  const cleanReason = typeof reason === 'string' && reason.trim() ? reason.trim().slice(0, 64) : 'adjustment';
  const now = Date.now();

  const result = runInTransaction(getSqlite(), () => {
    const row = getSqlite().prepare('SELECT coins FROM users WHERE username = ?').get(uname);
    if (!row) return { ok: false, error: 'User not found' };
    const nextBalance = Number(row.coins) + delta;
    if (delta < 0 && !allowNegative && nextBalance < 0) {
      return { ok: false, error: 'Insufficient coins' };
    }

    getSqlite().prepare('UPDATE users SET coins = ?, last_seen_at = ? WHERE username = ?').run(nextBalance, now, uname);
    const info = getSqlite()
      .prepare(`
        INSERT INTO coin_ledger (username, delta, balance_after, reason, ref_id, metadata_json, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        uname,
        delta,
        nextBalance,
        cleanReason,
        refId != null ? String(refId).slice(0, 80) : null,
        JSON.stringify(metadata || {}),
        now
      );
    touchOfficeUpdatedAt(getSqlite(), now);
    return {
      ok: true,
      coins: nextBalance,
      delta,
      ledgerId: Number(info.lastInsertRowid)
    };
  });

  if (result.ok) {
    notifyAccountUpdate(uname);
    notifyEconomyChange();
  }
  return result;
}

function transferCoins(fromUsername, toUsername, amount, reason = 'tip') {
  if (!isDbInitialized()) return { ok: false, error: 'Database not initialized' };
  const from = normalizeUsername(fromUsername);
  const to = normalizeUsername(toUsername);
  if (!from || !to) return { ok: false, error: 'Invalid username' };
  if (from === to) return { ok: false, error: 'Cannot transfer coins to yourself' };
  if (!Number.isInteger(amount) || amount <= 0) {
    return { ok: false, error: 'Transfer amount must be a positive integer' };
  }

  const baseReason = typeof reason === 'string' && reason.trim() ? reason.trim().slice(0, 48) : 'tip';
  const sentReason = baseReason === 'tip' ? 'tip_sent' : `${baseReason}_sent`;
  const recvReason = baseReason === 'tip' ? 'tip_received' : `${baseReason}_received`;
  const now = Date.now();

  const result = runInTransaction(getSqlite(), () => {
    const sender = getSqlite().prepare('SELECT coins FROM users WHERE username = ?').get(from);
    const receiver = getSqlite().prepare('SELECT coins FROM users WHERE username = ?').get(to);
    if (!sender) return { ok: false, error: 'Sender not found' };
    if (!receiver) return { ok: false, error: 'Recipient not found' };

    const senderBefore = Number(sender.coins);
    if (senderBefore < amount) {
      return { ok: false, error: 'Insufficient coins' };
    }

    const senderAfter = senderBefore - amount;
    const receiverAfter = Number(receiver.coins) + amount;

    getSqlite().prepare('UPDATE users SET coins = ?, last_seen_at = ? WHERE username = ?').run(senderAfter, now, from);
    getSqlite().prepare('UPDATE users SET coins = ?, last_seen_at = ? WHERE username = ?').run(receiverAfter, now, to);

    const insLedger = getSqlite().prepare(`
      INSERT INTO coin_ledger (username, delta, balance_after, reason, ref_id, metadata_json, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    insLedger.run(from, -amount, senderAfter, sentReason, to, JSON.stringify({ to }), now);
    insLedger.run(to, amount, receiverAfter, recvReason, from, JSON.stringify({ from }), now);

    touchOfficeUpdatedAt(getSqlite(), now);
    return {
      ok: true,
      fromCoins: senderAfter,
      toCoins: receiverAfter,
      amount
    };
  });

  if (result.ok) {
    notifyAccountUpdate(from);
    notifyAccountUpdate(to);
    notifyEconomyChange();
  }
  return result;
}

function purchaseInventoryItem(username, { itemId, itemType, price, basePrice, useInflation = false, metadata = {} } = {}) {
  if (!isDbInitialized()) return { ok: false, error: 'Database not initialized' };
  const uname = normalizeUsername(username);
  if (!uname) return { ok: false, error: 'Invalid username' };
  const cleanItemId = typeof itemId === 'string' && itemId.trim() ? itemId.trim().slice(0, 64) : null;
  const cleanItemType = typeof itemType === 'string' && itemType.trim() ? itemType.trim().slice(0, 40) : null;
  if (!cleanItemId || !cleanItemType) {
    return { ok: false, error: 'itemId and itemType are required' };
  }
  const rawBase = Number.isInteger(basePrice) ? basePrice : price;
  if (!Number.isInteger(rawBase) || rawBase < 0) {
    return { ok: false, error: 'Item price must be a non-negative integer' };
  }

  const now = Date.now();
  const result = runInTransaction(getSqlite(), () => {
    const db = getSqlite();
    const userRow = db.prepare('SELECT coins FROM users WHERE username = ?').get(uname);
    if (!userRow) return { ok: false, error: 'User not found' };

    const owned = db
      .prepare('SELECT id FROM user_inventory WHERE username = ? AND item_id = ?')
      .get(uname, cleanItemId);
    if (owned) return { ok: false, error: 'Item already owned' };

    const econBefore = getEconomySnapshot(db);
    const effectivePrice = useInflation ? getInflatedPrice(rawBase, econBefore.multiplier) : rawBase;
    const unlimited = isUserUnlimited(uname, db);

    const currentCoins = Number(userRow.coins);
    if (!unlimited && currentCoins < effectivePrice) {
      return { ok: false, error: `Insufficient coins (need ${effectivePrice})` };
    }

    const charged = unlimited ? 0 : effectivePrice;
    const nextBalance = currentCoins - charged;
    const ledgerReason = unlimited ? 'admin_free_purchase' : 'shop_purchase';
    db.prepare('UPDATE users SET coins = ?, last_seen_at = ? WHERE username = ?').run(nextBalance, now, uname);
    db.prepare(`
        INSERT INTO user_inventory (username, item_id, item_type, equipped, metadata_json, acquired_at)
        VALUES (?, ?, ?, 0, ?, ?)
      `).run(uname, cleanItemId, cleanItemType, JSON.stringify(metadata || {}), now);

    db.prepare(`
        INSERT INTO coin_ledger (username, delta, balance_after, reason, ref_id, metadata_json, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(
      uname,
      -charged,
      nextBalance,
      ledgerReason,
      cleanItemId,
      JSON.stringify({
        itemType: cleanItemType,
        basePrice: rawBase,
        effectivePrice,
        pricePaid: charged,
        multiplier: econBefore.multiplier,
        adminUnlimited: unlimited,
        ...metadata,
      }),
      now
    );

    touchOfficeUpdatedAt(db, now);
    const econAfter = getEconomySnapshot(db);
    return {
      ok: true,
      coins: nextBalance,
      pricePaid: charged,
      basePrice: rawBase,
      effectivePrice,
      multiplier: econBefore.multiplier,
      unlimitedMode: unlimited,
      economy: econAfter,
      item: {
        itemId: cleanItemId,
        itemType: cleanItemType,
        equipped: false,
        metadata: metadata || {},
        acquiredAt: now
      }
    };
  });

  if (result.ok) {
    notifyAccountUpdate(uname);
    if (!result.unlimitedMode) {
      notifyEconomyChange();
    }
  }
  return result;
}

// ---- Company Piggy Bank, Shared Office Furniture & Rooftop Terrace ----
function depositToCompanyBank(username, amount) {
  if (!isDbInitialized()) return { ok: false, status: 503, error: 'Database not initialized.' };
  const uname = normalizeUsername(username);
  if (!uname) return { ok: false, status: 400, error: 'Invalid username.' };
  if (!Number.isInteger(amount) || amount < PIGGY_BANK_MIN_DEPOSIT) {
    return { ok: false, status: 400, error: `Minimum deposit is ${PIGGY_BANK_MIN_DEPOSIT} coins.` };
  }
  if (amount > 100000) {
    return { ok: false, status: 400, error: 'Maximum single deposit is 100,000 coins.' };
  }

  const now = Date.now();
  const result = runInTransaction(getSqlite(), () => {
    const db = getSqlite();
    const userRow = db.prepare('SELECT coins FROM users WHERE username = ?').get(uname);
    if (!userRow) return { ok: false, status: 404, error: 'User not found.' };
    const unlimited = isUserUnlimited(uname, db);
    const curUserCoins = Number(userRow.coins);
    if (!unlimited && curUserCoins < amount) {
      return { ok: false, status: 400, error: 'Insufficient personal coins.' };
    }

    const personalDelta = unlimited ? 0 : -amount;
    const nextUserCoins = curUserCoins + personalDelta;
    const curCompanyCoins = getCompanyCoins(db);
    const nextCompanyCoins = curCompanyCoins + amount;

    db.prepare('UPDATE users SET coins = ?, last_seen_at = ? WHERE username = ?').run(nextUserCoins, now, uname);
    db.prepare(`
      INSERT INTO coin_ledger (username, delta, balance_after, reason, ref_id, metadata_json, created_at)
      VALUES (?, ?, ?, ?, 'company_bank', ?, ?)
    `).run(
      uname,
      personalDelta,
      nextUserCoins,
      unlimited ? 'admin_piggy_grant' : 'piggy_bank_deposit',
      JSON.stringify({ amount, companyCoinsAfter: nextCompanyCoins, adminUnlimited: unlimited }),
      now
    );

    setMetaValue(db, 'companyCoins', String(nextCompanyCoins));
    db.prepare(`
      INSERT INTO company_ledger (actor_username, delta, balance_after, reason, metadata_json, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(
      uname,
      amount,
      nextCompanyCoins,
      unlimited ? 'admin_piggy_grant' : 'deposit',
      JSON.stringify({ amount, adminUnlimited: unlimited }),
      now
    );

    touchOfficeUpdatedAt(db, now);
    const meta = getOfficeMeta();
    if (meta) meta.companyCoins = nextCompanyCoins;
    return {
      ok: true,
      coins: nextUserCoins,
      companyCoins: nextCompanyCoins,
      amount,
      unlimitedMode: unlimited,
      economy: getEconomySnapshot(db),
    };
  });

  if (result.ok) {
    notifyAccountUpdate(uname);
    notifyEconomyChange();
  }
  return result;
}

function grantCompanyCoins(actorUsername, amount) {
  if (!isDbInitialized()) return { ok: false, status: 503, error: 'Database not initialized.' };
  if (!Number.isInteger(amount) || amount === 0 || amount < -100000 || amount > 100000) {
    return { ok: false, status: 400, error: 'Amount must be a non-zero integer between -100,000 and 100,000.' };
  }
  const actor = typeof actorUsername === 'string' && actorUsername.trim() ? actorUsername.trim().slice(0, 32) : 'admin';
  const now = Date.now();
  const result = runInTransaction(getSqlite(), () => {
    const db = getSqlite();
    const curCompanyCoins = getCompanyCoins(db);
    const nextCompanyCoins = Math.max(0, curCompanyCoins + amount);
    const actualDelta = nextCompanyCoins - curCompanyCoins;
    setMetaValue(db, 'companyCoins', String(nextCompanyCoins));
    db.prepare(`
      INSERT INTO company_ledger (actor_username, delta, balance_after, reason, metadata_json, created_at)
      VALUES (?, ?, ?, 'admin_grant', ?, ?)
    `).run(actor, actualDelta, nextCompanyCoins, JSON.stringify({ requestedAmount: amount }), now);
    touchOfficeUpdatedAt(db, now);
    const meta = getOfficeMeta();
    if (meta) meta.companyCoins = nextCompanyCoins;
    return {
      ok: true,
      companyCoins: nextCompanyCoins,
      delta: actualDelta,
      economy: getEconomySnapshot(db),
    };
  });

  if (result.ok) {
    notifyEconomyChange();
  }
  return result;
}

function purchaseCompanyFurniture(username, catalogItem) {
  if (!isDbInitialized()) return { ok: false, status: 503, error: 'Database not initialized.' };
  const uname = normalizeUsername(username);
  if (!uname) return { ok: false, status: 400, error: 'Invalid username.' };
  if (!catalogItem || catalogItem.itemType !== 'furniture') {
    return { ok: false, status: 400, error: 'Only furniture items can be bought with Company Coins.' };
  }

  const now = Date.now();
  const result = runInTransaction(getSqlite(), () => {
    const db = getSqlite();
    const existing = getCompanyOwnedFurniture(db);
    if (existing.includes(catalogItem.id)) {
      return { ok: false, status: 409, error: `${catalogItem.name} is already owned by the company.` };
    }

    const econBefore = getEconomySnapshot(db);
    const effectivePrice = getInflatedPrice(catalogItem.price, econBefore.multiplier);
    const curCompanyCoins = getCompanyCoins(db);
    if (curCompanyCoins < effectivePrice) {
      return { ok: false, status: 400, error: `Insufficient Company Piggy Bank coins (need ${effectivePrice}).` };
    }

    const nextCompanyCoins = curCompanyCoins - effectivePrice;
    const nextOwned = [...existing, catalogItem.id];
    setMetaValue(db, 'companyCoins', String(nextCompanyCoins));
    setCompanyOwnedFurniture(db, nextOwned, now);

    db.prepare(`
      INSERT INTO company_ledger (actor_username, delta, balance_after, reason, metadata_json, created_at)
      VALUES (?, ?, ?, 'company_furniture', ?, ?)
    `).run(
      uname,
      -effectivePrice,
      nextCompanyCoins,
      JSON.stringify({
        itemId: catalogItem.id,
        value: catalogItem.value,
        name: catalogItem.name,
        basePrice: catalogItem.price,
        effectivePrice,
        multiplier: econBefore.multiplier,
      }),
      now
    );

    touchOfficeUpdatedAt(db, now);
    const meta = getOfficeMeta();
    if (meta) meta.companyCoins = nextCompanyCoins;
    return {
      ok: true,
      companyCoins: nextCompanyCoins,
      pricePaid: effectivePrice,
      basePrice: catalogItem.price,
      multiplier: econBefore.multiplier,
      companyOwnedFurniture: nextOwned,
      item: catalogItem,
      economy: getEconomySnapshot(db),
    };
  });

  if (result.ok) {
    notifyEconomyChange();
  }
  return result;
}

function unlockCompanyTerrace(username) {
  if (!isDbInitialized()) return { ok: false, status: 503, error: 'Database not initialized.' };
  const uname = normalizeUsername(username);
  if (!uname) return { ok: false, status: 400, error: 'Invalid username.' };

  const now = Date.now();
  const result = runInTransaction(getSqlite(), () => {
    const db = getSqlite();
    if (isTerraceUnlocked(db)) {
      return { ok: false, status: 409, error: 'Rooftop Garden Terrace is already unlocked.' };
    }
    const curCompanyCoins = getCompanyCoins(db);
    if (curCompanyCoins < TERRACE_UNLOCK_COST) {
      return {
        ok: false,
        status: 400,
        error: `Need ${TERRACE_UNLOCK_COST} Company Coins to unlock the Rooftop Terrace (currently ${curCompanyCoins}).`,
      };
    }

    const nextCompanyCoins = curCompanyCoins - TERRACE_UNLOCK_COST;
    setMetaValue(db, 'companyCoins', String(nextCompanyCoins));
    setMetaValue(db, 'terraceUnlocked', '1');
    db.prepare(`
      INSERT INTO company_ledger (actor_username, delta, balance_after, reason, metadata_json, created_at)
      VALUES (?, ?, ?, 'unlock_terrace', ?, ?)
    `).run(uname, -TERRACE_UNLOCK_COST, nextCompanyCoins, JSON.stringify({ cost: TERRACE_UNLOCK_COST }), now);

    touchOfficeUpdatedAt(db, now);
    const meta = getOfficeMeta();
    if (meta) {
      meta.companyCoins = nextCompanyCoins;
      meta.terraceUnlocked = true;
    }
    return {
      ok: true,
      companyCoins: nextCompanyCoins,
      terraceUnlocked: true,
      worldW: TERRACE_WORLD_W,
      economy: getEconomySnapshot(db),
    };
  });

  if (result.ok) {
    notifyEconomyChange();
  }
  return result;
}

// ---- Social Spending Primitives (Treat Coffee & Meal Rally) ----
function spendForTreatCoffee(fromUsername, toUsername) {
  if (!isDbInitialized()) return { ok: false, status: 503, error: 'Database not initialized.' };
  const from = normalizeUsername(fromUsername);
  const to = normalizeUsername(toUsername);
  if (!from || !to) return { ok: false, status: 400, error: 'Invalid username.' };
  if (from === to) return { ok: false, status: 400, error: 'You cannot treat yourself to coffee.' };

  const now = Date.now();
  const result = runInTransaction(getSqlite(), () => {
    const db = getSqlite();
    const sender = db.prepare('SELECT coins FROM users WHERE username = ?').get(from);
    const recipient = db.prepare('SELECT coins FROM users WHERE username = ?').get(to);
    if (!sender) return { ok: false, status: 404, error: 'Sender not found.' };
    if (!recipient) return { ok: false, status: 404, error: 'Recipient not found.' };

    const econBefore = getEconomySnapshot(db);
    const cost = getInflatedPrice(TREAT_COFFEE_BASE_COST, econBefore.multiplier);
    const unlimited = isUserUnlimited(from, db);
    const senderBefore = Number(sender.coins);
    if (!unlimited && senderBefore < cost) {
      return { ok: false, status: 400, error: `Insufficient coins (need ${cost} to treat coffee).` };
    }

    const charged = unlimited ? 0 : cost;
    const senderAfter = senderBefore - charged;
    const recipientAfter = Number(recipient.coins) + TREAT_COFFEE_RECIPIENT_BONUS;

    db.prepare('UPDATE users SET coins = ?, last_seen_at = ? WHERE username = ?').run(senderAfter, now, from);
    db.prepare('UPDATE users SET coins = ?, last_seen_at = ? WHERE username = ?').run(recipientAfter, now, to);

    const ins = db.prepare(`
      INSERT INTO coin_ledger (username, delta, balance_after, reason, ref_id, metadata_json, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    ins.run(
      from,
      -charged,
      senderAfter,
      unlimited ? 'admin_coffee_treat' : 'coffee_treat_sent',
      to,
      JSON.stringify({
        to,
        costPaid: charged,
        effectiveCost: cost,
        baseCost: TREAT_COFFEE_BASE_COST,
        bonus: TREAT_COFFEE_RECIPIENT_BONUS,
        multiplier: econBefore.multiplier,
        adminUnlimited: unlimited,
      }),
      now
    );
    ins.run(
      to,
      TREAT_COFFEE_RECIPIENT_BONUS,
      recipientAfter,
      'coffee_treat_received',
      from,
      JSON.stringify({ from, bonus: TREAT_COFFEE_RECIPIENT_BONUS }),
      now
    );

    touchOfficeUpdatedAt(db, now);
    return {
      ok: true,
      coins: senderAfter,
      fromCoins: senderAfter,
      toCoins: recipientAfter,
      costPaid: charged,
      baseCost: TREAT_COFFEE_BASE_COST,
      effectiveCost: cost,
      recipientBonus: TREAT_COFFEE_RECIPIENT_BONUS,
      multiplier: econBefore.multiplier,
      unlimitedMode: unlimited,
      economy: getEconomySnapshot(db),
    };
  });

  if (result.ok) {
    notifyAccountUpdate(from);
    notifyAccountUpdate(to);
    notifyEconomyChange();
  }
  return result;
}

function spendForMealRally(username, message) {
  if (!isDbInitialized()) return { ok: false, status: 503, error: 'Database not initialized.' };
  const uname = normalizeUsername(username);
  if (!uname) return { ok: false, status: 400, error: 'Invalid username.' };

  const now = Date.now();
  const result = runInTransaction(getSqlite(), () => {
    const db = getSqlite();
    const userRow = db.prepare('SELECT coins FROM users WHERE username = ?').get(uname);
    if (!userRow) return { ok: false, status: 404, error: 'User not found.' };

    const econBefore = getEconomySnapshot(db);
    const cost = getInflatedPrice(MEAL_RALLY_BASE_COST, econBefore.multiplier);
    const unlimited = isUserUnlimited(uname, db);
    const curCoins = Number(userRow.coins);
    if (!unlimited && curCoins < cost) {
      return { ok: false, status: 400, error: `Insufficient coins (need ${cost} to ring the Meal Bell).` };
    }

    const charged = unlimited ? 0 : cost;
    const nextCoins = curCoins - charged;
    db.prepare('UPDATE users SET coins = ?, last_seen_at = ? WHERE username = ?').run(nextCoins, now, uname);
    db.prepare(`
      INSERT INTO coin_ledger (username, delta, balance_after, reason, ref_id, metadata_json, created_at)
      VALUES (?, ?, ?, ?, NULL, ?, ?)
    `).run(
      uname,
      -charged,
      nextCoins,
      unlimited ? 'admin_meal_rally' : 'meal_rally',
      JSON.stringify({
        message,
        costPaid: charged,
        effectiveCost: cost,
        baseCost: MEAL_RALLY_BASE_COST,
        multiplier: econBefore.multiplier,
        adminUnlimited: unlimited,
      }),
      now
    );

    touchOfficeUpdatedAt(db, now);
    return {
      ok: true,
      coins: nextCoins,
      costPaid: charged,
      baseCost: MEAL_RALLY_BASE_COST,
      effectiveCost: cost,
      multiplier: econBefore.multiplier,
      unlimitedMode: unlimited,
      economy: getEconomySnapshot(db),
    };
  });

  if (result.ok) {
    notifyAccountUpdate(uname);
    if (!result.unlimitedMode) {
      notifyEconomyChange();
    }
  }
  return result;
}

function getRecentCoinLedger(username, limit = 30) {
  if (!isDbInitialized() || !username) return [];
  const rows = getSqlite()
    .prepare(
      'SELECT id, delta, balance_after, reason, ref_id, metadata_json, created_at FROM coin_ledger WHERE username = ? ORDER BY created_at DESC, id DESC LIMIT ?'
    )
    .all(username, limit);
  return rows.map((r) => {
    let metadata = {};
    try {
      metadata = JSON.parse(r.metadata_json || '{}');
    } catch {}
    return {
      id: Number(r.id),
      delta: Number(r.delta),
      balanceAfter: Number(r.balance_after),
      reason: r.reason,
      refId: r.ref_id,
      metadata,
      createdAt: Number(r.created_at)
    };
  });
}

function getRecentCompanyLedger(limit = 30) {
  if (!isDbInitialized()) return [];
  const rows = getSqlite()
    .prepare(
      'SELECT id, actor_username, delta, balance_after, reason, metadata_json, created_at FROM company_ledger ORDER BY created_at DESC, id DESC LIMIT ?'
    )
    .all(limit);
  return rows.map((r) => {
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
      createdAt: Number(r.created_at),
    };
  });
}

function getTopContributors(limit = 6) {
  if (!isDbInitialized()) return [];
  const rows = getSqlite()
    .prepare(`
      SELECT actor_username, SUM(delta) AS total_donated
      FROM company_ledger
      WHERE reason = 'deposit' AND delta > 0
      GROUP BY actor_username
      ORDER BY total_donated DESC
      LIMIT ?
    `)
    .all(limit);
  const nameStmt = getSqlite().prepare('SELECT avatar_json FROM users WHERE username = ?');
  return rows.map((r) => {
    let displayName = r.actor_username;
    try {
      const u = nameStmt.get(r.actor_username);
      if (u && u.avatar_json) {
        const av = JSON.parse(u.avatar_json);
        if (av && av.name) displayName = av.name;
      }
    } catch {}
    return {
      username: r.actor_username,
      name: displayName,
      totalDonated: Number(r.total_donated) || 0,
    };
  });
}

function getCompanyStatus() {
  if (!isDbInitialized()) {
    return {
      companyCoins: 0,
      terraceUnlocked: false,
      terraceUnlockCost: TERRACE_UNLOCK_COST,
      economy: computeEconomyFromTotal(0, 0, 0),
      companyOwnedFurniture: [],
      ledger: [],
      topContributors: [],
    };
  }
  return {
    companyCoins: getCompanyCoins(),
    terraceUnlocked: isTerraceUnlocked(),
    terraceUnlockCost: TERRACE_UNLOCK_COST,
    economy: getEconomySnapshot(),
    companyOwnedFurniture: getCompanyOwnedFurniture(),
    ledger: getRecentCompanyLedger(25),
    topContributors: getTopContributors(6),
  };
}

function syncInventoryEquippedFlags(conn, username, avatar) {
  if (!conn || !username || !avatar) return;
  const equippedIds = new Set();
  const outfitShop = SHOP_BY_TYPE_VALUE.get(`outfit:${avatar.outfitStyle}`);
  const accShop = SHOP_BY_TYPE_VALUE.get(`accessory:${avatar.accessory}`);
  const trailShop = SHOP_BY_TYPE_VALUE.get(`trail:${avatar.trail}`);
  if (outfitShop) equippedIds.add(outfitShop.id);
  if (accShop) equippedIds.add(accShop.id);
  if (trailShop) equippedIds.add(trailShop.id);

  conn
    .prepare("UPDATE user_inventory SET equipped = 0 WHERE username = ? AND item_type IN ('outfit', 'accessory', 'trail')")
    .run(username);
  if (equippedIds.size > 0) {
    const stmt = conn.prepare('UPDATE user_inventory SET equipped = 1 WHERE username = ? AND item_id = ?');
    for (const itemId of equippedIds) {
      stmt.run(username, itemId);
    }
  }
}

module.exports = {
  setAccountUpdateNotifier,
  setEconomyChangeNotifier,
  notifyAccountUpdate,
  notifyEconomyChange,
  computeEconomyFromTotal,
  getInflatedPrice,
  getEconomySnapshot,
  adjustUserCoins,
  transferCoins,
  purchaseInventoryItem,
  depositToCompanyBank,
  grantCompanyCoins,
  purchaseCompanyFurniture,
  unlockCompanyTerrace,
  spendForTreatCoffee,
  spendForMealRally,
  getRecentCoinLedger,
  getRecentCompanyLedger,
  getTopContributors,
  getCompanyStatus,
  syncInventoryEquippedFlags,
};
