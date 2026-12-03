'use strict';

const http = require('http');
const os = require('os');
const path = require('path');
const express = require('express');
const { WebSocketServer, WebSocket } = require('ws');

const PORT = parseInt(process.env.PORT, 10) || 3000;
const TICK_MS = 50; // 20Hz simulation & broadcast rate
const WORLD_W = 1600;
const WORLD_H = 900;

// Allowed avatar options (sanitized server-side)
const VALID_HAIR_STYLES = new Set(['short', 'spiky', 'bob', 'ponytail', 'curly']);
const VALID_ACCESSORIES = new Set(['none', 'glasses', 'headphones', 'cat_ears', 'cap']);
const VALID_DIRS = new Set(['up', 'down', 'left', 'right']);
const VALID_STATES = new Set(['idle', 'walk', 'working', 'drinking_coffee', 'playing']);
const VALID_EMOTES = new Set(['wave', 'heart', 'coffee']);

// Canonical 16 desk positions (matched identically in public/game-world.js)
const DESKS = (() => {
  const list = [];
  const cols = [340, 472, 724, 856];
  const rows = [
    { deskY: 214, chairY: 196, sitDir: 'down' },
    { deskY: 276, chairY: 350, sitDir: 'up' },
    { deskY: 546, chairY: 528, sitDir: 'down' },
    { deskY: 608, chairY: 682, sitDir: 'up' }
  ];
  let id = 0;
  for (const r of rows) {
    for (const x of cols) {
      list.push({
        id: id++,
        x,
        y: r.deskY,
        w: 124,
        h: 52,
        centerX: x + 62,
        centerY: r.deskY + 26,
        chairX: x + 62,
        chairY: r.chairY,
        sitDir: r.sitDir
      });
    }
  }
  return list;
})();

// Simplified solid obstacle blocks so Mochi never walks through desks or glass walls
const NPC_OBSTACLES = [
  { x: 10, y: 365, w: 114, h: 150 },
  { x: 46, y: 114, w: 78, h: 42 },
  { x: 340, y: 214, w: 256, h: 114 },
  { x: 724, y: 214, w: 256, h: 114 },
  { x: 340, y: 546, w: 256, h: 114 },
  { x: 724, y: 546, w: 256, h: 114 },
  { x: 1155, y: 94, w: 305, h: 62 },
  { x: 1472, y: 94, w: 74, h: 66 },
  { x: 1368, y: 244, w: 150, h: 48 },
  { x: 1380, y: 316, w: 100, h: 46 },
  { x: 1502, y: 302, w: 48, h: 104 },
  { x: 1168, y: 302, w: 66, h: 52 },
  { x: 1110, y: 472, w: 466, h: 16 },
  { x: 1110, y: 472, w: 14, h: 142 },
  { x: 1110, y: 734, w: 14, h: 142 },
  { x: 1248, y: 618, w: 214, h: 118 },
  { x: 82, y: 632, w: 136, h: 82 },
  { x: 34, y: 746, w: 44, h: 92 },
  { x: 94, y: 804, w: 60, h: 54 }
];

// Detect best local LAN IPv4 address when PUBLIC_URL is not provided
function detectLanIp() {
  const interfaces = os.networkInterfaces();
  const candidates = [];

  for (const [name, addrs] of Object.entries(interfaces)) {
    if (!addrs) continue;
    for (const addr of addrs) {
      if (addr.family !== 'IPv4' || addr.internal) continue;
      let score = 0;
      const lower = name.toLowerCase();
      // Prefer typical private LAN subnets
      if (addr.address.startsWith('192.168.')) score += 50;
      else if (addr.address.startsWith('10.')) score += 40;
      else if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(addr.address)) score += 30;
      else score += 10;

      // Prefer primary Ethernet / Wi-Fi NICs over virtual adapters
      if (/^(en0|eth0|wlan0|wi-fi|wifi|ethernet)/.test(lower)) score += 25;
      if (/(docker|veth|br-|utun|tun|tap|lo|vmnet|vbox|tailscale|wg)/.test(lower)) score -= 40;

      candidates.push({ address: addr.address, name, score });
    }
  }

  candidates.sort((a, b) => b.score - a.score);
  return candidates.length > 0 ? candidates[0].address : 'localhost';
}

