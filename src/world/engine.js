const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { DatabaseSync } = require('node:sqlite');
const { WebSocket } = require('ws');
const {
  WORLD_W,
  WORLD_H,
  DB_PATH,
  DATA_DIR,
  LEGACY_JSON_DB_PATH,
  STATIC_NPC_OBSTACLES,
  TERRACE_EAST_WALL_SEGMENTS,
  TERRACE_UNLOCK_COST,
  MEAL_RALLY_DURATION_MS,
  MEAL_RALLY_COOLDOWN_MS,
  MAX_DESKS,
  MAX_DECOR,
  MAX_NOTES,
  VALID_DIRS,
  VALID_PLANT_VARIANTS,
  VALID_RUG_VARIANTS,
  VALID_NOTE_STYLES,
  DESK_WORK_REWARD,
  DESK_WORK_INTERVAL_MS,
  DESK_WORK_DAILY_CAP,
} = require('../config/constants');
const { FURNITURE_SPECS } = require('../config/furniture-specs');
const {
  snapToGrid,
  sanitizeDeskLabel,
  sanitizeNoteText,
  buildDeskGeometry,
  createDefaultDesks,
  createDefaultDecor,
  sanitizeDecorItem,
  sanitizeNoteItem,
  findDeskById,
  plantVariantDisplayName,
} = require('../config/layout-helpers');
const { verifySecret, getLocalDateKey, sanitizeName, normalizeUsername } = require('../utils/crypto-auth');
const {
  setDesksProvider,
  setBeforeCloseHook,
  getSqlite,
  setSqlite,
  getOfficeMeta,
  setOfficeMeta,
  isDbInitialized,
  configureSqlitePragmas,
  createSchema,
  runInTransaction,
  touchOfficeUpdatedAt,
  readOfficeMeta,
  getCompanyCoins,
  isTerraceUnlocked,
  getWorldW,
  getCompanyOwnedFurniture,
  isUserUnlimited,
  setUserUnlimited,
  closeSqliteSafely,
  getRegisteredUserCount,
  getUserInventory,
  getOwnedItemIdSet,
  rowToUserRecord,
  getUserByUsername,
  getActiveLayout,
  sanitizePosition,
  validateAndNormalizeJsonBackup,
  writeNormalizedDataIntoSqlite,
  openSqliteAt,
} = require('../db/store');
const {
  setAccountUpdateNotifier,
  setEconomyChangeNotifier,
  getEconomySnapshot,
  getCompanyStatus,
  adjustUserCoins,
  spendForMealRally,
} = require('../db/economy');
const { createNpcSystem } = require('./npcs');

let wssRef = null;
function setWss(wss) {
  wssRef = wss;
}

let DESKS = createDefaultDesks();
let NPC_OBSTACLES = [];
setDesksProvider(() => DESKS);

function rebuildDynamicObstacles(desksList = DESKS, decorList = []) {
  const next = STATIC_NPC_OBSTACLES.map((o) => ({ ...o }));
  if (isTerraceUnlocked()) {
    for (const seg of TERRACE_EAST_WALL_SEGMENTS) {
      next.push({ ...seg });
    }
  }
  for (const d of desksList || []) {
    next.push({ x: d.x, y: d.y, w: d.w, h: d.h });
  }
  for (const item of decorList || []) {
    if (!item) continue;
    if (item.kind === 'plant') {
      next.push({ x: item.x - 11, y: item.y - 10, w: 22, h: 20 });
    } else if (item.kind === 'furniture') {
      const spec = FURNITURE_SPECS[item.variant];
      if (spec && spec.collides) {
        const cw = spec.colliderW || spec.w;
        const ch = spec.colliderH || spec.h;
        const cx = spec.colliderW ? item.x + Math.round((spec.w - cw) / 2) : item.x;
        const cy = spec.colliderH ? item.y + (spec.h - ch) : item.y;
        next.push({ x: cx, y: cy, w: cw, h: ch });
      }
    }
  }
  NPC_OBSTACLES = next;
}

rebuildDynamicObstacles(DESKS, createDefaultDecor());

let nextPlayerSeq = 1;
let nextPlaneSeq = 1;
let nextEventSeq = 1;
let nextRallySeq = 1;

const players = new Map(); // id -> player object
const planes = []; // active paper airplanes
const recentEvents = []; // last 8 ticker events
let elevatorOpenUntil = 0;
let activeMealRally = null;
let lastMealRallyAt = 0;
let lastInflationTier = null;
let lastInflationMultiplier = 1.0;

const dirtyPositions = new Set();
let positionFlushTimer = null;

setBeforeCloseHook(() => {
  if (positionFlushTimer) {
    clearTimeout(positionFlushTimer);
    positionFlushTimer = null;
  }
  dirtyPositions.clear();
});

function pushEvent(kind, text, extra = {}) {
  const evt = { id: nextEventSeq++, kind, text, ts: Date.now(), ...extra };
  recentEvents.unshift(evt);
  if (recentEvents.length > 8) recentEvents.pop();
  broadcast({ type: 'event', event: evt });
}

