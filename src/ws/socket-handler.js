const { WebSocket } = require('ws');
const {
  WORLD_W,
  WORLD_H,
  TICK_MS,
  JOIN_URL,
  VALID_DIRS,
  VALID_STATES,
  VALID_EMOTES,
} = require('../config/constants');
const { findDeskById } = require('../config/layout-helpers');
const {
  getSqlite,
  getOfficeMeta,
  isDbInitialized,
  runInTransaction,
  touchOfficeUpdatedAt,
  getWorldW,
  isTerraceUnlocked,
  isUserUnlimited,
  getUserInventory,
  getOwnedItemIdSet,
  getUserByUsername,
  getRegisteredUserCount,
  verifySessionToken,
  getActiveLayout,
  sanitizeAvatar,
  sanitizePosition,
} = require('../db/store');
const {
  syncInventoryEquippedFlags,
  getEconomySnapshot,
  getCompanyStatus,
} = require('../db/economy');

function attachWebSocketHandlers(wss, world) {
  const {
    sendJson,
    broadcast,
    serializeState,
    pushEvent,
    syncUserPositionFromPlayer,
    persistSinglePlayerPosition,
    notifyAccountUpdate,
    applyLayoutAction,
    updatePlanes,
    tickDeskWorkRewards,
    isDeskOccupied,
    dirtyPositions,
    getActiveMealRally,
    joinMealRally,
  } = world;

wss.on('connection', (ws) => {
  ws.isAlive = true;
  ws.playerId = null;
  ws.isSpectator = false;
  ws.lastPlaneAt = 0;

  ws.on('pong', () => {
    ws.isAlive = true;
  });

  // Immediately deliver recent ticker, layout, office status, economy & current snapshot
  sendJson(ws, {
    type: 'init',
    joinUrl: JOIN_URL,
    initialized: isDbInitialized(),
    officeName: getOfficeMeta() ? getOfficeMeta().name : 'Office Pixel World',
    userCount: getRegisteredUserCount(),
    worldW: getWorldW(),
    terraceUnlocked: isTerraceUnlocked(),
    economy: getEconomySnapshot(),
    company: getCompanyStatus(),
    activeMealRally: getActiveMealRally(Date.now()),
    layout: getActiveLayout(),
    recentEvents: world.recentEvents.filter((e) => !e.silent),
    state: serializeState(Date.now())
  });

  ws.on('message', (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw.toString());
    } catch {
      return;
    }
    if (!msg || typeof msg.type !== 'string') return;

    const now = Date.now();

    if (msg.type === 'ping') {
      sendJson(ws, { type: 'pong', t: now });
      return;
    }

    if (msg.type === 'spectate') {
      ws.isSpectator = true;
      return;
    }

    if (msg.type === 'join') {
      if (!isDbInitialized()) {
        sendJson(ws, {
          type: 'auth_error',
          code: 'DB_UNINITIALIZED',
          error: 'Office is not initialized yet. Ask the TV host to set up the office first.'
        });
        return;
      }

      const user = verifySessionToken(msg.token);
      if (!user) {
        sendJson(ws, {
          type: 'auth_error',
          code: 'UNAUTHORIZED',
          error: 'Please log in with your coworker account to enter the office.'
        });
        return;
      }

      const id = user.username;
      const existingLive = world.players.get(id);
      const wasInOffice = !!existingLive;
      const wasDisconnected = wasInOffice && existingLive.connected === false;

      // Update avatar if explicitly sent by client (enforcing server-authoritative ownership)
      let avatarChanged = false;
      if (msg.avatar && typeof msg.avatar === 'object') {
        const ownedSet = new Set((user.inventory || []).map((i) => i.itemId));
        user.avatar = sanitizeAvatar(msg.avatar, user.username, ownedSet);
        avatarChanged = true;
      }

      // Transfer socket ownership cleanly when logging in from another device/tab
      const prevWs = world.playerSockets.get(id);
      if (prevWs && prevWs !== ws) {
        prevWs.playerId = null;
        sendJson(prevWs, {
          type: 'session_taken',
          message: 'Your account connected from another device or tab.'
        });
      }

      let x;
      let y;
      let dir;
      let state;
      let deskId;
      let resumed = false;

      if (existingLive) {
        x = existingLive.x;
        y = existingLive.y;
        dir = existingLive.dir;
        state = existingLive.state;
        deskId = existingLive.deskId;
        resumed = true;
      } else if (user.position) {
        const saved = sanitizePosition(user.position, world.getDesks());
        x = saved.x;
        y = saved.y;
        dir = saved.dir;
        state = saved.state;
        deskId = saved.deskId;
        if (state === 'working' && isDeskOccupied(deskId, id)) {
          state = 'idle';
          deskId = -1;
        }
        resumed = true;
      } else {
        x = 168 + (Math.random() - 0.5) * 34;
        y = 440 + (Math.random() - 0.5) * 44;
        dir = 'right';
        state = 'idle';
        deskId = -1;
        resumed = false;
      }

      const player = {
        id,
        username: id,
        name: user.avatar.name,
        hairStyle: user.avatar.hairStyle,
        hairColor: user.avatar.hairColor,
        shirtColor: user.avatar.shirtColor,
        skinColor: user.avatar.skinColor,
        outfitStyle: user.avatar.outfitStyle || 'tee',
        accessory: user.avatar.accessory || 'none',
        trail: user.avatar.trail || 'none',
        x,
        y,
        dir,
        state,
        deskId,
        workingAccumMs: 0,
        connected: true,
        lastSeenAt: now,
        chat: existingLive ? existingLive.chat : null,
        emote: existingLive ? existingLive.emote : null
      };

      world.players.set(id, player);
      world.playerSockets.set(id, ws);
      ws.playerId = id;

      // Persist join state & avatar immediately in SQLite
      try {
        runInTransaction(getSqlite(), () => {
          const settledState = state === 'walk' ? 'idle' : state;
          const persistedDesk = settledState === 'working' ? deskId : -1;
          if (avatarChanged) {
            getSqlite()
              .prepare(`
                UPDATE users
                SET avatar_json = ?, x = ?, y = ?, dir = ?, state = ?, desk_id = ?, in_office = 1, last_seen_at = ?
                WHERE username = ?
              `)
              .run(
                JSON.stringify(user.avatar),
                Math.round(x * 10) / 10,
                Math.round(y * 10) / 10,
                dir,
                settledState,
                persistedDesk,
                now,
                id
              );
            syncInventoryEquippedFlags(getSqlite(), id, user.avatar);
          } else {
            getSqlite()
              .prepare(`
                UPDATE users
                SET x = ?, y = ?, dir = ?, state = ?, desk_id = ?, in_office = 1, last_seen_at = ?
                WHERE username = ?
              `)
              .run(
                Math.round(x * 10) / 10,
                Math.round(y * 10) / 10,
                dir,
                settledState,
                persistedDesk,
                now,
                id
              );
          }
          touchOfficeUpdatedAt(getSqlite(), now);
        });
        dirtyPositions.delete(id);
      } catch (err) {
        console.error('[DB] Join persistence failed:', err.message);
      }

      sendJson(ws, {
        type: 'welcome',
        id,
        username: id,
        player,
        coins: user.coins,
        unlimitedMode: isUserUnlimited(id),
        inventory: [...(user.inventory || [])],
        resumed,
        officeName: getOfficeMeta().name,
        worldW: getWorldW(),
        terraceUnlocked: isTerraceUnlocked(),
        economy: getEconomySnapshot(),
        company: getCompanyStatus(),
        activeMealRally: getActiveMealRally(now),
        layout: getActiveLayout(),
        joinUrl: JOIN_URL
      });

      if (!resumed && !msg.silentRejoin) {
        world.openElevatorUntil(now + 2600);
        pushEvent('join', `${player.name} arrived on the elevator!`, { playerId: id });
      } else if ((wasDisconnected || !wasInOffice) && !msg.silentRejoin) {
        pushEvent('rejoin', `${player.name} is back in the office!`, { playerId: id });
      }
      return;
    }

    if (msg.type === 'leave') {
      if (ws.playerId && world.players.has(ws.playerId)) {
        const id = ws.playerId;
        const leaving = world.players.get(id);
        persistSinglePlayerPosition(leaving, false);
        touchOfficeUpdatedAt(getSqlite(), now);
        world.players.delete(id);
        if (world.playerSockets.get(id) === ws) {
          world.playerSockets.delete(id);
        }
        ws.playerId = null;
        pushEvent('leave', `${leaving.name} clocked out of the office.`);
        sendJson(ws, { type: 'left' });
      }
      return;
    }

    // All subsequent commands require an authenticated, joined coworker
    const player = ws.playerId ? world.players.get(ws.playerId) : null;
    if (!player) return;

    if (msg.type === 'update_avatar') {
      if (!isDbInitialized()) return;
      const ownedSet = getOwnedItemIdSet(player.id);
      const newAvatar = sanitizeAvatar(msg.avatar || msg, player.id, ownedSet);

      player.name = newAvatar.name;
      player.hairStyle = newAvatar.hairStyle;
      player.hairColor = newAvatar.hairColor;
      player.shirtColor = newAvatar.shirtColor;
      player.skinColor = newAvatar.skinColor;
      player.outfitStyle = newAvatar.outfitStyle;
      player.accessory = newAvatar.accessory;
      player.trail = newAvatar.trail;

      try {
        runInTransaction(getSqlite(), () => {
          getSqlite()
            .prepare('UPDATE users SET avatar_json = ?, last_seen_at = ? WHERE username = ?')
            .run(JSON.stringify(newAvatar), now, player.id);
          syncInventoryEquippedFlags(getSqlite(), player.id, newAvatar);
          touchOfficeUpdatedAt(getSqlite(), now);
        });
      } catch (err) {
        console.error('[DB] Avatar update failed:', err.message);
      }

      notifyAccountUpdate(player.id);
      return;
    }

    if (msg.type === 'layout_action') {
      if (!isDbInitialized()) return;
      const outcome = applyLayoutAction(player.name || player.id, msg, msg.adminPin || '', player.username || player.id);
      if (!outcome.ok) {
        sendJson(ws, { type: 'layout_error', error: outcome.error });
      }
      return;
    }

    if (msg.type === 'move') {
      const worldW = getWorldW();
      if (Number.isFinite(msg.x)) {
        player.x = Math.max(30, Math.min(worldW - 30, msg.x));
      }
      if (Number.isFinite(msg.y)) {
        player.y = Math.max(98, Math.min(WORLD_H - 30, msg.y));
      }
      if (VALID_DIRS.has(msg.dir)) player.dir = msg.dir;
      if (VALID_STATES.has(msg.state)) player.state = msg.state;
      player.deskId =
        player.state === 'working' && Number.isInteger(msg.deskId) && findDeskById(msg.deskId, world.getDesks())
          ? msg.deskId
          : -1;
      syncUserPositionFromPlayer(player, false);
      return;
    }

    if (msg.type === 'join_meal_rally') {
      const rallyId = typeof msg.rallyId === 'string' ? msg.rallyId.trim() : null;
      joinMealRally({ avatar: { name: player.name }, name: player.name }, rallyId);
      return;
    }

    if (msg.type === 'chat') {
      if (typeof msg.text !== 'string') return;
      const text = msg.text.replace(/[\r\n\t]+/g, ' ').trim().slice(0, 100);
      if (!text) return;
      player.chat = {
        text,
        expiresAt: now + 6000 // exact 6-second speech bubble
      };
      pushEvent('chat', `${player.name}: "${text.slice(0, 46)}${text.length > 46 ? '…' : ''}"`, {
        playerId: player.id
      });
      return;
    }

    if (msg.type === 'emote') {
      if (msg.emote === 'pet_cat') {
        world.npcs.mochi.state = 'run_to_player';
        world.npcs.mochi.targetPlayerId = player.id;
        player.emote = { type: 'heart', expiresAt: now + 3000 };
        pushEvent('call_cat', `${player.name} called mqtt Broker over!`, { playerId: player.id });
        return;
      }
      if (!VALID_EMOTES.has(msg.emote)) return;
      player.emote = {
        type: msg.emote,
        expiresAt: now + 3500
      };
      if (msg.emote === 'coffee') {
        pushEvent('emote', `${player.name} is craving coffee!`, { playerId: player.id });
      } else if (msg.emote === 'wave') {
        pushEvent('emote', `${player.name} waved hello!`, { playerId: player.id });
      }
      return;
    }

    if (msg.type === 'pet_cat') {
      world.npcs.mochi.state = 'run_to_player';
      world.npcs.mochi.targetPlayerId = player.id;
      player.emote = { type: 'heart', expiresAt: now + 3000 };
      pushEvent('call_cat', `${player.name} called mqtt Broker over!`, { playerId: player.id });
      return;
    }

    if (msg.type === 'throw_plane') {
      if (now - ws.lastPlaneAt < 500) return;
      ws.lastPlaneAt = now;

      let targetX;
      let targetY;
      let toId = null;
      let toName = 'mqtt Broker';

      if (msg.targetId && world.players.has(msg.targetId) && msg.targetId !== player.id) {
        const target = world.players.get(msg.targetId);
        targetX = target.x;
        targetY = target.y - 16;
        toId = target.id;
        toName = target.name;
      } else if (msg.targetId === 'mochi') {
        targetX = world.npcs.mochi.x;
        targetY = world.npcs.mochi.y;
        toId = 'mochi';
        toName = 'mqtt Broker';
      } else {
        // Fallback: pick another online player, or toss toward mqtt Broker
        const others = [...world.players.values()].filter((p) => p.id !== player.id);
        if (others.length > 0) {
          const target = others[Math.floor(Math.random() * others.length)];
          targetX = target.x;
          targetY = target.y - 16;
          toId = target.id;
          toName = target.name;
        } else {
          targetX = world.npcs.mochi.x;
          targetY = world.npcs.mochi.y;
          toId = 'mochi';
          toName = 'mqtt Broker';
        }
      }

      const dist = Math.hypot(targetX - player.x, targetY - player.y);
      const duration = Math.max(700, Math.min(1800, dist * 1.45));

      const plane = {
        id: `pl_${world.nextPlaneId()}`,
        fromId: player.id,
        fromName: player.name,
        toId,
        toName,
        startX: player.x,
        startY: player.y - 20,
        targetX,
        targetY,
        createdAt: now,
        duration,
        impacted: false
      };
      world.planes.push(plane);

      pushEvent('plane', `${player.name} threw a paper airplane at ${toName}!`, {
        fromId: player.id,
        toId
      });
    }
  });

  ws.on('close', () => {
    // Keep the coworker's pixel avatar right where they left it on TV mode & persist immediately
    if (ws.playerId && world.players.has(ws.playerId)) {
      if (world.playerSockets.get(ws.playerId) === ws) {
        world.playerSockets.delete(ws.playerId);
        const p = world.players.get(ws.playerId);
        p.connected = false;
        p.lastSeenAt = Date.now();
        if (p.state === 'walk') {
          p.state = 'idle';
        }
        persistSinglePlayerPosition(p, true);
      }
    }
  });
});

// Clean up silently dropped connections (e.g. mobile sleep)
const heartbeatInterval = setInterval(() => {
  for (const ws of wss.clients) {
    if (ws.isAlive === false) {
      ws.terminate();
      continue;
    }
    ws.isAlive = false;
    ws.ping();
  }
}, 15000);
if (typeof heartbeatInterval.unref === 'function') heartbeatInterval.unref();

// 20Hz Simulation & World State Broadcast Loop
let lastTick = Date.now();
const simInterval = setInterval(() => {
  const now = Date.now();
  const dt = Math.min(0.15, (now - lastTick) / 1000);
  lastTick = now;

  world.npcs.updateMochi(dt, now);
  world.npcs.updateRoomba(dt);
  world.npcs.updateCoffeeDrone(dt, now);
  updatePlanes(now);
  tickDeskWorkRewards(dt * 1000, now);

  if (wss.clients.size > 0) {
    broadcast(serializeState(now));
  }
}, TICK_MS);
if (typeof simInterval.unref === 'function') simInterval.unref();

wss.on('close', () => {
  clearInterval(heartbeatInterval);
  clearInterval(simInterval);
});

  return { heartbeatInterval, simInterval };
}

module.exports = { attachWebSocketHandlers };