function getJoinUrl() {
  if (process.env.PUBLIC_URL && process.env.PUBLIC_URL.trim()) {
    return process.env.PUBLIC_URL.trim().replace(/\/+$/, '');
  }
  const ip = detectLanIp();
  return `http://${ip}:${PORT}`;
}

const JOIN_URL = getJoinUrl();

// Express App & Static Hosting
const app = express();
const publicDir = path.join(__dirname, 'public');

app.use(express.static(publicDir));

app.get('/', (req, res) => {
  res.sendFile(path.join(publicDir, 'index.html'));
});

app.get('/tv', (req, res) => {
  res.sendFile(path.join(publicDir, 'tv.html'));
});

app.get('/api/config', (req, res) => {
  res.json({
    joinUrl: JOIN_URL,
    onlineCount: players.size,
    serverTime: Date.now()
  });
});

const server = http.createServer(app);
const wss = new WebSocketServer({ server });

// ---- World State ----
let nextPlayerSeq = 1;
let nextPlaneSeq = 1;
let nextEventSeq = 1;

const players = new Map(); // id -> player object
const planes = []; // active paper airplanes
const recentEvents = []; // last 8 ticker events
let elevatorOpenUntil = 0;

function pushEvent(kind, text, extra = {}) {
  const evt = {
    id: nextEventSeq++,
    kind,
    text,
    ts: Date.now(),
    ...extra
  };
  recentEvents.unshift(evt);
  if (recentEvents.length > 8) recentEvents.length = 8;
  broadcast({ type: 'event', event: evt });
}

// ---- Autonomous NPCs ----
// 1. Mochi (Orange Office Cat)
const MOCHI_WAYPOINTS = [
  { x: 200, y: 440, rug: true },   // 0: Lobby rug
  { x: 295, y: 440, rug: false },  // 1: West main intersection
  { x: 295, y: 148, rug: false },  // 2: NW aisle
  { x: 660, y: 148, rug: false },  // 3: North center aisle
  { x: 1045, y: 148, rug: false }, // 4: NE aisle
  { x: 660, y: 440, rug: false },  // 5: Center crossroads
  { x: 1045, y: 440, rug: false }, // 6: East crossroads
  { x: 1270, y: 390, rug: false }, // 7: Breakroom entrance
  { x: 1338, y: 378, rug: true },  // 8: Breakroom lounge rug
  { x: 1245, y: 215, rug: false }, // 9: Near coffee bar
  { x: 295, y: 775, rug: false },  // 10: SW aisle (near arcade)
  { x: 660, y: 795, rug: true },   // 11: South center nap rug
  { x: 1045, y: 775, rug: false }, // 12: SE aisle
  { x: 1045, y: 672, rug: false }, // 13: Meeting room doorway
  { x: 1185, y: 672, rug: false }  // 14: Inside meeting room
];

const MOCHI_EDGES = {
  0: [1],
  1: [0, 2, 5, 10],
  2: [1, 3],
  3: [2, 4, 5],
  4: [3, 6],
  5: [1, 3, 6, 11],
  6: [4, 5, 7, 13],
  7: [6, 8, 9],
  8: [7],
  9: [7],
  10: [1, 11],
  11: [5, 10, 12],
  12: [11, 13],
  13: [6, 12, 14],
  14: [13]
};

const mochi = {
  id: 'mochi',
  type: 'cat',
  name: 'Mochi',
  x: 660,
  y: 795,
  dir: 'right',
  state: 'nap', // 'walk' | 'nap' | 'run_to_player' | 'purr'
  currentNode: 11,
  targetNode: 11,
  targetPlayerId: null,
  stateUntil: Date.now() + 4500,
  speed: 62
};