function updatePlanes(now) {
  for (let i = planes.length - 1; i >= 0; i--) {
    const pl = planes[i];
    const progress = (now - pl.createdAt) / pl.duration;
    if (progress >= 1 && !pl.impacted) {
      pl.impacted = true;
      pushEvent('plane_impact', '', {
        silent: true,
        x: pl.targetX,
        y: pl.targetY,
        planeId: pl.id
      });
    }
    if (now >= pl.createdAt + pl.duration + 350) {
      planes.splice(i, 1);
    }
  }
}

function isInsideMeetingRoom(p) {
  return p.x >= 1116 && p.x <= 1572 && p.y >= 484 && p.y <= 872;
}

function isDeskOccupied(deskId, excludePlayerId) {
  if (!findDeskById(deskId, DESKS)) return false;
  for (const p of players.values()) {
    if (p.id !== excludePlayerId && p.state === 'working' && p.deskId === deskId) {
      return true;
    }
  }
  return false;
}

const npcs = createNpcSystem({
  getObstacles: () => NPC_OBSTACLES,
  getDesks: () => DESKS,
  getPlayers: () => players,
  isDeskOccupied,
  pushEvent,
  broadcast: (payload) => broadcast(payload),
  getWorldW,
  isTerraceUnlocked,
});
const { mochi, roomba, coffeeDrone } = npcs;

const playerSockets = new Map();

function persistSinglePlayerPosition(player, inOfficeFlag = null) {
  if (!isDbInitialized() || !player) return;
  const now = Date.now();
  const state = player.state === 'walk' ? 'idle' : player.state;
  const deskId = state === 'working' && Number.isInteger(player.deskId) ? player.deskId : -1;
  const x = Math.round(player.x * 10) / 10;
  const y = Math.round(player.y * 10) / 10;

  try {
    if (inOfficeFlag === null) {
      getSqlite()
        .prepare(
          'UPDATE users SET x = ?, y = ?, dir = ?, state = ?, desk_id = ?, last_seen_at = ? WHERE username = ?'
        )
        .run(x, y, player.dir, state, deskId, now, player.id);
    } else {
      getSqlite()
        .prepare(
          'UPDATE users SET x = ?, y = ?, dir = ?, state = ?, desk_id = ?, in_office = ?, last_seen_at = ? WHERE username = ?'
        )
        .run(x, y, player.dir, state, deskId, inOfficeFlag ? 1 : 0, now, player.id);
    }
    dirtyPositions.delete(player.id);
  } catch (err) {
    console.error('[DB] Failed persisting player position:', err.message);
  }
}

function flushDirtyPositions() {
  if (positionFlushTimer) {
    clearTimeout(positionFlushTimer);
    positionFlushTimer = null;
  }
  if (!isDbInitialized() || dirtyPositions.size === 0) {
    dirtyPositions.clear();
    return;
  }
  const names = Array.from(dirtyPositions);
  dirtyPositions.clear();
  const now = Date.now();

  try {
    runInTransaction(getSqlite(), () => {
      const stmt = getSqlite().prepare(
        'UPDATE users SET x = ?, y = ?, dir = ?, state = ?, desk_id = ?, last_seen_at = ? WHERE username = ?'
      );
      for (const uname of names) {
        const p = players.get(uname);
        if (!p) continue;
        const state = p.state === 'walk' ? 'idle' : p.state;
        const deskId = state === 'working' && Number.isInteger(p.deskId) ? p.deskId : -1;
        stmt.run(
          Math.round(p.x * 10) / 10,
          Math.round(p.y * 10) / 10,
          p.dir,
          state,
          deskId,
          now,
          uname
        );
      }
      touchOfficeUpdatedAt(getSqlite(), now);
    });
  } catch (err) {
    console.error('[DB] Batched position flush failed:', err.message);
  }
}

function syncUserPositionFromPlayer(player, immediate = false) {
  if (!isDbInitialized() || !player) return;
  if (immediate) {
    persistSinglePlayerPosition(player, null);
    touchOfficeUpdatedAt(getSqlite(), Date.now());
    return;
  }
  dirtyPositions.add(player.id);
  if (!positionFlushTimer) {
    positionFlushTimer = setTimeout(() => {
      positionFlushTimer = null;
      flushDirtyPositions();
    }, 3500);
    if (typeof positionFlushTimer.unref === 'function') positionFlushTimer.unref();
  }
}

function notifyAccountUpdate(username) {
  const activeWs = playerSockets.get(username);
  if (!activeWs) return;
  const user = getUserByUsername(username);
  if (!user) return;
  sendJson(activeWs, {
    type: 'account_update',
    coins: user.coins,
    unlimitedMode: isUserUnlimited(username),
    inventory: user.inventory,
    avatar: user.avatar
  });
}

setAccountUpdateNotifier(notifyAccountUpdate);

function notifyEconomyChange() {
  if (!isDbInitialized()) return;
  const economy = getEconomySnapshot();
  broadcast({ type: 'economy_update', economy });
  if (lastInflationTier !== null && economy.tierName !== lastInflationTier) {
    const direction = economy.multiplier > lastInflationMultiplier ? 'rose' : 'cooled';
    pushEvent(
      'economy',
      `Market CPI ${direction} to ${economy.multiplier.toFixed(2).replace(/\.00$/, '.0')}x (${economy.tierName})!`,
      { economy }
    );
  }
  lastInflationTier = economy.tierName;
  lastInflationMultiplier = economy.multiplier;
}

setEconomyChangeNotifier(notifyEconomyChange);

function broadcastCompanyUpdate() {
  if (!isDbInitialized()) return;
  broadcast({
    type: 'company_update',
    company: getCompanyStatus(),
  });
}

function broadcastTerraceUnlocked(actorName) {
  if (!isDbInitialized()) return;
  const layout = getActiveLayout();
  rebuildDynamicObstacles(DESKS, Array.isArray(layout.decor) ? layout.decor : []);
  const company = getCompanyStatus();
  const economy = getEconomySnapshot();
  broadcast({
    type: 'terrace_unlocked',
    worldW: getWorldW(),
    terraceUnlocked: true,
    layout,
    company,
    economy,
  });
  pushEvent('terrace', `${sanitizeName(actorName || 'The team')} unlocked the East Rooftop Garden Terrace!`, {
    worldW: getWorldW(),
  });
}

function getActiveMealRally(now = Date.now()) {
  if (!activeMealRally) return null;
  if (now >= activeMealRally.expiresAt) {
    activeMealRally = null;
    return null;
  }
  return {
    ...activeMealRally,
    participants: [...activeMealRally.participants],
    remainingMs: Math.max(0, activeMealRally.expiresAt - now),
  };
}

function triggerMealRally(user, rawMessage) {
  if (!isDbInitialized()) return { ok: false, status: 503, error: 'Database not initialized.' };
  const now = Date.now();
  if (now - lastMealRallyAt < MEAL_RALLY_COOLDOWN_MS) {
    const waitSec = Math.max(1, Math.ceil((MEAL_RALLY_COOLDOWN_MS - (now - lastMealRallyAt)) / 1000));
    return { ok: false, status: 429, error: `Meal Bell is on cooldown (${waitSec}s remaining).` };
  }
  const cleanMsg =
    typeof rawMessage === 'string' && rawMessage.replace(/[\r\n\t]+/g, ' ').trim()
      ? rawMessage.replace(/[\r\n\t]+/g, ' ').trim().slice(0, 60)
      : 'Meal Rally! Who is hungry?';

  const spend = spendForMealRally(user.username, cleanMsg);
  if (!spend.ok) {
    return spend;
  }

  const organizer = user.avatar.name || user.username;
  const rally = {
    id: `rally_${nextRallySeq++}_${now.toString(36)}`,
    organizer,
    organizerUsername: user.username,
    message: cleanMsg,
    costPaid: spend.costPaid,
    durationMs: MEAL_RALLY_DURATION_MS,
    startedAt: now,
    expiresAt: now + MEAL_RALLY_DURATION_MS,
    participants: [organizer],
  };
  activeMealRally = rally;
  lastMealRallyAt = now;

  pushEvent('meal_rally', `${organizer} rang the Meal Bell: ${cleanMsg}`, {
    rallyId: rally.id,
    organizer: rally.organizer,
    organizerUsername: rally.organizerUsername,
    message: rally.message,
    costPaid: rally.costPaid,
    durationMs: rally.durationMs,
    startedAt: rally.startedAt,
    expiresAt: rally.expiresAt,
    participants: [...rally.participants],
  });

  return {
    ok: true,
    rally: { ...rally, participants: [...rally.participants] },
    coins: spend.coins,
    costPaid: spend.costPaid,
    economy: spend.economy,
  };
}

function joinMealRally(user, rallyId = null) {
  const now = Date.now();
  if (!activeMealRally || now >= activeMealRally.expiresAt) {
    activeMealRally = null;
    return { ok: false, status: 404, error: 'No active Meal Rally right now.' };
  }
  if (rallyId && activeMealRally.id !== rallyId) {
    return { ok: false, status: 404, error: 'That Meal Rally has already ended.' };
  }
  const displayName = (user && user.avatar && user.avatar.name) || (user && user.name) || 'Coworker';
  if (!activeMealRally.participants.includes(displayName)) {
    activeMealRally.participants.push(displayName);
  }
  const snapshot = getActiveMealRally(now);
  broadcast({
    type: 'event',
    event: {
      id: nextEventSeq++,
      kind: 'meal_rally_update',
      rallyId: snapshot.id,
      organizer: snapshot.organizer,
      message: snapshot.message,
      participants: snapshot.participants,
      joinedBy: displayName,
      expiresAt: snapshot.expiresAt,
      durationMs: snapshot.durationMs,
      ts: now,
    },
  });
  return { ok: true, rally: snapshot };
}

function adminDeleteUser(rawUsername) {
  if (!isDbInitialized()) return { ok: false, status: 503, error: 'Database not initialized.' };
  const uname = normalizeUsername(rawUsername);
  if (!uname) return { ok: false, status: 400, error: 'Invalid username.' };

  const now = Date.now();
  const outcome = runInTransaction(getSqlite(), () => {
    const db = getSqlite();
    const row = db.prepare('SELECT username, avatar_json FROM users WHERE username = ?').get(uname);
    if (!row) return { ok: false, status: 404, error: `Account "@${uname}" not found.` };
    let displayName = uname;
    try {
      const av = JSON.parse(row.avatar_json || '{}');
      if (av && typeof av.name === 'string' && av.name.trim()) displayName = av.name.trim();
    } catch {}
    db.prepare('DELETE FROM users WHERE username = ?').run(uname);
    if (isUserUnlimited(uname, db)) {
      setUserUnlimited(uname, false, db);
    }
    touchOfficeUpdatedAt(db, now);
    return { ok: true, username: uname, displayName };
  });

  if (!outcome.ok) return outcome;

  dirtyPositions.delete(uname);
  players.delete(uname);

  const sock = playerSockets.get(uname);
  if (sock) {
    playerSockets.delete(uname);
    sock.playerId = null;
    sendJson(sock, { type: 'force_logout', reason: 'Account deleted by admin.' });
    try {
      sock.close(4001, 'Account deleted by admin.');
    } catch {}
  }

  notifyEconomyChange();
  pushEvent('admin', `Admin removed account ${outcome.displayName}.`, { removedUsername: uname });
  broadcast(serializeState(Date.now()));

  return {
    ok: true,
    username: uname,
    displayName: outcome.displayName,
    userCount: getRegisteredUserCount(),
    economy: getEconomySnapshot(),
  };
}