// 2. Roomba Bot (Smooth Hallway Patrol)
const ROOMBA_PATH = [
  { x: 295, y: 148 },
  { x: 1045, y: 148 },
  { x: 1045, y: 440 },
  { x: 1270, y: 440 },
  { x: 1045, y: 440 },
  { x: 1045, y: 775 },
  { x: 295, y: 775 },
  { x: 295, y: 440 },
  { x: 660, y: 440 },
  { x: 660, y: 148 },
  { x: 660, y: 440 },
  { x: 295, y: 440 }
];

const roomba = {
  id: 'roomba',
  type: 'roomba',
  name: 'Roomba Bot',
  x: 295,
  y: 148,
  angle: 0,
  pathIdx: 1,
  state: 'patrol',
  speed: 58
};

// 3. Coffee Drone (Delivers coffee from breakroom to desks)
const COFFEE_BAR_POS = { x: 1248, y: 138 };
const coffeeDrone = {
  id: 'coffee_drone',
  type: 'drone',
  name: 'Coffee Drone',
  x: COFFEE_BAR_POS.x,
  y: COFFEE_BAR_POS.y,
  z: 28,
  dir: 'down',
  state: 'brewing', // 'brewing' | 'delivering' | 'dropping' | 'returning'
  carryingCoffee: false,
  targetDeskId: 0,
  targetX: COFFEE_BAR_POS.x,
  targetY: COFFEE_BAR_POS.y,
  stateUntil: Date.now() + 3500,
  speed: 135
};

function hitsObstacle(x, y, radius = 10) {
  if (x < 34 || x > WORLD_W - 34 || y < 102 || y > WORLD_H - 34) return true;
  for (const r of NPC_OBSTACLES) {
    if (
      x + radius > r.x &&
      x - radius < r.x + r.w &&
      y + radius > r.y &&
      y - radius < r.y + r.h
    ) {
      return true;
    }
  }
  return false;
}

function nearestMochiNode(x, y) {
  let best = 0;
  let bestDist = Infinity;
  for (let i = 0; i < MOCHI_WAYPOINTS.length; i++) {
    const dx = MOCHI_WAYPOINTS[i].x - x;
    const dy = MOCHI_WAYPOINTS[i].y - y;
    const d = dx * dx + dy * dy;
    if (d < bestDist) {
      bestDist = d;
      best = i;
    }
  }
  return best;
}

function updateMochi(dt, now) {
  if (mochi.state === 'run_to_player') {
    const target = players.get(mochi.targetPlayerId);
    if (!target) {
      mochi.state = 'walk';
      mochi.currentNode = nearestMochiNode(mochi.x, mochi.y);
      mochi.targetNode = mochi.currentNode;
      return;
    }

    const dx = target.x - mochi.x;
    const dy = target.y - mochi.y;
    const dist = Math.hypot(dx, dy);

    if (dist < 34) {
      mochi.state = 'purr';
      mochi.stateUntil = now + 4200;
      mochi.dir = Math.abs(dx) > Math.abs(dy) ? (dx >= 0 ? 'right' : 'left') : (dy >= 0 ? 'down' : 'up');
      pushEvent('pet', `${target.name} petted Mochi the office cat!`, { x: mochi.x, y: mochi.y });
      return;
    }

    const step = 148 * dt;
    const vx = (dx / dist) * Math.min(step, dist);
    const vy = (dy / dist) * Math.min(step, dist);

    // Axis-separated sliding collision so Mochi scoots cleanly around desk edges
    let moved = false;
    if (!hitsObstacle(mochi.x + vx, mochi.y, 10)) {
      mochi.x += vx;
      moved = true;
    }
    if (!hitsObstacle(mochi.x, mochi.y + vy, 10)) {
      mochi.y += vy;
      moved = true;
    }
    // If cornered against a desk island, steer around along the clearer perpendicular axis
    if (!moved) {
      const nudgeX = dx >= 0 ? step : -step;
      const nudgeY = dy >= 0 ? step : -step;
      if (!hitsObstacle(mochi.x, mochi.y + nudgeY, 10)) mochi.y += nudgeY;
      else if (!hitsObstacle(mochi.x, mochi.y - nudgeY, 10)) mochi.y -= nudgeY;
      else if (!hitsObstacle(mochi.x + nudgeX, mochi.y, 10)) mochi.x += nudgeX;
      else if (!hitsObstacle(mochi.x - nudgeX, mochi.y, 10)) mochi.x -= nudgeX;
    }

    mochi.dir = Math.abs(dx) > Math.abs(dy) ? (dx >= 0 ? 'right' : 'left') : (dy >= 0 ? 'down' : 'up');
    return;
  }

  if (mochi.state === 'purr') {
    if (now >= mochi.stateUntil) {
      mochi.state = 'walk';
      mochi.targetPlayerId = null;
      mochi.currentNode = nearestMochiNode(mochi.x, mochi.y);
      const neighbors = MOCHI_EDGES[mochi.currentNode] || [5];
      mochi.targetNode = neighbors[Math.floor(Math.random() * neighbors.length)];
    }
    return;
  }

  if (mochi.state === 'nap') {
    if (now >= mochi.stateUntil) {
      mochi.state = 'walk';
      const neighbors = MOCHI_EDGES[mochi.currentNode] || [5];
      mochi.targetNode = neighbors[Math.floor(Math.random() * neighbors.length)];
    }
    return;
  }

  // Walking between corridor waypoints
  const wp = MOCHI_WAYPOINTS[mochi.targetNode];
  const dx = wp.x - mochi.x;
  const dy = wp.y - mochi.y;
  const dist = Math.hypot(dx, dy);

  if (dist < 6) {
    mochi.x = wp.x;
    mochi.y = wp.y;
    mochi.currentNode = mochi.targetNode;

    // Chance to curl up and nap when reaching a rug
    if (wp.rug && Math.random() < 0.72) {
      mochi.state = 'nap';
      mochi.stateUntil = now + 7000 + Math.random() * 8000;
      return;
    }

    // Small pause or pick next adjacent node
    const neighbors = MOCHI_EDGES[mochi.currentNode] || [5];
    mochi.targetNode = neighbors[Math.floor(Math.random() * neighbors.length)];
    return;
  }

  const step = mochi.speed * dt;
  mochi.x += (dx / dist) * Math.min(step, dist);
  mochi.y += (dy / dist) * Math.min(step, dist);
  mochi.dir = Math.abs(dx) > Math.abs(dy) ? (dx >= 0 ? 'right' : 'left') : (dy >= 0 ? 'down' : 'up');
}

function updateRoomba(dt) {
  const wp = ROOMBA_PATH[roomba.pathIdx];
  const dx = wp.x - roomba.x;
  const dy = wp.y - roomba.y;
  const dist = Math.hypot(dx, dy);

  if (dist < 5) {
    roomba.x = wp.x;
    roomba.y = wp.y;
    roomba.pathIdx = (roomba.pathIdx + 1) % ROOMBA_PATH.length;
    return;
  }

  const step = roomba.speed * dt;
  roomba.x += (dx / dist) * Math.min(step, dist);
  roomba.y += (dy / dist) * Math.min(step, dist);
  roomba.angle = Math.atan2(dy, dx);
}

function pickCoffeeDesk() {
  // Prefer a desk where someone is currently working
  const occupiedDeskIds = [];
  for (const p of players.values()) {
    if (p.state === 'working' && Number.isInteger(p.deskId) && p.deskId >= 0 && p.deskId < DESKS.length) {
      occupiedDeskIds.push(p.deskId);
    }
  }
  if (occupiedDeskIds.length > 0 && Math.random() < 0.8) {
    return DESKS[occupiedDeskIds[Math.floor(Math.random() * occupiedDeskIds.length)]];
  }
  return DESKS[Math.floor(Math.random() * DESKS.length)];
}