function standUpPlayersAtDesk(deskId, now = Date.now()) {
  if (!Number.isInteger(deskId) || deskId < 0) return;
  for (const p of players.values()) {
    if (p.state === 'working' && p.deskId === deskId) {
      p.state = 'idle';
      p.deskId = -1;
      p.workingAccumMs = 0;
    }
  }
  if (isDbInitialized()) {
    getSqlite()
      .prepare("UPDATE users SET state = 'idle', desk_id = -1, last_seen_at = ? WHERE state = 'working' AND desk_id = ?")
      .run(now, deskId);
  }
}

function standUpAllSeatedPlayers(now = Date.now()) {
  for (const p of players.values()) {
    if (p.state === 'working') {
      p.state = 'idle';
      p.deskId = -1;
      p.workingAccumMs = 0;
    }
  }
  if (isDbInitialized()) {
    getSqlite()
      .prepare("UPDATE users SET state = 'idle', desk_id = -1, last_seen_at = ? WHERE state = 'working'")
      .run(now);
  }
}

function applyLayoutAction(actorName, payload = {}, adminPin = '', actorUsername = '') {
  if (!isDbInitialized()) {
    return { ok: false, status: 503, error: 'Office database is not initialized yet.' };
  }
  const actor = sanitizeName(actorName || 'Coworker');
  const uname = normalizeUsername(actorUsername) || '';
  const action = typeof payload.action === 'string' ? payload.action.trim() : '';
  const now = Date.now();
  const worldW = getWorldW();
  const layout = getActiveLayout();
  let desks = Array.isArray(layout.desks) ? layout.desks.map((d) => ({ ...d })) : [];
  let decor = Array.isArray(layout.decor) ? layout.decor.map((d) => ({ ...d })) : [];
  let notes = Array.isArray(layout.notes) ? layout.notes.map((n) => ({ ...n })) : [];

  let changedKeys = [];
  let summary = '';
  let createdOrUpdated = null;
  let desksToStandUp = [];
  let standUpAll = false;

  if (action === 'add_desk') {
    if (desks.length >= MAX_DESKS) {
      return { ok: false, status: 400, error: `Maximum of ${MAX_DESKS} desks reached.` };
    }
    const maxId = desks.reduce((m, d) => (Number.isInteger(d.id) && d.id > m ? d.id : m), -1);
    const desk = buildDeskGeometry({
      id: maxId + 1,
      x: Number.isFinite(payload.x) ? payload.x : 600,
      y: Number.isFinite(payload.y) ? payload.y : 380,
      sitDir: payload.sitDir || 'down',
      label: payload.label || '',
      mugColor: payload.mugColor,
      hasPlant: payload.hasPlant,
      snap: true,
      worldW
    });
    desks.push(desk);
    changedKeys = ['desks'];
    createdOrUpdated = desk;
    summary = desk.label ? `${actor} added ${desk.label}'s desk` : `${actor} added a desk`;
  } else if (action === 'update_desk') {
    const id = Number.isInteger(payload.id) ? payload.id : parseInt(payload.id, 10);
    const idx = desks.findIndex((d) => d.id === id);
    if (idx < 0) return { ok: false, status: 404, error: 'Desk not found.' };
    const prev = desks[idx];
    const hasCoords = Number.isFinite(payload.x) || Number.isFinite(payload.y);
    const nextDir = VALID_DIRS.has(payload.sitDir) ? payload.sitDir : prev.sitDir;
    const nextLabel = payload.label !== undefined ? sanitizeDeskLabel(payload.label) : prev.label || '';
    const updated = buildDeskGeometry({
      id: prev.id,
      x: Number.isFinite(payload.x) ? payload.x : prev.x,
      y: Number.isFinite(payload.y) ? payload.y : prev.y,
      sitDir: nextDir,
      label: nextLabel,
      mugColor: payload.mugColor || prev.mugColor,
      hasPlant: payload.hasPlant !== undefined ? payload.hasPlant : prev.hasPlant,
      snap: hasCoords,
      worldW
    });
    desks[idx] = updated;
    changedKeys = ['desks'];
    createdOrUpdated = updated;
    const movedOrRotated = updated.x !== prev.x || updated.y !== prev.y || updated.sitDir !== prev.sitDir;
    if (movedOrRotated) desksToStandUp.push(prev.id);

    if (payload.label !== undefined && nextLabel !== (prev.label || '')) {
      summary = nextLabel ? `${actor} named a desk "${nextLabel}"` : `${actor} cleared a desk nameplate`;
    } else if (updated.sitDir !== prev.sitDir) {
      summary = `${actor} rotated a desk`;
    } else {
      summary = `${actor} moved a desk`;
    }
  } else if (action === 'delete_desk') {
    const id = Number.isInteger(payload.id) ? payload.id : parseInt(payload.id, 10);
    const idx = desks.findIndex((d) => d.id === id);
    if (idx < 0) return { ok: false, status: 404, error: 'Desk not found.' };
    const removed = desks[idx];
    desks.splice(idx, 1);
    changedKeys = ['desks'];
    desksToStandUp.push(removed.id);
    summary = removed.label ? `${actor} removed ${removed.label}'s desk` : `${actor} removed a desk`;
  } else if (action === 'add_decor') {
    if (decor.length >= MAX_DECOR) {
      return { ok: false, status: 400, error: `Maximum of ${MAX_DECOR} decor items reached.` };
    }
    const kind =
      payload.kind === 'rug'
        ? 'rug'
        : payload.kind === 'plant'
          ? 'plant'
          : payload.kind === 'furniture'
            ? 'furniture'
            : null;
    if (!kind) return { ok: false, status: 400, error: 'Decor kind must be "plant", "rug", or "furniture".' };

    let placedFromCompany = false;
    if (kind === 'furniture') {
      const variant = typeof payload.variant === 'string' ? payload.variant.trim() : '';
      const spec = FURNITURE_SPECS[variant];
      if (!spec) return { ok: false, status: 400, error: `Unknown shop furniture variant "${variant}".` };
      const ownedSet = uname ? getOwnedItemIdSet(uname) : new Set();
      const companySet = new Set(getCompanyOwnedFurniture());
      const personalOwned = ownedSet.has(spec.itemId);
      const compOwned = companySet.has(spec.itemId);
      if (!personalOwned && !compOwned) {
        return { ok: false, status: 403, error: `Purchase ${spec.name} in the Pixel Shop (or with Company Coins) before placing it.` };
      }
      placedFromCompany = !personalOwned && compOwned;
    }

    const rawX = Number.isFinite(payload.x) ? snapToGrid(payload.x) : 600;
    const rawY = Number.isFinite(payload.y) ? snapToGrid(payload.y) : 400;
    const item = sanitizeDecorItem(
      {
        id: `${kind}_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`,
        kind,
        variant: payload.variant,
        x: rawX,
        y: rawY,
        w: payload.w,
        h: payload.h,
        placedBy: kind === 'furniture' && uname ? uname : undefined,
        companyOwned: placedFromCompany || undefined
      },
      null,
      worldW
    );
    if (!item) return { ok: false, status: 400, error: 'Invalid decor specification.' };
    decor.push(item);
    changedKeys = ['decor'];
    createdOrUpdated = item;
    if (item.kind === 'furniture') {
      const spec = FURNITURE_SPECS[item.variant];
      summary = `${actor} placed ${spec ? spec.name : 'office decor'}`;
    } else {
      summary =
        item.kind === 'plant'
          ? `${actor} placed a ${plantVariantDisplayName(item.variant)} plant`
          : `${actor} laid a ${item.variant} rug`;
    }
  } else if (action === 'move_decor' || action === 'update_decor') {
    const id = typeof payload.id === 'string' ? payload.id.trim() : '';
    const idx = decor.findIndex((d) => d.id === id);
    if (idx < 0) return { ok: false, status: 404, error: 'Decor item not found.' };
    const prev = decor[idx];
    const nextX = Number.isFinite(payload.x) ? snapToGrid(payload.x) : prev.x;
    const nextY = Number.isFinite(payload.y) ? snapToGrid(payload.y) : prev.y;
    // Prevent changing a placed furniture item's variant to spoof an unowned piece
    const nextVariant =
      prev.kind === 'furniture'
        ? prev.variant
        : payload.variant !== undefined
          ? payload.variant
          : prev.variant;
    const updated = sanitizeDecorItem({
      ...prev,
      variant: nextVariant,
      x: nextX,
      y: nextY,
      w: prev.kind === 'furniture' ? prev.w : Number.isFinite(payload.w) ? payload.w : prev.w,
      h: prev.kind === 'furniture' ? prev.h : Number.isFinite(payload.h) ? payload.h : prev.h
    }, null, worldW);
    decor[idx] = updated;
    changedKeys = ['decor'];
    createdOrUpdated = updated;
    if (updated.kind === 'furniture') {
      const spec = FURNITURE_SPECS[updated.variant];
      summary = `${actor} moved ${spec ? spec.name : 'office decor'}`;
    } else if (updated.variant !== prev.variant) {
      summary =
        updated.kind === 'plant'
          ? `${actor} restyled a plant to ${plantVariantDisplayName(updated.variant)}`
          : `${actor} changed a rug to ${updated.variant}`;
    } else if (updated.w !== prev.w || updated.h !== prev.h) {
      summary = `${actor} resized a rug`;
    } else {
      summary = updated.kind === 'plant' ? `${actor} moved a plant` : `${actor} moved a rug`;
    }
  } else if (action === 'delete_decor') {
    const id = typeof payload.id === 'string' ? payload.id.trim() : '';
    const idx = decor.findIndex((d) => d.id === id);
    if (idx < 0) return { ok: false, status: 404, error: 'Decor item not found.' };
    const removed = decor[idx];
    decor.splice(idx, 1);
    changedKeys = ['decor'];
    if (removed.kind === 'furniture') {
      const spec = FURNITURE_SPECS[removed.variant];
      summary = `${actor} removed ${spec ? spec.name : 'office decor'}`;
    } else {
      summary = removed.kind === 'plant' ? `${actor} removed a plant` : `${actor} removed a rug`;
    }
  } else if (action === 'add_note') {
    if (notes.length >= MAX_NOTES) {
      return { ok: false, status: 400, error: `Maximum of ${MAX_NOTES} department signs reached.` };
    }
    const rawX = Number.isFinite(payload.x) ? snapToGrid(payload.x) : 660;
    const rawY = Number.isFinite(payload.y) ? snapToGrid(payload.y) : 440;
    const note = sanitizeNoteItem({
      id: `note_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`,
      text: payload.text || 'TEAM ZONE',
      style: payload.style || 'dark',
      x: rawX,
      y: rawY
    }, null, worldW);
    notes.push(note);
    changedKeys = ['notes'];
    createdOrUpdated = note;
    summary = `${actor} added sign "${note.text}"`;
  } else if (action === 'move_note' || action === 'update_note') {
    const id = typeof payload.id === 'string' ? payload.id.trim() : '';
    const idx = notes.findIndex((n) => n.id === id);
    if (idx < 0) return { ok: false, status: 404, error: 'Sign not found.' };
    const prev = notes[idx];
    const nextX = Number.isFinite(payload.x) ? snapToGrid(payload.x) : prev.x;
    const nextY = Number.isFinite(payload.y) ? snapToGrid(payload.y) : prev.y;
    const updated = sanitizeNoteItem({
      ...prev,
      text: payload.text !== undefined ? payload.text : prev.text,
      style: payload.style !== undefined ? payload.style : prev.style,
      x: nextX,
      y: nextY
    }, null, worldW);
    notes[idx] = updated;
    changedKeys = ['notes'];
    createdOrUpdated = updated;
    summary =
      updated.text !== prev.text
        ? `${actor} updated sign "${updated.text}"`
        : `${actor} moved sign "${updated.text}"`;
  } else if (action === 'delete_note') {
    const id = typeof payload.id === 'string' ? payload.id.trim() : '';
    const idx = notes.findIndex((n) => n.id === id);
    if (idx < 0) return { ok: false, status: 404, error: 'Sign not found.' };
    const removed = notes[idx];
    notes.splice(idx, 1);
    changedKeys = ['notes'];
    summary = `${actor} removed sign "${removed.text}"`;
  } else if (action === 'reset_layout') {
    if (!verifySecret(String(adminPin || ''), getOfficeMeta().adminPinHash)) {
      return { ok: false, status: 401, error: 'Valid Admin PIN is required to reset the office layout.' };
    }
    desks = createDefaultDesks();
    decor = createDefaultDecor();
    notes = [];
    changedKeys = ['desks', 'decor', 'notes'];
    standUpAll = true;
    summary = `${actor} reset the office floorplan`;
  } else {
    return { ok: false, status: 400, error: `Unknown layout action "${action}".` };
  }

  // Persist atomically to SQLite office_layout
  runInTransaction(getSqlite(), () => {
    const upsert = getSqlite().prepare(
      'INSERT INTO office_layout (key, data_json, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET data_json = excluded.data_json, updated_at = excluded.updated_at'
    );
    if (changedKeys.includes('desks')) upsert.run('desks', JSON.stringify(desks), now);
    if (changedKeys.includes('decor')) upsert.run('decor', JSON.stringify(decor), now);
    if (changedKeys.includes('notes')) upsert.run('notes', JSON.stringify(notes), now);
    if (standUpAll) {
      standUpAllSeatedPlayers(now);
    } else {
      for (const dId of desksToStandUp) standUpPlayersAtDesk(dId, now);
    }
    touchOfficeUpdatedAt(getSqlite(), now);
  });

  DESKS = desks.map((d) => ({ ...d }));
  rebuildDynamicObstacles(DESKS, decor);

  const nextLayout = { desks, decor, notes };

  // Record in recentEvents (without emitting a duplicate 'event' WS packet since layout_update carries summary)
  const evt = { id: nextEventSeq++, kind: 'layout', text: summary, actorName: actor, ts: now };
  recentEvents.unshift(evt);
  if (recentEvents.length > 8) recentEvents.length = 8;

  broadcast({
    type: 'layout_update',
    layout: nextLayout,
    actorName: actor,
    summary,
    ts: now
  });

  return {
    ok: true,
    action,
    item: createdOrUpdated,
    layout: nextLayout,
    actorName: actor,
    summary
  };
}