function updateCoffeeDrone(dt, now) {
  if (coffeeDrone.state === 'brewing') {
    coffeeDrone.z = 22 + Math.sin(now * 0.006) * 3;
    if (now >= coffeeDrone.stateUntil) {
      const desk = pickCoffeeDesk();
      coffeeDrone.targetDeskId = desk.id;
      coffeeDrone.targetX = desk.centerX;
      coffeeDrone.targetY = desk.centerY;
      coffeeDrone.carryingCoffee = true;
      coffeeDrone.state = 'delivering';
    }
    return;
  }

  if (coffeeDrone.state === 'dropping') {
    coffeeDrone.z = 16 + Math.sin(now * 0.01) * 2;
    if (now >= coffeeDrone.stateUntil) {
      coffeeDrone.carryingCoffee = false;
      coffeeDrone.targetX = COFFEE_BAR_POS.x;
      coffeeDrone.targetY = COFFEE_BAR_POS.y;
      coffeeDrone.state = 'returning';
    }
    return;
  }

  // Flying smoothly toward targetX, targetY
  const dx = coffeeDrone.targetX - coffeeDrone.x;
  const dy = coffeeDrone.targetY - coffeeDrone.y;
  const dist = Math.hypot(dx, dy);
  coffeeDrone.z = 32 + Math.sin(now * 0.008) * 3;

  if (dist < 6) {
    coffeeDrone.x = coffeeDrone.targetX;
    coffeeDrone.y = coffeeDrone.targetY;
    if (coffeeDrone.state === 'delivering') {
      coffeeDrone.state = 'dropping';
      coffeeDrone.stateUntil = now + 2200;
      pushEvent('coffee_delivery', `Coffee Drone delivered fresh espresso to Desk #${coffeeDrone.targetDeskId + 1}!`, {
        x: coffeeDrone.x,
        y: coffeeDrone.y
      });
    } else {
      coffeeDrone.state = 'brewing';
      coffeeDrone.stateUntil = now + 5000 + Math.random() * 4000;
    }
    return;
  }

  const step = coffeeDrone.speed * dt;
  coffeeDrone.x += (dx / dist) * Math.min(step, dist);
  coffeeDrone.y += (dy / dist) * Math.min(step, dist);
  coffeeDrone.dir = dx >= 0 ? 'right' : 'left';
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

function isDeskOccupied(deskId, excludePlayerId) {
  if (!Number.isInteger(deskId) || deskId < 0 || deskId >= DESKS.length) return false;
  for (const p of players.values()) {
    if (p.id !== excludePlayerId && p.state === 'working' && p.deskId === deskId) {
      return true;
    }
  }
  return false;
}

// Tracks currently connected WebSocket per persistent player ID
const playerSockets = new Map();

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
      accessory: p.accessory,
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
  for (const client of wss.clients) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(data);
    }
  }
}