function tickDeskWorkRewards(dtMs, now) {
  if (!isDbInitialized() || players.size === 0) return;
  let todayKey = null;
  for (const p of players.values()) {
    if (p.connected && p.state === 'working') {
      p.workingAccumMs = (p.workingAccumMs || 0) + dtMs;
      if (p.workingAccumMs >= DESK_WORK_INTERVAL_MS) {
        p.workingAccumMs -= DESK_WORK_INTERVAL_MS;
        if (!todayKey) todayKey = getLocalDateKey(new Date(now));
        const earnedRow = getSqlite()
          .prepare("SELECT COALESCE(SUM(delta), 0) AS total FROM coin_ledger WHERE username = ? AND reason = 'desk_work' AND ref_id = ?")
          .get(p.username, todayKey);
        const earnedToday = earnedRow ? Number(earnedRow.total) : 0;
        if (earnedToday + DESK_WORK_REWARD <= DESK_WORK_DAILY_CAP) {
          adjustUserCoins(p.username, DESK_WORK_REWARD, 'desk_work', {
            refId: todayKey,
            metadata: { deskId: p.deskId }
          });
        }
      }
    } else {
      p.workingAccumMs = 0;
    }
  }
}

function hydrateWorldFromDb(shouldBroadcast = false) {
  if (!isDbInitialized()) return;
  const layout = getActiveLayout();
  DESKS = Array.isArray(layout.desks) ? layout.desks.map((d) => ({ ...d })) : createDefaultDesks();
  rebuildDynamicObstacles(DESKS, Array.isArray(layout.decor) ? layout.decor : []);
  const econ = getEconomySnapshot();
  lastInflationTier = econ.tierName;
  lastInflationMultiplier = econ.multiplier;
  activeMealRally = null;
  lastMealRallyAt = 0;

  // Detach existing socket bindings cleanly before rebuilding live players
  for (const sock of playerSockets.values()) {
    sock.playerId = null;
  }
  playerSockets.clear();
  players.clear();
  dirtyPositions.clear();
  planes.length = 0;

  const now = Date.now();
  const rows = getSqlite().prepare('SELECT * FROM users WHERE in_office = 1 ORDER BY last_seen_at ASC').all();
  for (const row of rows) {
    const user = rowToUserRecord(row);
    if (!user || !user.position) continue;
    const pos = sanitizePosition(user.position, DESKS);
    if (!pos) continue;
    let state = pos.state;
    let deskId = pos.deskId;
    if (state === 'working' && isDeskOccupied(deskId, user.username)) {
      state = 'idle';
      deskId = -1;
    }
    players.set(user.username, {
      id: user.username,
      username: user.username,
      name: user.avatar.name,
      hairStyle: user.avatar.hairStyle,
      hairColor: user.avatar.hairColor,
      shirtColor: user.avatar.shirtColor,
      skinColor: user.avatar.skinColor,
      outfitStyle: user.avatar.outfitStyle,
      accessory: user.avatar.accessory,
      trail: user.avatar.trail,
      x: pos.x,
      y: pos.y,
      dir: pos.dir,
      state,
      deskId,
      workingAccumMs: 0,
      connected: false,
      lastSeenAt: user.lastSeenAt || now,
      chat: null,
      emote: null
    });
  }

  if (shouldBroadcast) {
    broadcast({
      type: 'db_reloaded',
      initialized: true,
      officeName: getOfficeMeta().name,
      userCount: getRegisteredUserCount(),
      updatedAt: getOfficeMeta().updatedAt,
      worldW: getWorldW(),
      terraceUnlocked: isTerraceUnlocked(),
      company: getCompanyStatus(),
      economy: getEconomySnapshot(),
      layout: getActiveLayout(),
      state: serializeState(now)
    });
  }
}