// ---- WebSocket Handling ----
wss.on('connection', (ws) => {
  ws.isAlive = true;
  ws.playerId = null;
  ws.isSpectator = false;
  ws.lastPlaneAt = 0;

  ws.on('pong', () => {
    ws.isAlive = true;
  });

  // Immediately deliver recent ticker & current snapshot
  sendJson(ws, {
    type: 'init',
    joinUrl: JOIN_URL,
    recentEvents: recentEvents.filter((e) => !e.silent),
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
      const requestedId = sanitizeClientId(msg.clientId);
      const id =
        ws.playerId && players.has(ws.playerId)
          ? ws.playerId
          : requestedId || `p_${nextPlayerSeq++}`;
      const existing = players.get(id);
      const wasExisting = !!existing;
      const wasDisconnected = wasExisting && existing.connected === false;

      // Transfer socket ownership cleanly if reconnecting from a new tab/browser session
      const prevWs = playerSockets.get(id);
      if (prevWs && prevWs !== ws) {
        prevWs.playerId = null;
      }

      let x;
      let y;
      let dir;
      let state;
      let deskId;
      let resumedFromLocal = false;

      if (existing) {
        // Always continue at the exact place where they stayed in the office
        x = existing.x;
        y = existing.y;
        dir = existing.dir;
        state = existing.state;
        deskId = existing.deskId;
      } else if (
        msg.resumePos &&
        Number.isFinite(msg.resumePos.x) &&
        Number.isFinite(msg.resumePos.y)
      ) {
        // Fallback if server restarted while they were away: restore saved spot
        x = Math.max(40, Math.min(WORLD_W - 40, msg.resumePos.x));
        y = Math.max(100, Math.min(WORLD_H - 40, msg.resumePos.y));
        dir = VALID_DIRS.has(msg.resumePos.dir) ? msg.resumePos.dir : 'down';
        let savedState = VALID_STATES.has(msg.resumePos.state) ? msg.resumePos.state : 'idle';
        if (savedState === 'walk') savedState = 'idle';
        let savedDeskId = Number.isInteger(msg.resumePos.deskId) ? msg.resumePos.deskId : -1;
        if (savedState === 'working' && isDeskOccupied(savedDeskId, id)) {
          savedState = 'idle';
          savedDeskId = -1;
        }
        state = savedState;
        deskId = savedDeskId;
        resumedFromLocal = true;
      } else {
        x =
          Number.isFinite(msg.x) && msg.x >= 40 && msg.x <= WORLD_W - 40
            ? msg.x
            : 168 + (Math.random() - 0.5) * 34;
        y =
          Number.isFinite(msg.y) && msg.y >= 100 && msg.y <= WORLD_H - 40
            ? msg.y
            : 440 + (Math.random() - 0.5) * 44;
        dir = VALID_DIRS.has(msg.dir) ? msg.dir : 'right';
        state = VALID_STATES.has(msg.state) ? msg.state : 'idle';
        deskId = Number.isInteger(msg.deskId) ? msg.deskId : -1;
      }

      const player = {
        id,
        name: sanitizeName(msg.name),
        hairStyle: VALID_HAIR_STYLES.has(msg.hairStyle) ? msg.hairStyle : 'short',
        hairColor: sanitizeColor(msg.hairColor, '#2b1d14'),
        shirtColor: sanitizeColor(msg.shirtColor, '#3b7dd8'),
        skinColor: sanitizeColor(msg.skinColor, '#f4c7a1'),
        accessory: VALID_ACCESSORIES.has(msg.accessory) ? msg.accessory : 'none',
        x,
        y,
        dir,
        state,
        deskId,
        connected: true,
        lastSeenAt: now,
        chat: existing ? existing.chat : null,
        emote: existing ? existing.emote : null
      };

      players.set(id, player);
      playerSockets.set(id, ws);
      ws.playerId = id;

      sendJson(ws, {
        type: 'welcome',
        id,
        player,
        resumed: wasExisting || resumedFromLocal,
        joinUrl: JOIN_URL
      });

      if (!wasExisting && !resumedFromLocal && !msg.silentRejoin) {
        elevatorOpenUntil = now + 2600;
        pushEvent('join', `${player.name} arrived on the elevator!`, { playerId: id });
      } else if ((wasDisconnected || resumedFromLocal) && !msg.silentRejoin) {
        pushEvent('rejoin', `${player.name} is back in the office!`, { playerId: id });
      }
      return;
    }

    if (msg.type === 'leave') {
      if (ws.playerId && players.has(ws.playerId)) {
        const leaving = players.get(ws.playerId);
        players.delete(ws.playerId);
        if (playerSockets.get(ws.playerId) === ws) {
          playerSockets.delete(ws.playerId);
        }
        ws.playerId = null;
        pushEvent('leave', `${leaving.name} left the office.`);
        sendJson(ws, { type: 'left' });
      }
      return;
    }

    // All subsequent commands require a joined player
    const player = ws.playerId ? players.get(ws.playerId) : null;
    if (!player) return;

    if (msg.type === 'move') {
      if (Number.isFinite(msg.x)) {
        player.x = Math.max(30, Math.min(WORLD_W - 30, msg.x));
      }
      if (Number.isFinite(msg.y)) {
        player.y = Math.max(98, Math.min(WORLD_H - 30, msg.y));
      }
      if (VALID_DIRS.has(msg.dir)) player.dir = msg.dir;
      if (VALID_STATES.has(msg.state)) player.state = msg.state;
      player.deskId = Number.isInteger(msg.deskId) ? msg.deskId : -1;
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
        mochi.state = 'run_to_player';
        mochi.targetPlayerId = player.id;
        player.emote = { type: 'heart', expiresAt: now + 3000 };
        pushEvent('call_cat', `${player.name} called Mochi over!`, { playerId: player.id });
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
      mochi.state = 'run_to_player';
      mochi.targetPlayerId = player.id;
      player.emote = { type: 'heart', expiresAt: now + 3000 };
      pushEvent('call_cat', `${player.name} called Mochi over!`, { playerId: player.id });
      return;
    }

    if (msg.type === 'throw_plane') {
      if (now - ws.lastPlaneAt < 500) return;
      ws.lastPlaneAt = now;

      let targetX;
      let targetY;
      let toId = null;
      let toName = 'Mochi';

      if (msg.targetId && players.has(msg.targetId) && msg.targetId !== player.id) {
        const target = players.get(msg.targetId);
        targetX = target.x;
        targetY = target.y - 16;
        toId = target.id;
        toName = target.name;
      } else if (msg.targetId === 'mochi') {
        targetX = mochi.x;
        targetY = mochi.y;
        toId = 'mochi';
        toName = 'Mochi';
      } else {
        // Fallback: pick another online player, or toss toward Mochi
        const others = [...players.values()].filter((p) => p.id !== player.id);
        if (others.length > 0) {
          const target = others[Math.floor(Math.random() * others.length)];
          targetX = target.x;
          targetY = target.y - 16;
          toId = target.id;
          toName = target.name;
        } else {
          targetX = mochi.x;
          targetY = mochi.y;
          toId = 'mochi';
          toName = 'Mochi';
        }
      }

      const dist = Math.hypot(targetX - player.x, targetY - player.y);
      const duration = Math.max(700, Math.min(1800, dist * 1.45));

      const plane = {
        id: `pl_${nextPlaneSeq++}`,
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
      planes.push(plane);

      pushEvent('plane', `${player.name} threw a paper airplane at ${toName}!`, {
        fromId: player.id,
        toId
      });
    }
  });

  ws.on('close', () => {
    // Keep the coworker's pixel avatar right where they left it on TV mode!
    if (ws.playerId && players.has(ws.playerId)) {
      if (playerSockets.get(ws.playerId) === ws) {
        playerSockets.delete(ws.playerId);
        const p = players.get(ws.playerId);
        p.connected = false;
        p.lastSeenAt = Date.now();
        // If they closed the browser mid-stride, settle cleanly to idle at their spot
        if (p.state === 'walk') {
          p.state = 'idle';
        }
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

// 20Hz Simulation & World State Broadcast Loop
let lastTick = Date.now();
const simInterval = setInterval(() => {
  const now = Date.now();
  const dt = Math.min(0.15, (now - lastTick) / 1000);
  lastTick = now;

  updateMochi(dt, now);
  updateRoomba(dt);
  updateCoffeeDrone(dt, now);
  updatePlanes(now);

  if (wss.clients.size > 0) {
    broadcast(serializeState(now));
  }
}, TICK_MS);

wss.on('close', () => {
  clearInterval(heartbeatInterval);
  clearInterval(simInterval);
});

server.listen(PORT, '0.0.0.0', () => {
  console.log('');
  console.log('===============================================');
  console.log('   🏢 Office Pixel World is running!');
  console.log(`   🖥️  Coworker Client : ${JOIN_URL}/`);
  console.log(`   📺 Macro TV Display : ${JOIN_URL}/tv`);
  console.log(`   ⚙️  Localhost       : http://localhost:${PORT}`);
  console.log('===============================================');
  console.log('');
});