function loadDbFromDisk(options = {}) {
  const silent = Boolean(options && options.silent);
  if (fs.existsSync(DB_PATH)) {
    try {
      if (!openSqliteAt(DB_PATH)) {
        const msg = `Existing SQLite DB at ${DB_PATH} is missing valid office_meta.`;
        if (!silent) console.error(`[DB] ${msg}`);
        closeSqliteSafely();
        return { status: 'error', error: msg };
      }
      hydrateWorldFromDb(false);
      const accountCount = getRegisteredUserCount();
      const inOfficeCount = players.size;
      if (!silent) {
        console.log(
          `[DB] Loaded SQLite "${getOfficeMeta().name}" (${accountCount} accounts, ${inOfficeCount} in office) from ${DB_PATH}`
        );
      }
      return {
        status: 'loaded',
        officeName: getOfficeMeta().name,
        accountCount,
        inOfficeCount
      };
    } catch (err) {
      if (!silent) console.error(`[DB] Failed to open SQLite DB ${DB_PATH}:`, err.message);
      closeSqliteSafely();
      return { status: 'error', error: err.message };
    }
  }

  // Auto-migrate legacy ./data/office-db.json if present alongside DB_PATH
  const legacyJsonPath = path.join(path.dirname(DB_PATH), 'office-db.json');
  if (fs.existsSync(legacyJsonPath)) {
    try {
      const rawText = fs.readFileSync(legacyJsonPath, 'utf8');
      const parsed = JSON.parse(rawText);
      const validated = validateAndNormalizeJsonBackup(parsed);
      if (validated.ok) {
        fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
        const conn = new DatabaseSync(DB_PATH);
        configureSqlitePragmas(conn);
        createSchema(conn);
        writeNormalizedDataIntoSqlite(conn, validated.data);
        setSqlite(conn);
        setOfficeMeta(readOfficeMeta(conn));
        hydrateWorldFromDb(false);

        const migratedPath = `${legacyJsonPath}.migrated`;
        fs.renameSync(legacyJsonPath, migratedPath);
        const accountCount = getRegisteredUserCount();
        if (!silent) {
          console.log(
            `[DB] Auto-migrated legacy ${legacyJsonPath} -> ${DB_PATH} (${accountCount} accounts) and renamed legacy file to ${path.basename(migratedPath)}`
          );
        }
        return {
          status: 'migrated',
          officeName: getOfficeMeta().name,
          accountCount,
          inOfficeCount: players.size
        };
      } else {
        if (!silent) console.error(`[DB] Legacy JSON at ${legacyJsonPath} failed validation: ${validated.error}`);
      }
    } catch (err) {
      if (!silent) console.error(`[DB] Failed migrating legacy ${legacyJsonPath}:`, err.message);
      closeSqliteSafely();
    }
  }

  if (!silent) {
    console.log(`[DB] No SQLite database found at ${DB_PATH} — awaiting onboarding setup at /`);
  }
  return { status: 'awaiting_onboarding' };
}

function serializeState(now) {
  let meetingCount = 0;
  const playerList = [];

  for (const p of players.values()) {
    // Expire chat & emotes cleanly
    if (p.chat && now >= p.chat.expiresAt) p.chat = null;
    if (p.emote && now >= p.emote.expiresAt) p.emote = null;
    if (isInsideMeetingRoom(p)) meetingCount++;

    playerList.push({
      id: p.id,
      name: p.name,
      hairStyle: p.hairStyle,
      hairColor: p.hairColor,
      shirtColor: p.shirtColor,
      skinColor: p.skinColor,
      outfitStyle: p.outfitStyle || 'tee',
      accessory: p.accessory || 'none',
      trail: p.trail || 'none',
      x: Math.round(p.x * 10) / 10,
      y: Math.round(p.y * 10) / 10,
      dir: p.dir,
      state: p.state,
      deskId: p.deskId,
      chat: p.chat ? { text: p.chat.text, remainingMs: Math.max(0, p.chat.expiresAt - now) } : null,
      emote: p.emote ? { type: p.emote.type, remainingMs: Math.max(0, p.emote.expiresAt - now) } : null
    });
  }

  return {
    type: 'state',
    t: now,
    onlineCount: players.size,
    worldW: getWorldW(),
    terraceUnlocked: isTerraceUnlocked(),
    companyCoins: getCompanyCoins(),
    economy: getEconomySnapshot(),
    activeMealRally: getActiveMealRally(now),
    elevatorOpen: now < elevatorOpenUntil,
    meetingActive: meetingCount >= 2,
    meetingCount,
    players: playerList,
    npcs: [
      {
        id: mochi.id,
        type: mochi.type,
        name: mochi.name,
        x: Math.round(mochi.x * 10) / 10,
        y: Math.round(mochi.y * 10) / 10,
        dir: mochi.dir,
        state: mochi.state
      },
      {
        id: roomba.id,
        type: roomba.type,
        name: roomba.name,
        x: Math.round(roomba.x * 10) / 10,
        y: Math.round(roomba.y * 10) / 10,
        angle: Math.round(roomba.angle * 100) / 100,
        state: roomba.state
      },
      {
        id: coffeeDrone.id,
        type: coffeeDrone.type,
        name: coffeeDrone.name,
        x: Math.round(coffeeDrone.x * 10) / 10,
        y: Math.round(coffeeDrone.y * 10) / 10,
        z: Math.round(coffeeDrone.z * 10) / 10,
        dir: coffeeDrone.dir,
        state: coffeeDrone.state,
        carryingCoffee: coffeeDrone.carryingCoffee
      }
    ],
    planes: planes.map((pl) => ({
      id: pl.id,
      fromId: pl.fromId,
      toId: pl.toId,
      startX: pl.startX,
      startY: pl.startY,
      targetX: pl.targetX,
      targetY: pl.targetY,
      progress: Math.min(1, Math.max(0, (now - pl.createdAt) / pl.duration))
    }))
  };
}

function sendJson(ws, payload) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function broadcast(payload) {
  const data = JSON.stringify(payload);
  for (const client of (wssRef ? wssRef.clients : [])) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(data);
    }
  }
}

module.exports = {
  setWss,
  getDesks: () => DESKS,
  setDesks: (d) => { DESKS = d; },
  getNpcObstacles: () => NPC_OBSTACLES,
  rebuildDynamicObstacles,
  players,
  planes,
  recentEvents,
  playerSockets,
  dirtyPositions,
  npcs,
  nextPlayerId: () => nextPlayerSeq++,
  nextPlaneId: () => nextPlaneSeq++,
  openElevatorUntil: (ts) => { elevatorOpenUntil = Math.max(elevatorOpenUntil, ts); },
  pushEvent,
  updatePlanes,
  isInsideMeetingRoom,
  isDeskOccupied,
  persistSinglePlayerPosition,
  flushDirtyPositions,
  syncUserPositionFromPlayer,
  notifyAccountUpdate,
  notifyEconomyChange,
  broadcastCompanyUpdate,
  broadcastTerraceUnlocked,
  getActiveMealRally,
  triggerMealRally,
  joinMealRally,
  adminDeleteUser,
  standUpPlayersAtDesk,
  standUpAllSeatedPlayers,
  applyLayoutAction,
  tickDeskWorkRewards,
  hydrateWorldFromDb,
  loadDbFromDisk,
  serializeState,
  sendJson,
  broadcast,
};
