/* Office Pixel World - Shared Procedural 16-Bit Pixel Engine (1600x900)
 * Pure HTML5 Canvas procedural art, collision detection, A* click-to-walk,
 * dynamic time-of-day lighting, and smooth 60fps entity interpolation.
 * Zero external image or library dependencies.
 */
(function (global) {
  'use strict';

  const WORLD_W = 1600;
  const WORLD_H = 900;

  const AVATAR_OPTIONS = {
    hairStyles: [
      { id: 'short', label: 'Short' },
      { id: 'spiky', label: 'Spiky' },
      { id: 'bob', label: 'Bob' },
      { id: 'ponytail', label: 'Ponytail' },
      { id: 'curly', label: 'Curly' }
    ],
    hairColors: [
      { hex: '#2b1d14', name: 'Espresso' },
      { hex: '#6d4329', name: 'Chestnut' },
      { hex: '#e0b04b', name: 'Honey' },
      { hex: '#c95a2b', name: 'Ginger' },
      { hex: '#1c1e26', name: 'Midnight' },
      { hex: '#b8c2cc', name: 'Silver' },
      { hex: '#e57fa6', name: 'Sakura' },
      { hex: '#2d8a8a', name: 'Teal' }
    ],
    shirtColors: [
      { hex: '#3b7dd8', name: 'Cobalt' },
      { hex: '#e05a4f', name: 'Coral' },
      { hex: '#4fa872', name: 'Sage' },
      { hex: '#e5a93b', name: 'Mustard' },
      { hex: '#8c63cc', name: 'Lavender' },
      { hex: '#4a5568', name: 'Charcoal' },
      { hex: '#ec7fa3', name: 'Blush' },
      { hex: '#2fa4a9', name: 'Mint' }
    ],
    skinColors: [
      { hex: '#fce0c8', name: 'Porcelain' },
      { hex: '#f4c7a1', name: 'Warm Peach' },
      { hex: '#dfa578', name: 'Golden' },
      { hex: '#b57b52', name: 'Caramel' },
      { hex: '#7c4e32', name: 'Deep Espresso' }
    ],
    outfitStyles: [
      { id: 'tee', label: 'Crew Tee', free: true },
      { id: 'hoodie', label: 'Hoodie', free: true },
      { id: 'shirt', label: 'Office Shirt', free: true },
      { id: 'sweater', label: 'Knit Sweater', free: false, shopId: 'outfit_sweater' },
      { id: 'blazer', label: 'Executive Blazer', free: false, shopId: 'outfit_blazer' },
      { id: 'overalls', label: 'Studio Overalls', free: false, shopId: 'outfit_overalls' },
      { id: 'cardigan', label: 'Layered Cardigan', free: false, shopId: 'outfit_cardigan' },
      { id: 'cyber_jacket', label: 'Cyber Bomber', free: false, shopId: 'outfit_cyber_jacket' },
      { id: 'astronaut', label: 'Astronaut Suit', free: false, shopId: 'outfit_astronaut' }
    ],
    accessories: [
      { id: 'none', label: 'None', free: true },
      { id: 'glasses', label: 'Glasses', free: true },
      { id: 'headphones', label: 'Headphones', free: true },
      { id: 'cat_ears', label: 'Cat Ears', free: true },
      { id: 'cap', label: 'Cap', free: true },
      { id: 'flower', label: 'Head Sprout', free: false, shopId: 'acc_flower' },
      { id: 'sunglasses', label: 'Retro Shades', free: false, shopId: 'acc_sunglasses' },
      { id: 'beanie', label: 'Knit Beanie', free: false, shopId: 'acc_beanie' },
      { id: 'beret', label: 'Artist Beret', free: false, shopId: 'acc_beret' },
      { id: 'coffee_hat', label: 'Coffee Headband', free: false, shopId: 'acc_coffee_hat' },
      { id: 'wizard_hat', label: 'Starry Wizard Hat', free: false, shopId: 'acc_wizard_hat' },
      { id: 'crown', label: 'Golden Crown', free: false, shopId: 'acc_crown' },
      { id: 'halo', label: 'Floating Halo', free: false, shopId: 'acc_halo' }
    ],
    trails: [
      { id: 'none', label: 'None', free: true },
      { id: 'sparkles', label: 'Sparkle Trail', free: false, shopId: 'trail_sparkles' },
      { id: 'hearts', label: 'Heart Trail', free: false, shopId: 'trail_hearts' },
      { id: 'rainbow', label: 'Rainbow Trail', free: false, shopId: 'trail_rainbow' }
    ]
  };

  // Canonical 16 Desks (4 islands x 4 desks, matched identically with server.js)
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
        const curId = id++;
        list.push({
          id: curId,
          x,
          y: r.deskY,
          w: 124,
          h: 52,
          chairX: x + 62,
          chairY: r.chairY,
          sitDir: r.sitDir,
          label: '',
          mugColor: ['#e05a4f', '#3b7dd8', '#e5a93b', '#4fa872', '#ec7fa3'][(curId + 1) % 5],
          hasPlant: (curId + 1) % 3 === 0
        });
      }
    }
    return list;
  })();

  // Default editable plants & woven area rugs (matched identically with server.js)
  function createDefaultDecor() {
    return [
      { id: 'rug_welcome', kind: 'rug', variant: 'sage', x: 140, y: 380, w: 120, h: 100 },
      { id: 'rug_nap', kind: 'rug', variant: 'terracotta', x: 600, y: 740, w: 120, h: 100 },
      { id: 'rug_lounge', kind: 'rug', variant: 'teal', x: 1320, y: 220, w: 240, h: 180 },
      { id: 'plant_1', kind: 'plant', variant: 'tall', x: 160, y: 120, w: 28, h: 28 },
      { id: 'plant_2', kind: 'plant', variant: 'round', x: 140, y: 340, w: 28, h: 28 },
      { id: 'plant_3', kind: 'plant', variant: 'round', x: 140, y: 540, w: 28, h: 28 },
      { id: 'plant_4', kind: 'plant', variant: 'tall', x: 640, y: 120, w: 28, h: 28 },
      { id: 'plant_5', kind: 'plant', variant: 'tall', x: 1080, y: 120, w: 28, h: 28 },
      { id: 'plant_6', kind: 'plant', variant: 'round', x: 1080, y: 440, w: 28, h: 28 },
      { id: 'plant_7', kind: 'plant', variant: 'cactus', x: 1540, y: 200, w: 28, h: 28 },
      { id: 'plant_8', kind: 'plant', variant: 'tall', x: 1540, y: 520, w: 28, h: 28 },
      { id: 'plant_9', kind: 'plant', variant: 'round', x: 1540, y: 840, w: 28, h: 28 },
      { id: 'plant_10', kind: 'plant', variant: 'round', x: 340, y: 840, w: 28, h: 28 },
      { id: 'plant_11', kind: 'plant', variant: 'cactus', x: 960, y: 840, w: 28, h: 28 }
    ];
  }

  const RUG_THEMES = {
    sage: { main: '#4a7c66', border: '#699f86', accent: '#f2e3c6' },
    terracotta: { main: '#c86448', border: '#e0895e', accent: '#f7d794' },
    teal: { main: '#3a6e78', border: '#528d98', accent: '#f0dec1' },
    indigo: { main: '#394678', border: '#5567a8', accent: '#c7d2fe' }
  };

  // Solid static collision rectangles (dynamic desk & plant colliders are appended via rebuildLayoutColliders)
  const COLLIDERS = [
    // Entrance elevator recessed housing (openable doorway edge at x=124)
    { x: 0, y: 365, w: 124, h: 150, tag: 'elevator' },
    // Lobby waiting bench & water cooler
    { x: 46, y: 114, w: 78, h: 42, tag: 'bench' },
    { x: 218, y: 98, w: 36, h: 46, tag: 'cooler' },
    // Breakroom Coffee Counter & Fridge
    { x: 1155, y: 94, w: 305, h: 62, tag: 'counter' },
    { x: 1472, y: 94, w: 74, h: 66, tag: 'fridge' },
    // Breakroom Lounge Furniture
    { x: 1368, y: 244, w: 150, h: 48, tag: 'sofa' },
    { x: 1380, y: 316, w: 100, h: 46, tag: 'table' },
    { x: 1502, y: 302, w: 48, h: 104, tag: 'sofa' },
    { x: 1168, y: 302, w: 66, h: 52, tag: 'bistro' },
    // Glass Meeting Room Walls (wide 120px doorway gap at y=614..734)
    { x: 1110, y: 472, w: 466, h: 16, tag: 'glass' },
    { x: 1110, y: 472, w: 14, h: 142, tag: 'glass' },
    { x: 1110, y: 734, w: 14, h: 142, tag: 'glass' },
    // Conference Table
    { x: 1248, y: 618, w: 214, h: 118, tag: 'conference' },
    // Ping-Pong Table & Arcade Cabinets (Bottom-Left Chill Zone)
    { x: 82, y: 632, w: 136, h: 82, tag: 'pingpong' },
    { x: 34, y: 746, w: 44, h: 92, tag: 'arcade' },
    { x: 94, y: 804, w: 60, h: 54, tag: 'arcade' },
    // Decorative Bookshelf along bottom wall
    { x: 380, y: 836, w: 160, h: 36, tag: 'shelf' },
    { x: 780, y: 836, w: 160, h: 36, tag: 'shelf' }
  ];

  // Interactive Zone Definitions
  const ZONES = {
    coffeeTrigger: { x: 1185, y: 156, w: 130, h: 66 },
    meetingRoom: { x: 1118, y: 486, w: 454, h: 386 },
    arcadeZone: { x: 26, y: 575, w: 268, h: 298 },
    pingPongNear: { x: 52, y: 600, w: 198, h: 148 }
  };

  // North Panoramic Windows
  const WINDOWS = [
    { x: 156, w: 170 },
    { x: 374, w: 196 },
    { x: 620, w: 204 },
    { x: 874, w: 196 },
    { x: 1168, w: 284 }
  ];

  // Dynamic persisted office layout extras (rugs, potted plants, department plaques)
  const LAYOUT_EXTRAS = { decor: createDefaultDecor(), notes: [] };

  function rebuildLayoutColliders() {
    for (let i = COLLIDERS.length - 1; i >= 0; i--) {
      if (COLLIDERS[i].tag === 'desk' || COLLIDERS[i].tag === 'plant') {
        COLLIDERS.splice(i, 1);
      }
    }
    for (const d of DESKS) {
      COLLIDERS.push({ x: d.x, y: d.y, w: d.w, h: d.h, tag: 'desk' });
    }
    for (const item of LAYOUT_EXTRAS.decor) {
      if (item && item.kind === 'plant') {
        COLLIDERS.push({ x: item.x - 11, y: item.y - 10, w: 22, h: 20, tag: 'plant' });
      }
    }
  }
  rebuildLayoutColliders();

  // ---- Color Manipulation Helpers ----
  function shadeColor(hex, factor) {
    const clean = (hex || '#888888').replace('#', '');
    const num = parseInt(clean, 16);
    if (Number.isNaN(num)) return hex;
    const r = Math.max(0, Math.min(255, Math.round(((num >> 16) & 255) * factor)));
    const g = Math.max(0, Math.min(255, Math.round(((num >> 8) & 255) * factor)));
    const b = Math.max(0, Math.min(255, Math.round((num & 255) * factor)));
    return `rgb(${r},${g},${b})`;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function pointInRect(x, y, r) {
    return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
  }

  // ---- Collision Detection (Smooth & Forgiving Sliding) ----
  const PLAYER_RADIUS = 12;

  function isBlocked(x, y, radius = PLAYER_RADIUS) {
    if (x - radius < 24 || x + radius > WORLD_W - 24 || y - radius < 96 || y + radius > WORLD_H - 24) {
      return true;
    }
    for (let i = 0; i < COLLIDERS.length; i++) {
      const c = COLLIDERS[i];
      if (
        x + radius > c.x &&
        x - radius < c.x + c.w &&
        y + radius > c.y &&
        y - radius < c.y + c.h
      ) {
        return true;
      }
    }
    return false;
  }

  function resolveMovement(x, y, dx, dy) {
    let nx = x;
    let ny = y;

    // Attempt X movement first
    if (dx !== 0) {
      if (!isBlocked(nx + dx, ny)) {
        nx += dx;
      } else {
        // Gentle corner-nudge if barely clipping top/bottom edge of an obstacle
        const step = Math.min(Math.abs(dx), 3);
        if (!isBlocked(nx + dx, ny - 10)) ny -= step * 0.7;
        else if (!isBlocked(nx + dx, ny + 10)) ny += step * 0.7;
      }
    }

    // Attempt Y movement independently for smooth wall/desk sliding
    if (dy !== 0) {
      if (!isBlocked(nx, ny + dy)) {
        ny += dy;
      } else {
        const step = Math.min(Math.abs(dy), 3);
        if (!isBlocked(nx - 10, ny + dy)) nx -= step * 0.7;
        else if (!isBlocked(nx + 10, ny + dy)) nx += step * 0.7;
      }
    }

    return {
      x: Math.max(36, Math.min(WORLD_W - 36, nx)),
      y: Math.max(108, Math.min(WORLD_H - 36, ny))
    };
  }

  // ---- Lightweight A* Pathfinding for Click-to-Walk ----
  const NAV_CELL = 20;
  const NAV_COLS = WORLD_W / NAV_CELL; // 80
  const NAV_ROWS = WORLD_H / NAV_CELL; // 45
  let navGrid = null;

  function buildNavGrid() {
    navGrid = new Uint8Array(NAV_COLS * NAV_ROWS);
    for (let gy = 0; gy < NAV_ROWS; gy++) {
      for (let gx = 0; gx < NAV_COLS; gx++) {
        const wx = gx * NAV_CELL + NAV_CELL * 0.5;
        const wy = gy * NAV_CELL + NAV_CELL * 0.5;
        navGrid[gy * NAV_COLS + gx] = isBlocked(wx, wy, 11) ? 1 : 0;
      }
    }
  }

  function findNearestWalkableCell(gx, gy) {
    if (!navGrid) buildNavGrid();
    gx = Math.max(1, Math.min(NAV_COLS - 2, gx));
    gy = Math.max(5, Math.min(NAV_ROWS - 2, gy));
    if (navGrid[gy * NAV_COLS + gx] === 0) return { gx, gy };

    for (let r = 1; r <= 8; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          const cx = gx + dx;
          const cy = gy + dy;
          if (cx > 0 && cx < NAV_COLS - 1 && cy > 4 && cy < NAV_ROWS - 1) {
            if (navGrid[cy * NAV_COLS + cx] === 0) {
              return { gx: cx, gy: cy };
            }
          }
        }
      }
    }
    return null;
  }

  function computePath(startX, startY, goalX, goalY) {
    if (!navGrid) buildNavGrid();

    // Check if user clicked right near a desk chair -> snap goal directly to chair!
    let finalGoalX = goalX;
    let finalGoalY = goalY;
    for (const d of DESKS) {
      if (Math.hypot(goalX - d.chairX, goalY - d.chairY) < 26) {
        finalGoalX = d.chairX;
        finalGoalY = d.chairY;
        break;
      }
    }

    const startCell = findNearestWalkableCell(Math.floor(startX / NAV_CELL), Math.floor(startY / NAV_CELL));
    const goalCell = findNearestWalkableCell(Math.floor(finalGoalX / NAV_CELL), Math.floor(finalGoalY / NAV_CELL));
    if (!startCell || !goalCell) return [];

    const total = NAV_COLS * NAV_ROWS;
    const startIdx = startCell.gy * NAV_COLS + startCell.gx;
    const goalIdx = goalCell.gy * NAV_COLS + goalCell.gx;
    if (startIdx === goalIdx) {
      return [{ x: finalGoalX, y: finalGoalY }];
    }

    const gScore = new Float32Array(total);
    gScore.fill(Infinity);
    const cameFrom = new Int32Array(total);
    cameFrom.fill(-1);
    const closed = new Uint8Array(total);
    const inOpen = new Uint8Array(total);

    const open = [];
    gScore[startIdx] = 0;
    open.push({ idx: startIdx, f: Math.hypot(goalCell.gx - startCell.gx, goalCell.gy - startCell.gy) });
    inOpen[startIdx] = 1;

    const dirs = [
      [1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1],
      [1, 1, 1.414], [-1, 1, 1.414], [1, -1, 1.414], [-1, -1, 1.414]
    ];

    let found = false;
    while (open.length > 0) {
      let bestI = 0;
      for (let i = 1; i < open.length; i++) {
        if (open[i].f < open[bestI].f) bestI = i;
      }
      const current = open[bestI];
      open[bestI] = open[open.length - 1];
      open.pop();

      const cIdx = current.idx;
      if (cIdx === goalIdx) {
        found = true;
        break;
      }
      if (closed[cIdx]) continue;
      closed[cIdx] = 1;

      const cx = cIdx % NAV_COLS;
      const cy = (cIdx / NAV_COLS) | 0;

      for (let d = 0; d < dirs.length; d++) {
        const nx = cx + dirs[d][0];
        const ny = cy + dirs[d][1];
        if (nx <= 0 || nx >= NAV_COLS - 1 || ny <= 4 || ny >= NAV_ROWS - 1) continue;
        const nIdx = ny * NAV_COLS + nx;
        if (closed[nIdx] || navGrid[nIdx] === 1) continue;

        // Prevent diagonal corner cutting through obstacles
        if (dirs[d][0] !== 0 && dirs[d][1] !== 0) {
          if (navGrid[cy * NAV_COLS + nx] === 1 || navGrid[ny * NAV_COLS + cx] === 1) continue;
        }

        const tentativeG = gScore[cIdx] + dirs[d][2];
        if (tentativeG < gScore[nIdx]) {
          cameFrom[nIdx] = cIdx;
          gScore[nIdx] = tentativeG;
          const h = Math.hypot(goalCell.gx - nx, goalCell.gy - ny);
          open.push({ idx: nIdx, f: tentativeG + h });
          inOpen[nIdx] = 1;
        }
      }
    }

    if (!found) return [];

    const rawPoints = [];
    let cur = goalIdx;
    while (cur !== -1 && cur !== startIdx) {
      const gx = cur % NAV_COLS;
      const gy = (cur / NAV_COLS) | 0;
      rawPoints.push({ x: gx * NAV_CELL + NAV_CELL * 0.5, y: gy * NAV_CELL + NAV_CELL * 0.5 });
      cur = cameFrom[cur];
    }
    rawPoints.reverse();

    if (rawPoints.length > 0 && !isBlocked(finalGoalX, finalGoalY, 10)) {
      rawPoints[rawPoints.length - 1] = { x: finalGoalX, y: finalGoalY };
    }

    // Simple path thinning (keep turns + goal)
    if (rawPoints.length <= 2) return rawPoints;
    const smoothed = [];
    for (let i = 0; i < rawPoints.length; i++) {
      if (i === 0 || i === rawPoints.length - 1 || i % 2 === 0) {
        smoothed.push(rawPoints[i]);
      }
    }
    return smoothed;
  }

  // Detect zone/chair interaction for local player
  function detectInteraction(x, y, playersList, localId, ignoreDeskId) {
    // Check if near any unoccupied chair
    for (const d of DESKS) {
      if (d.id === ignoreDeskId) continue;
      if (Math.hypot(x - d.chairX, y - d.chairY) <= 22) {
        // Check if occupied by someone else
        let taken = false;
        if (Array.isArray(playersList)) {
          for (const p of playersList) {
            if (p.id !== localId && p.state === 'working' && p.deskId === d.id) {
              taken = true;
              break;
            }
          }
        }
        if (!taken) {
          return {
            type: 'chair',
            deskId: d.id,
            x: d.chairX,
            y: d.chairY,
            dir: d.sitDir
          };
        }
      }
    }

    // Check Breakroom coffee machine trigger
    if (pointInRect(x, y, ZONES.coffeeTrigger)) {
      return { type: 'coffee' };
    }

    // Check Ping-Pong / Arcade chill zone
    if (pointInRect(x, y, ZONES.arcadeZone)) {
      return { type: 'arcade' };
    }

    return null;
  }

  // ---- Time-of-Day Lighting Computation ----
  function getDaylightInfo(date) {
    const d = date || new Date();
    const h = d.getHours() + d.getMinutes() / 60;
    if (h >= 6 && h < 11.5) {
      return {
        phase: 'morning',
        label: 'Morning',
        icon: '☀️',
        skyTop: '#5ca9e6',
        skyBottom: '#c9e8fb',
        rayColor: 'rgba(255, 252, 232, 0.14)',
        tint: 'rgba(235, 248, 255, 0.04)',
        lampStrength: 0.12,
        stars: 0
      };
    }
    if (h >= 11.5 && h < 17) {
      return {
        phase: 'afternoon',
        label: 'Afternoon',
        icon: '🌤️',
        skyTop: '#4a90d9',
        skyBottom: '#b8dff5',
        rayColor: 'rgba(255, 238, 188, 0.16)',
        tint: 'rgba(255, 236, 195, 0.06)',
        lampStrength: 0.15,
        stars: 0
      };
    }
    if (h >= 17 && h < 20) {
      return {
        phase: 'evening',
        label: 'Sunset',
        icon: '🌅',
        skyTop: '#57467b',
        skyBottom: '#f29563',
        rayColor: 'rgba(255, 166, 94, 0.20)',
        tint: 'rgba(225, 118, 66, 0.11)',
        lampStrength: 0.45,
        stars: 0.25
      };
    }
    return {
      phase: 'night',
      label: 'Night',
      icon: '🌙',
      skyTop: '#101830',
      skyBottom: '#23325a',
      rayColor: 'rgba(130, 165, 235, 0.10)',
      tint: 'rgba(16, 26, 56, 0.27)',
      lampStrength: 0.85,
      stars: 1
    };
  }

  // ---- Pure Procedural 16-Bit Pixel Avatar Renderer ----
  // Draws centered around foot anchor (cx, cy) at pixel unit scale `s` (default 2 = crisp 2px blocks)
  function drawAvatarSprite(ctx, avatar, cx, cy, opts = {}) {
    const s = opts.scale || 2;
    const dir = opts.dir || avatar.dir || 'down';
    const state = opts.state || avatar.state || 'idle';
    const time = opts.time || 0;
    const emote = opts.emote || null;
    const isMoving = state === 'walk';
    const isWorking = state === 'working';
    const isCoffee = state === 'drinking_coffee';
    const isWaving = emote === 'wave';

    const skin = avatar.skinColor || '#f4c7a1';
    const skinDark = shadeColor(skin, 0.86);
    const shirt = avatar.shirtColor || '#3b7dd8';
    const shirtDark = shadeColor(shirt, 0.78);
    const shirtLight = shadeColor(shirt, 1.15);
    const hair = avatar.hairColor || '#2b1d14';
    const hairDark = shadeColor(hair, 0.74);
    const hairLight = shadeColor(hair, 1.22);
    const outfitStyle = avatar.outfitStyle || 'tee';
    const pants =
      outfitStyle === 'overalls'
        ? '#36558f'
        : outfitStyle === 'astronaut'
          ? '#d8e0ea'
          : outfitStyle === 'cyber_jacket'
            ? '#1d2433'
            : '#384152';
    const pantsDark =
      outfitStyle === 'overalls'
        ? '#263d69'
        : outfitStyle === 'astronaut'
          ? '#aeb9c9'
          : outfitStyle === 'cyber_jacket'
            ? '#121824'
            : '#262d3a';
    const shoe = outfitStyle === 'astronaut' ? '#475569' : '#241b17';
    const outline = '#1b1615';

    // Sleeve palette aligned with chosen outfit
    const armCol =
      outfitStyle === 'astronaut'
        ? '#edf2f7'
        : outfitStyle === 'cyber_jacket'
          ? '#242c40'
          : shirt;
    const armDark =
      outfitStyle === 'astronaut'
        ? '#cbd5e1'
        : outfitStyle === 'cyber_jacket'
          ? '#181e2d'
          : shirtDark;
    const armLight =
      outfitStyle === 'astronaut'
        ? '#ffffff'
        : outfitStyle === 'cyber_jacket'
          ? '#334155'
          : shirtLight;

    // Animation offsets
    const walkPhase = isMoving ? Math.sin(time * 0.015) : 0;
    const bob = isMoving
      ? Math.abs(Math.sin(time * 0.015)) * -1.4
      : isWorking
      ? Math.sin(time * 0.022) * 0.35
      : Math.sin(time * 0.004) * 0.4;

    const px = (gx, gy, gw, gh, color) => {
      ctx.fillStyle = color;
      ctx.fillRect(
        Math.round(cx + gx * s),
        Math.round(cy + (gy + bob) * s),
        Math.round(gw * s),
        Math.round(gh * s)
      );
    };

    // Soft elliptical ground shadow (doesn't bob)
    if (!opts.noShadow) {
      ctx.fillStyle = 'rgba(20, 14, 12, 0.26)';
      ctx.beginPath();
      ctx.ellipse(Math.round(cx), Math.round(cy + 1 * s), 6.5 * s, 2.7 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    const leftLegOff = isMoving ? Math.round(walkPhase * 1.6) : 0;
    const rightLegOff = isMoving ? Math.round(-walkPhase * 1.6) : 0;

    // 1. Legs & Shoes (shortened/tucked if sitting at desk)
    if (!isWorking) {
      if (dir === 'left' || dir === 'right') {
        px(-2 + leftLegOff, -4, 4, 3, pantsDark);
        px(-2 + leftLegOff, -1, 4, 1.5, shoe);
        px(-2 + rightLegOff, -4, 4, 3, pants);
        px(-2 + rightLegOff, -1, 4, 1.5, shoe);
      } else {
        px(-4, -4 + Math.min(0, leftLegOff), 3.5, 3, pants);
        px(-4, -1 + Math.min(0, leftLegOff), 3.5, 1.5, shoe);
        px(0.5, -4 + Math.min(0, rightLegOff), 3.5, 3, pantsDark);
        px(0.5, -1 + Math.min(0, rightLegOff), 3.5, 1.5, shoe);
      }
    } else {
      // Seated knees
      px(-4, -3, 3.5, 2.5, pants);
      px(0.5, -3, 3.5, 2.5, pantsDark);
    }

    // 2. Back hair layer for long styles (ponytail / bob / curly behind torso when facing down)
    const hairStyle = avatar.hairStyle || 'short';
    if (dir === 'down') {
      if (hairStyle === 'bob') {
        px(-6, -15, 12, 8, hairDark);
      } else if (hairStyle === 'ponytail') {
        const sway = Math.round(Math.sin(time * 0.008) * 0.6);
        px(4 + sway, -15, 3, 6, hairDark);
      } else if (hairStyle === 'curly') {
        px(-7, -18, 14, 9, hairDark);
      }
    }

    // 3. Torso / Procedural Outfit Styles (9 distinct 16-bit designs)
    const torsoY = isWorking ? -9 : -10;
    const isSide = dir === 'left' || dir === 'right';
    const tx = isSide ? -4 : -5;
    const tw = isSide ? 8 : 10;

    if (outfitStyle === 'astronaut') {
      // Lunar white orbital space suit with backpack & chest telemetry panel
      if (dir === 'left') px(3.2, torsoY + 0.4, 2.4, 4.8, '#cbd5e1');
      else if (dir === 'right') px(-5.6, torsoY + 0.4, 2.4, 4.8, '#cbd5e1');
      px(tx, torsoY, tw, 6, '#eef2f7');
      px(tx, torsoY + 4.4, tw, 1.6, '#cbd5e1');
      // Gold visor/helmet collar ring
      px(tx + 1, torsoY - 0.6, tw - 2, 1.2, '#f5b942');
      // Accent waist band
      px(tx, torsoY + 4.2, tw, 1, shirt);
      if (dir === 'down') {
        // Chest life-support telemetry module
        px(-2.4, torsoY + 1.2, 4.8, 2.6, '#334155');
        px(-1.6, torsoY + 1.8, 1.2, 1.2, '#38bdf8');
        px(0, torsoY + 1.8, 1, 1.2, '#4ade80');
        px(1.2, torsoY + 1.8, 0.8, 1.2, '#fb7185');
      } else if (dir === 'up') {
        // Back thruster pack
        px(-3.5, torsoY + 0.8, 7, 4.4, '#cbd5e1');
        px(-2.6, torsoY + 1.4, 5.2, 2.6, '#94a3b8');
        px(-1.8, torsoY + 2, 3.6, 1, shirt);
      } else {
        px(dir === 'right' ? 1.2 : -2.6, torsoY + 1.4, 1.6, 2.2, '#334155');
        px(dir === 'right' ? 1.5 : -2.3, torsoY + 1.8, 1, 1, '#38bdf8');
      }
    } else if (outfitStyle === 'cyber_jacket') {
      // High-collar dark cyber bomber with neon cyan & magenta trim
      px(tx, torsoY, tw, 6, '#1e2436');
      px(tx, torsoY + 4.5, tw, 1.5, '#131724');
      // High neon cyan collar & shoulder accents
      px(tx + 0.5, torsoY - 0.5, tw - 1, 1.3, '#22d3ee');
      px(tx, torsoY + 1, tw, 0.9, shirt);
      if (dir === 'down') {
        // Zipper & magenta cyber trim
        px(-0.6, torsoY + 0.8, 1.2, 4.8, '#22d3ee');
        px(-4.2, torsoY + 2.4, 2.4, 1, '#f472b6');
        px(1.8, torsoY + 2.4, 2.4, 1, '#f472b6');
      } else if (dir === 'up') {
        // Neon cyber emblem on jacket back
        px(-2.4, torsoY + 1.8, 4.8, 1, '#22d3ee');
        px(-1.4, torsoY + 3.1, 2.8, 1, '#f472b6');
      } else {
        px(dir === 'right' ? 1.2 : -3.2, torsoY + 2.2, 2, 1.2, '#f472b6');
        px(tx, torsoY + 4, tw, 0.8, '#22d3ee');
      }
    } else if (outfitStyle === 'hoodie') {
      // Cozy hoodie with hood fold, white drawstrings & front kangaroo pocket
      px(tx, torsoY, tw, 6, shirt);
      px(tx, torsoY + 4.5, tw, 1.5, shirtDark);
      if (dir === 'down') {
        // Hood rim around collar
        px(-3.6, torsoY - 0.5, 7.2, 1.5, shirtDark);
        px(-2.4, torsoY, 4.8, 1.1, shirtLight);
        // Twin drawstrings
        px(-1.6, torsoY + 1, 0.8, 2.3, '#f8fafc');
        px(0.8, torsoY + 1, 0.8, 2.3, '#f8fafc');
        // Front kangaroo pocket
        px(-3.2, torsoY + 3.3, 6.4, 1.9, shirtDark);
        px(-2.6, torsoY + 3.7, 5.2, 1.1, shirt);
      } else if (dir === 'up') {
        // Back folded hood drape
        px(-3.8, torsoY - 0.4, 7.6, 2.8, shirtDark);
        px(-3, torsoY + 0.1, 6, 1.8, shirtLight);
      } else {
        // Side hood hump & pocket edge
        px(dir === 'right' ? -4.2 : 1.2, torsoY - 0.4, 3, 2, shirtDark);
        px(dir === 'right' ? 1 : -3.5, torsoY + 3.4, 2.5, 1.6, shirtDark);
      }
    } else if (outfitStyle === 'shirt') {
      // Button-up collared office shirt with subtle tie / badge lanyard
      px(tx, torsoY, tw, 6, shirt);
      px(tx, torsoY + 4.6, tw, 1.4, shirtDark);
      if (dir === 'down') {
        // Crisp white collar wings
        px(-3.4, torsoY - 0.3, 2.4, 1.4, '#f8fafc');
        px(1, torsoY - 0.3, 2.4, 1.4, '#f8fafc');
        // Tie & subtle office badge
        px(-0.8, torsoY + 0.6, 1.6, 4.2, '#1e293b');
        px(-0.6, torsoY + 1.6, 1.2, 0.8, '#38bdf8');
        px(1.8, torsoY + 2.5, 1.8, 1.5, '#f8fafc');
      } else if (dir === 'up') {
        px(-3.5, torsoY - 0.3, 7, 1.2, '#f8fafc');
        px(-4, torsoY + 1.8, 8, 0.8, shirtDark);
      } else {
        px(tx + 1, torsoY - 0.3, tw - 2, 1.1, '#f8fafc');
        px(dir === 'right' ? 1.5 : -2.6, torsoY + 1, 1.1, 3.6, '#1e293b');
      }
    } else if (outfitStyle === 'sweater') {
      // Cozy horizontal striped knit sweater
      px(tx, torsoY, tw, 6, shirt);
      px(tx, torsoY + 1.4, tw, 1.2, '#f7f0e6');
      px(tx, torsoY + 3.2, tw, 1.1, shirtDark);
      px(tx, torsoY + 4.8, tw, 1.2, '#f7f0e6');
      // Knit collar rib
      px(tx + 1.5, torsoY - 0.3, tw - 3, 1.1, shirtDark);
    } else if (outfitStyle === 'blazer') {
      // Tailored executive blazer with lapel & pocket square
      px(tx, torsoY, tw, 6, shirt);
      px(tx, torsoY + 4.7, tw, 1.3, shirtDark);
      if (dir === 'down') {
        // Crisp white inner shirt V-neck
        px(-1.8, torsoY, 3.6, 3.6, '#f8fafc');
        // Folded blazer lapels
        px(-3.2, torsoY + 0.2, 1.6, 3.4, shirtDark);
        px(1.6, torsoY + 0.2, 1.6, 3.4, shirtDark);
        // Gold pocket square & button
        px(2.1, torsoY + 2.2, 1.6, 1.1, '#fde68a');
        px(-0.5, torsoY + 4, 1, 1, '#1e293b');
      } else if (dir === 'up') {
        px(-4.4, torsoY + 0.2, 8.8, 1, shirtDark);
        px(-0.4, torsoY + 3.6, 0.8, 2.2, shirtDark);
      } else {
        px(dir === 'right' ? 1.6 : -3.4, torsoY + 0.3, 1.8, 3, shirtDark);
        px(dir === 'right' ? 0.6 : -2.2, torsoY + 2.2, 1.4, 1, '#fde68a');
      }
    } else if (outfitStyle === 'overalls') {
      // Studio denim overalls over shirt with brass clasps
      const denim = '#3b5998';
      const denimDark = '#294073';
      px(tx, torsoY, tw, 6, shirt);
      px(tx, torsoY + 3.2, tw, 2.8, denim);
      px(tx, torsoY + 4.8, tw, 1.2, denimDark);
      if (dir === 'down') {
        // Denim bib + straps + twin brass clasps
        px(-3.2, torsoY + 1.2, 6.4, 2.4, denim);
        px(-3.2, torsoY, 1.5, 1.8, denim);
        px(1.7, torsoY, 1.5, 1.8, denim);
        px(-3.1, torsoY + 1.2, 1.3, 1.1, '#f5b942');
        px(1.8, torsoY + 1.2, 1.3, 1.1, '#f5b942');
        // Front tool pocket
        px(-1.6, torsoY + 2.3, 3.2, 1.6, denimDark);
      } else if (dir === 'up') {
        px(-3.2, torsoY, 1.5, 3.4, denim);
        px(1.7, torsoY, 1.5, 3.4, denim);
        px(-2, torsoY + 1.4, 4, 1.2, denimDark);
      } else {
        px(-1.4, torsoY, 2.8, 3.4, denim);
        px(-0.7, torsoY + 1.2, 1.4, 1.1, '#f5b942');
      }
    } else if (outfitStyle === 'cardigan') {
      // Open layered cardigan / haori over warm inner tee
      px(tx, torsoY, tw, 6, shirt);
      px(tx, torsoY + 4.7, tw, 1.3, shirtDark);
      if (dir === 'down') {
        // Warm cream inner shirt revealed down center
        px(-1.9, torsoY, 3.8, 5.6, '#f8f4ec');
        // Draped open cardigan edges
        px(-3.4, torsoY, 1.6, 5.8, shirtDark);
        px(1.8, torsoY, 1.6, 5.8, shirtDark);
        px(-4.8, torsoY + 3.4, 1.6, 1.2, shirtLight);
        px(3.2, torsoY + 3.4, 1.6, 1.2, shirtLight);
      } else if (dir === 'up') {
        px(-5, torsoY + 0.5, 10, 1.2, shirtLight);
        px(-5, torsoY + 4.8, 10, 1.2, shirtDark);
      } else {
        px(dir === 'right' ? 2 : -4, torsoY, 2, 5.4, '#f8f4ec');
        px(dir === 'right' ? 0.5 : -2.2, torsoY, 1.6, 5.8, shirtDark);
      }
    } else {
      // Classic Crew Tee (default)
      if (isSide) {
        px(-4, torsoY, 8, 6, shirt);
        px(-4, torsoY + 4, 8, 2, shirtDark);
        px(-2, torsoY, 4, 1.5, shirtLight);
      } else {
        px(-5, torsoY, 10, 6, shirt);
        px(-5, torsoY + 4.5, 10, 1.5, shirtDark);
        if (dir === 'down') {
          px(-2, torsoY, 4, 1.2, '#f5efe6');
          px(-1, torsoY + 1, 2, 1, shirtLight);
        }
      }
    }

    // 4. Arms (idle, walking swing, rapid typing, waving, or holding coffee)
    const typeL = isWorking ? (Math.floor(time / 95) % 2 === 0 ? -1 : 0) : 0;
    const typeR = isWorking ? (Math.floor(time / 95) % 2 === 1 ? -1 : 0) : 0;
    const handCol = outfitStyle === 'astronaut' ? '#cbd5e1' : skin;

    if (dir === 'down' || dir === 'up') {
      // Left arm
      if (isWorking) {
        px(-6.5, torsoY + 1, 2, 4, armDark);
        px(-5.5, torsoY + 4 + typeL, 2.2, 2, handCol);
      } else {
        const armSwingL = isMoving ? Math.round(-walkPhase * 1.2) : 0;
        px(-6.5, torsoY + 0.5 + armSwingL, 2, 4.5, armDark);
        if (outfitStyle === 'cyber_jacket') px(-6.5, torsoY + 3.6 + armSwingL, 2, 0.9, '#22d3ee');
        px(-6.5, torsoY + 4.5 + armSwingL, 2, 1.5, handCol);
      }

      // Right arm
      if (isWaving) {
        const waveOff = Math.sin(time * 0.025) * 1.4;
        px(4.5, torsoY - 3, 2, 4.5, armCol);
        px(4.5 + waveOff * 0.5, torsoY - 5, 2.2, 2.2, handCol);
      } else if (isCoffee && dir === 'down') {
        const sip = Math.sin(time * 0.006) > 0.45 ? -1.5 : 0;
        px(4.5, torsoY + 0.5, 2, 4, armCol);
        px(3.5, torsoY + 2 + sip, 2.5, 2, handCol);
        // Pixel Coffee Mug in hand!
        px(4.2, torsoY + 0.8 + sip, 3, 3, '#fff7ed');
        px(4.7, torsoY + 1.1 + sip, 2, 0.9, '#6f4225');
        px(7.0, torsoY + 1.5 + sip, 1, 1.6, '#fff7ed');
      } else if (isWorking) {
        px(4.5, torsoY + 1, 2, 4, armCol);
        px(3.3, torsoY + 4 + typeR, 2.2, 2, handCol);
      } else {
        const armSwingR = isMoving ? Math.round(walkPhase * 1.2) : 0;
        px(4.5, torsoY + 0.5 + armSwingR, 2, 4.5, armCol);
        if (outfitStyle === 'cyber_jacket') px(4.5, torsoY + 3.6 + armSwingR, 2, 0.9, '#22d3ee');
        px(4.5, torsoY + 4.5 + armSwingR, 2, 1.5, handCol);
      }
    } else {
      // Side arm
      const swing = isMoving ? Math.round(walkPhase * 1.5) : 0;
      const ax = dir === 'right' ? -1 + swing : -1 - swing;
      if (isWaving) {
        const waveOff = Math.sin(time * 0.025) * 1.4;
        px(dir === 'right' ? 2 : -4, torsoY - 3, 2, 4, armLight);
        px((dir === 'right' ? 2.5 : -4.5) + waveOff * 0.4, torsoY - 5, 2, 2, handCol);
      } else if (isCoffee) {
        const fx = dir === 'right' ? 3 : -6;
        px(fx, torsoY + 1, 3, 2, handCol);
        px(dir === 'right' ? 4.8 : -7.6, torsoY - 0.2, 3, 3, '#fff7ed');
        px(dir === 'right' ? 5.2 : -7.2, torsoY + 0.2, 2, 0.9, '#6f4225');
      } else if (isWorking) {
        const fx = dir === 'right' ? 2.6 : -5.1;
        px(fx, torsoY + 1.2, 2.5, 3.2, armLight);
        px(dir === 'right' ? 4.2 : -6.2, torsoY + 3.2 + typeL, 2, 1.8, handCol);
      } else {
        px(ax, torsoY + 1, 2.5, 4, armLight);
        if (outfitStyle === 'cyber_jacket') px(ax, torsoY + 3.8, 2.5, 0.8, '#22d3ee');
        px(ax, torsoY + 4.5, 2.5, 1.5, handCol);
      }
    }

    // 5. Head
    const headY = torsoY - 9;
    px(-5, headY, 10, 9, skin);
    px(-5, headY + 7.8, 10, 1.2, skinDark); // chin shading

    // 6. Facial features (eyes & cozy pixel blush)
    const blink = (Math.floor(time / 160) % 28) === 0;
    if (dir === 'down') {
      if (blink) {
        px(-3.2, headY + 4.8, 2, 0.8, outline);
        px(1.2, headY + 4.8, 2, 0.8, outline);
      } else {
        px(-3, headY + 4, 1.6, 2.1, outline);
        px(1.4, headY + 4, 1.6, 2.1, outline);
        // Eye highlights
        px(-3, headY + 4, 0.7, 0.7, '#ffffff');
        px(1.4, headY + 4, 0.7, 0.7, '#ffffff');
      }
      // Subtle warm cheeks
      px(-4.4, headY + 6, 1.5, 1, 'rgba(235, 120, 120, 0.42)');
      px(2.9, headY + 6, 1.5, 1, 'rgba(235, 120, 120, 0.42)');
    } else if (dir === 'left') {
      if (blink) {
        px(-4, headY + 4.8, 1.8, 0.8, outline);
      } else {
        px(-3.8, headY + 4, 1.5, 2.1, outline);
        px(-3.8, headY + 4, 0.6, 0.6, '#ffffff');
      }
      px(-4.5, headY + 6, 1.3, 1, 'rgba(235, 120, 120, 0.42)');
    } else if (dir === 'right') {
      if (blink) {
        px(2.2, headY + 4.8, 1.8, 0.8, outline);
      } else {
        px(2.3, headY + 4, 1.5, 2.1, outline);
        px(2.9, headY + 4, 0.6, 0.6, '#ffffff');
      }
      px(3.2, headY + 6, 1.3, 1, 'rgba(235, 120, 120, 0.42)');
    }

    // 7. Hair Styles (5 distinct silhouettes)
    if (hairStyle === 'short') {
      px(-5.5, headY - 1.5, 11, 4, hair);
      px(-4, headY - 1, 6, 1.2, hairLight);
      if (dir === 'up') {
        px(-5.5, headY + 1, 11, 7, hair);
        px(-5.5, headY + 6, 11, 2, hairDark);
      } else if (dir === 'down') {
        px(-5.5, headY + 1.5, 2, 2.5, hair);
        px(3.5, headY + 1.5, 2, 2.5, hair);
        px(-2, headY + 1.5, 3, 1.4, hair);
      } else if (dir === 'left') {
        px(-1, headY + 1, 6.5, 5.5, hair);
        px(2, headY + 5, 3.5, 2, hairDark);
      } else {
        px(-5.5, headY + 1, 6.5, 5.5, hair);
        px(-5.5, headY + 5, 3.5, 2, hairDark);
      }
    } else if (hairStyle === 'spiky') {
      px(-5.5, headY - 1.5, 11, 3.8, hair);
      // Energetic top spikes
      px(-5, headY - 3.5, 2.5, 2.5, hair);
      px(-1.5, headY - 4.3, 3, 3.2, hair);
      px(2.5, headY - 3.3, 2.5, 2.3, hair);
      px(-1, headY - 3.2, 2, 1.2, hairLight);
      if (dir === 'up') {
        px(-5.5, headY + 1, 11, 7, hair);
        px(-5.5, headY + 6, 11, 2, hairDark);
      } else if (dir === 'down') {
        px(-5.5, headY + 1.5, 1.8, 3, hair);
        px(3.7, headY + 1.5, 1.8, 3, hair);
        px(-2.5, headY + 1.8, 2, 1.5, hair);
        px(1, headY + 1.8, 2, 1.2, hair);
      } else if (dir === 'left') {
        px(0, headY + 1, 5.5, 6, hair);
        px(4.5, headY - 1, 2.2, 2.5, hairDark);
      } else {
        px(-5.5, headY + 1, 5.5, 6, hair);
        px(-6.7, headY - 1, 2.2, 2.5, hairDark);
      }
    } else if (hairStyle === 'bob') {
      px(-6, headY - 1.5, 12, 4.2, hair);
      px(-4, headY - 1, 7, 1.2, hairLight);
      if (dir === 'up') {
        px(-6, headY + 1.5, 12, 8.5, hair);
        px(-6, headY + 8, 12, 2, hairDark);
      } else if (dir === 'down') {
        px(-6, headY + 1.5, 2.3, 8, hair);
        px(3.7, headY + 1.5, 2.3, 8, hair);
        px(-3.5, headY + 1.5, 7, 1.4, hair);
      } else if (dir === 'left') {
        px(-1.5, headY + 1.5, 7.5, 8, hair);
        px(1, headY + 7.5, 5, 2, hairDark);
      } else {
        px(-6, headY + 1.5, 7.5, 8, hair);
        px(-6, headY + 7.5, 5, 2, hairDark);
      }
    } else if (hairStyle === 'ponytail') {
      const sway = Math.round(Math.sin(time * 0.01) * 0.7);
      px(-5.5, headY - 1.5, 11, 4, hair);
      px(-3.5, headY - 1, 6, 1.2, hairLight);
      if (dir === 'up') {
        px(-5.5, headY + 1, 11, 7, hair);
        // Cute hair tie + hanging ponytail on back
        px(-1.5, headY + 2, 3, 1.3, '#f26d7d');
        px(-2 + sway * 0.5, headY + 3.2, 4, 6.5, hairDark);
        px(-1.2 + sway * 0.5, headY + 3.5, 2.4, 5, hair);
      } else if (dir === 'down') {
        px(-5.5, headY + 1.5, 2, 3, hair);
        px(3.5, headY + 1.5, 2, 3, hair);
        px(4.5, headY - 0.5, 2.5, 2, '#f26d7d');
      } else if (dir === 'left') {
        px(-0.5, headY + 1, 6, 6, hair);
        px(5, headY + 0.5, 1.5, 2, '#f26d7d');
        px(6, headY + 1.2 + sway * 0.3, 3, 6.5, hair);
      } else {
        px(-5.5, headY + 1, 6, 6, hair);
        px(-6.5, headY + 0.5, 1.5, 2, '#f26d7d');
        px(-9, headY + 1.2 + sway * 0.3, 3, 6.5, hair);
      }
    } else if (hairStyle === 'curly') {
      // Voluminous cozy curls
      px(-6.5, headY - 2.5, 13, 5, hair);
      px(-5, headY - 3.5, 10, 2, hair);
      px(-4, headY - 2.5, 3, 1.5, hairLight);
      px(1, headY - 2, 3, 1.5, hairLight);
      if (dir === 'up') {
        px(-6.8, headY + 1, 13.6, 8, hair);
        px(-5.5, headY + 7, 11, 2, hairDark);
      } else if (dir === 'down') {
        px(-6.8, headY + 1, 2.6, 6.5, hair);
        px(4.2, headY + 1, 2.6, 6.5, hair);
      } else if (dir === 'left') {
        px(-1, headY + 1, 7.8, 7, hair);
      } else {
        px(-6.8, headY + 1, 7.8, 7, hair);
      }
    }

    // 8. Accessories (5 free + 8 shop unlockables)
    const acc = avatar.accessory || 'none';
    if (acc === 'glasses') {
      if (dir === 'down') {
        px(-4.2, headY + 3.4, 3.6, 3.2, '#222630');
        px(0.6, headY + 3.4, 3.6, 3.2, '#222630');
        px(-0.8, headY + 4.4, 1.6, 1, '#222630');
        px(-3.5, headY + 4, 2.2, 2, 'rgba(180, 232, 255, 0.55)');
        px(1.3, headY + 4, 2.2, 2, 'rgba(180, 232, 255, 0.55)');
        px(-3.3, headY + 4.1, 0.9, 0.8, '#ffffff');
        px(1.5, headY + 4.1, 0.9, 0.8, '#ffffff');
      } else if (dir === 'left') {
        px(-5, headY + 3.5, 3.4, 3, '#222630');
        px(-4.3, headY + 4.1, 2, 1.8, 'rgba(180, 232, 255, 0.55)');
        px(-1.6, headY + 4.3, 3, 0.9, '#222630');
      } else if (dir === 'right') {
        px(1.6, headY + 3.5, 3.4, 3, '#222630');
        px(2.3, headY + 4.1, 2, 1.8, 'rgba(180, 232, 255, 0.55)');
        px(-1.4, headY + 4.3, 3, 0.9, '#222630');
      }
    } else if (acc === 'sunglasses') {
      // Retro dark pixel shades with crisp diagonal lens glint
      if (dir === 'down') {
        px(-4.6, headY + 3.4, 4.1, 3.1, '#0f172a');
        px(0.5, headY + 3.4, 4.1, 3.1, '#0f172a');
        px(-0.6, headY + 4.1, 1.2, 1, '#0f172a');
        px(-3.9, headY + 3.9, 1.4, 0.8, '#38bdf8');
        px(-3.1, headY + 4.7, 0.9, 0.7, '#ffffff');
        px(1.2, headY + 3.9, 1.4, 0.8, '#38bdf8');
        px(2, headY + 4.7, 0.9, 0.7, '#ffffff');
      } else if (dir === 'left') {
        px(-5.2, headY + 3.4, 3.8, 3, '#0f172a');
        px(-4.5, headY + 4, 1.3, 0.9, '#38bdf8');
        px(-1.4, headY + 4.1, 3.2, 1, '#0f172a');
      } else if (dir === 'right') {
        px(1.4, headY + 3.4, 3.8, 3, '#0f172a');
        px(2.3, headY + 4, 1.3, 0.9, '#38bdf8');
        px(-1.8, headY + 4.1, 3.2, 1, '#0f172a');
      }
    } else if (acc === 'headphones') {
      // Studio over-ear band + teal/slate earcups
      px(-6, headY - 2.6, 12, 1.6, '#2d3748');
      px(-4.5, headY - 3.2, 9, 1.2, '#4a5568');
      if (dir === 'down' || dir === 'up') {
        px(-6.8, headY + 2, 2, 4.5, '#2d3748');
        px(4.8, headY + 2, 2, 4.5, '#2d3748');
        px(-6.5, headY + 3, 1.2, 2.5, '#38d9a9');
        px(5.3, headY + 3, 1.2, 2.5, '#38d9a9');
      } else {
        px(-1.5, headY + 2, 3.2, 4.4, '#2d3748');
        px(-0.8, headY + 2.8, 1.8, 2.8, '#38d9a9');
      }
    } else if (acc === 'cat_ears') {
      // Cute pixel cat-ear headband
      px(-5, headY - 2, 10, 1, '#26232a');
      // Left ear
      px(-5.5, headY - 4.8, 3.2, 3, '#26232a');
      px(-4.8, headY - 5.6, 1.8, 1.2, '#26232a');
      px(-4.7, headY - 4, 1.6, 1.8, '#f79cb4');
      // Right ear
      px(2.3, headY - 4.8, 3.2, 3, '#26232a');
      px(3, headY - 5.6, 1.8, 1.2, '#26232a');
      px(3.1, headY - 4, 1.6, 1.8, '#f79cb4');
    } else if (acc === 'cap') {
      const capColor = '#d94848';
      const capDark = '#a62c2c';
      px(-5.8, headY - 2.8, 11.6, 3.6, capColor);
      px(-4, headY - 3.4, 8, 1.2, '#f06565');
      if (dir === 'down') {
        px(-6.5, headY + 0.4, 13, 1.8, capDark);
        px(-1.5, headY - 1.8, 3, 1.6, '#fff3bf');
      } else if (dir === 'up') {
        px(-5.8, headY + 0.2, 11.6, 1.6, capDark);
        px(-1.5, headY + 0.3, 3, 1.2, '#e9ecef');
      } else if (dir === 'left') {
        px(-8.4, headY + 0.4, 7, 1.6, capDark);
      } else {
        px(1.4, headY + 0.4, 7, 1.6, capDark);
      }
    } else if (acc === 'flower') {
      // Cute pixel sprout & sunlit blossom atop head
      const sway = Math.sin(time * 0.008) * 0.5;
      px(-0.6, headY - 5.2, 1.2, 3.6, '#22c55e');
      px(-2.8 + sway * 0.4, headY - 4.2, 2.4, 1.2, '#4ade80');
      px(0.5 + sway * 0.4, headY - 4.2, 2.4, 1.2, '#16a34a');
      // Petals + center
      px(-2.2 + sway, headY - 7.6, 4.4, 2.4, '#fef08a');
      px(-1.1 + sway, headY - 8.4, 2.2, 4, '#fef08a');
      px(-0.9 + sway, headY - 7, 1.8, 1.6, '#f97316');
    } else if (acc === 'beanie') {
      // Knitted ribbed cuff beanie with soft pom-pom
      px(-5.8, headY - 3.6, 11.6, 3.8, '#e06c4b');
      px(-4.5, headY - 4.6, 9, 1.6, '#ef8566');
      // Ribbed cream cuff
      px(-6.2, headY - 0.5, 12.4, 2, '#f5efe6');
      px(-4.2, headY - 0.5, 1.1, 2, '#d8ccb8');
      px(-1, headY - 0.5, 1.1, 2, '#d8ccb8');
      px(2.4, headY - 0.5, 1.1, 2, '#d8ccb8');
      // Fluffy pom-pom
      px(-1.8, headY - 6.8, 3.6, 2.4, '#f8fafc');
      px(-1.1, headY - 7.3, 2.2, 1, '#e2e8f0');
    } else if (acc === 'beret') {
      // Angled studio artist beret
      const tilt = dir === 'left' ? -1.2 : 1.2;
      px(-6.4 + tilt * 0.5, headY - 3.4, 12.8, 2.6, '#7c3aed');
      px(-5 + tilt, headY - 4.6, 10, 2, '#8b5cf6');
      px(-2.6 + tilt, headY - 4.2, 4.6, 1, '#c4b5fd');
      px(-5.4, headY - 1.1, 10.8, 1.3, '#5b21b6');
      // Tiny top beret stem
      px(-0.5 + tilt, headY - 5.6, 1.2, 1.3, '#5b21b6');
    } else if (acc === 'coffee_hat') {
      // Mini steaming espresso mug balanced on headband
      px(-5.6, headY - 1.8, 11.2, 1.1, '#334155');
      // Mini ceramic mug
      px(-2.6, headY - 6.2, 5.2, 4.6, '#fff7ed');
      px(-2.2, headY - 5.6, 4.4, 1.1, '#6f4225');
      px(-2.6, headY - 2.6, 5.2, 1, '#e2e8f0');
      // Mug handle
      px(2.5, headY - 5.2, 1.4, 2.6, '#fff7ed');
      px(2.7, headY - 4.7, 0.7, 1.6, '#334155');
      // Animated rising mini steam pixel
      const stOff = (time * 0.008) % 3.4;
      px(-0.8 + Math.sin(time * 0.01) * 0.6, headY - 7.4 - stOff, 1.3, 1.3, 'rgba(255,255,255,0.85)');
    } else if (acc === 'wizard_hat') {
      // Starry midnight pixel wizard hat
      px(-7.4, headY - 1.4, 14.8, 2, '#1e1b4b');
      px(-5.6, headY - 2.5, 11.2, 1.4, '#f5b942'); // Gold band
      px(-4.6, headY - 5.2, 9.2, 3, '#312e81');
      px(-3.2, headY - 7.6, 6.4, 2.8, '#312e81');
      px(-1.8, headY - 9.6, 4.2, 2.4, '#1e1b4b');
      px(0.8, headY - 10.6, 2.6, 1.6, '#312e81'); // Curled tip
      // Twinkling golden stars
      px(-2.4, headY - 4.6, 1.3, 1.3, '#fde047');
      px(1.5, headY - 6.4, 1.2, 1.2, '#fef08a');
      if (Math.floor(time / 400) % 2 === 0) {
        px(-0.6, headY - 8.2, 1.1, 1.1, '#fde047');
      }
    } else if (acc === 'crown') {
      // Golden pixel crown with bright ruby centerpiece
      px(-4.8, headY - 3.2, 9.6, 2.2, '#eab308');
      px(-4.8, headY - 5.4, 2.1, 2.6, '#facc15');
      px(-1.2, headY - 6.2, 2.4, 3.4, '#fef08a');
      px(2.7, headY - 5.4, 2.1, 2.6, '#facc15');
      // Base trim & inlaid gems
      px(-4.8, headY - 1.8, 9.6, 1, '#ca8a04');
      px(-0.8, headY - 3.6, 1.6, 1.6, '#ef4444'); // Ruby
      px(-3.6, headY - 3.3, 1.1, 1.1, '#38bdf8'); // Left sapphire
      px(2.5, headY - 3.3, 1.1, 1.1, '#38bdf8'); // Right sapphire
    } else if (acc === 'halo') {
      // Floating golden glowing halo bobbing above head
      const hBob = Math.sin(time * 0.006) * 0.9;
      px(-5.2, headY - 6.8 + hBob, 10.4, 2.4, 'rgba(253, 224, 71, 0.32)');
      px(-4.4, headY - 6.4 + hBob, 8.8, 1.6, '#facc15');
      px(-3.2, headY - 6.2 + hBob, 6.4, 1, '#fffbeb');
      px(-2.4, headY - 5.7 + hBob, 4.8, 0.7, 'rgba(30, 27, 41, 0.45)');
    }
  }

  // Standalone avatar preview helper for Avatar Studio & Pixel Shop modals
  function drawAvatarPreview(ctx, avatar, time, dir = 'down') {
    const w = ctx.canvas.width;
    const h = ctx.canvas.height;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, w, h);

    // Cozy studio pedestal backdrop
    const grad = ctx.createRadialGradient(w / 2, h * 0.56, 10, w / 2, h * 0.56, w * 0.48);
    grad.addColorStop(0, '#2a3448');
    grad.addColorStop(1, '#111622');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Pixel tile floor circle
    ctx.fillStyle = '#c89b6e';
    ctx.beginPath();
    ctx.ellipse(w / 2, h * 0.78, w * 0.32, h * 0.1, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8b6240';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Animated walking trail preview behind avatar when previewing a trail!
    const trail = avatar && avatar.trail ? avatar.trail : 'none';
    if (trail !== 'none') {
      const rainbow = ['#f87171', '#fb923c', '#facc15', '#4ade80', '#38bdf8', '#c084fc'];
      for (let i = 0; i < 6; i++) {
        const phase = ((time * 0.002 + i * 0.18) % 1);
        const tx = w / 2 - 22 - phase * 34 + Math.sin(time * 0.005 + i) * 5;
        const ty = h * 0.72 - i * 4 - phase * 18;
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - phase);
        if (trail === 'sparkles') {
          ctx.fillStyle = i % 2 === 0 ? '#fef08a' : '#38bdf8';
          ctx.fillRect(Math.round(tx), Math.round(ty), 5, 5);
        } else if (trail === 'hearts') {
          ctx.fillStyle = i % 2 === 0 ? '#fb7185' : '#fda4af';
          const hx = Math.round(tx);
          const hy = Math.round(ty);
          ctx.fillRect(hx - 3, hy - 2, 3, 3);
          ctx.fillRect(hx + 1, hy - 2, 3, 3);
          ctx.fillRect(hx - 2, hy, 5, 3);
          ctx.fillRect(hx - 1, hy + 2, 3, 2);
        } else if (trail === 'rainbow') {
          ctx.fillStyle = rainbow[i % rainbow.length];
          ctx.fillRect(Math.round(tx), Math.round(ty), 8, 6);
        }
        ctx.restore();
      }
    }

    const scale = Math.max(3, Math.floor(Math.min(w, h) / 30));
    drawAvatarSprite(ctx, avatar, w / 2, h * 0.77, {
      scale,
      dir,
      state: 'walk',
      time
    });
  }

  // ---- Main Procedural Office Renderer Class ----
  class OfficeRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.ctx.imageSmoothingEnabled = false;

      // Offscreen static map canvas (rendered once for blazing 60fps)
      this.staticCanvas = document.createElement('canvas');
      this.staticCanvas.width = WORLD_W;
      this.staticCanvas.height = WORLD_H;
      this.staticCtx = this.staticCanvas.getContext('2d');
      this.staticCtx.imageSmoothingEnabled = false;

      this.buildStaticMap();

      // Smooth interpolation caches for remote players & NPCs
      this.interpPlayers = new Map();
      this.interpNpcs = new Map();
      this.particles = [];
      this.clickRipple = null;
      this.elevatorOpenRatio = 0;
      this.whiteboardProgress = 0;
      this.lastTickTime = performance.now();
      this.lastAmbientSpawn = 0;
      this.lastTrailSpawn = 0;
      this.rainbowIdx = 0;
      this.buildOverlay = null;

      // Pre-generate deterministic twinkling stars for night windows
      this.stars = [];
      for (let i = 0; i < 42; i++) {
        const win = WINDOWS[i % WINDOWS.length];
        this.stars.push({
          x: win.x + 8 + ((i * 53) % (win.w - 16)),
          y: 22 + ((i * 29) % 30),
          phase: i * 1.17
        });
      }
    }

    // Pre-draw static floor tiles, walls, rugs, and non-depth-sorted decor
    buildStaticMap() {
      const ctx = this.staticCtx;

      // 1. Base Wood Plank Floor (Warm Kairosoft / Gather Town oak planks)
      ctx.fillStyle = '#cfa376';
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);

      const plankH = 16;
      const plankW = 64;
      for (let y = 84; y < WORLD_H - 24; y += plankH) {
        const row = (y / plankH) | 0;
        const offset = (row % 2) * (plankW / 2);
        for (let x = 16 - offset; x < WORLD_W - 16; x += plankW) {
          const hash = ((x * 73 + y * 137) >>> 0) % 5;
          const colors = ['#cfa376', '#c89b6e', '#d5ab7f', '#c59668', '#d1a679'];
          ctx.fillStyle = colors[hash];
          ctx.fillRect(x, y, plankW, plankH);
          // Subtle plank seam
          ctx.fillStyle = 'rgba(122, 82, 46, 0.22)';
          ctx.fillRect(x, y + plankH - 1, plankW, 1);
          ctx.fillRect(x + plankW - 1, y, 1, plankH);
        }
      }

      // 2. Zone Floor Treatments
      // Breakroom Checkered Kitchen Tile (Top-Right: 1110..1576, 88..452)
      const tileSize = 24;
      for (let y = 88; y < 462; y += tileSize) {
        for (let x = 1110; x < WORLD_W - 24; x += tileSize) {
          const isAlt = (((x / tileSize) | 0) + ((y / tileSize) | 0)) % 2 === 0;
          ctx.fillStyle = isAlt ? '#eadac3' : '#dcc3a1';
          ctx.fillRect(x, y, tileSize, tileSize);
        }
      }
      // Subtle floor transition strip between workspace wood and breakroom tile
      ctx.fillStyle = '#9d7450';
      ctx.fillRect(1108, 88, 4, 384);

      // Glass Meeting Room Carpet (Bottom-Right: 1116..1576, 480..876)
      ctx.fillStyle = '#9aaec2';
      ctx.fillRect(1116, 480, 460, 396);
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      for (let y = 480; y < 876; y += 20) {
        ctx.fillRect(1116, y, 460, 1);
      }
      for (let x = 1116; x < 1576; x += 20) {
        ctx.fillRect(x, 480, 1, 396);
      }

      // Ping-Pong / Arcade Corner Chill Mat (Bottom-Left: 32..292, 582..868)
      this.drawPixelRug(ctx, 32, 582, 260, 286, '#2d354f', '#3d4a70', '#4fd1c5');
      // Subtle retro grid lines on arcade zone rug
      ctx.fillStyle = 'rgba(79, 209, 197, 0.08)';
      for (let gx = 48; gx < 280; gx += 24) ctx.fillRect(gx, 594, 2, 262);
      for (let gy = 598; gy < 856; gy += 24) ctx.fillRect(44, gy, 236, 2);

      // Subtle Zone Floor Labels (ultra clean, low contrast architectural stencils)
      ctx.save();
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(82, 56, 36, 0.35)';
      ctx.fillText('OPEN WORKSPACE', 660, 444);
      ctx.fillStyle = 'rgba(92, 68, 46, 0.42)';
      ctx.fillText('COFFEE BAR & LOUNGE', 1295, 222);
      ctx.fillStyle = 'rgba(35, 52, 72, 0.42)';
      ctx.fillText('MEETING ROOM', 1355, 856);
      ctx.fillStyle = 'rgba(130, 230, 220, 0.45)';
      ctx.fillText('ARCADE & PING-PONG', 162, 606);
      ctx.restore();

      // 3. Outer Architectural Walls
      // Top interior wall panel (y: 0..92)
      ctx.fillStyle = '#262124';
      ctx.fillRect(0, 0, WORLD_W, 14);
      ctx.fillStyle = '#e7dcc8';
      ctx.fillRect(24, 14, WORLD_W - 48, 66);
      // Wainscoting / Baseboard along top wall
      ctx.fillStyle = '#a47d58';
      ctx.fillRect(24, 76, WORLD_W - 48, 12);
      ctx.fillStyle = '#75553a';
      ctx.fillRect(24, 88, WORLD_W - 48, 4);
      // Soft shadow cast onto floor by top wall
      ctx.fillStyle = 'rgba(38, 26, 18, 0.16)';
      ctx.fillRect(24, 92, WORLD_W - 48, 8);

      // Left, Right & Bottom solid walls
      ctx.fillStyle = '#2c2529';
      ctx.fillRect(0, 0, 24, WORLD_H);
      ctx.fillRect(WORLD_W - 24, 0, 24, WORLD_H);
      ctx.fillRect(0, WORLD_H - 24, WORLD_W, 24);

      // Inner warm trim along walls
      ctx.fillStyle = '#5c493e';
      ctx.fillRect(20, 14, 4, WORLD_H - 34);
      ctx.fillRect(WORLD_W - 24, 14, 4, WORLD_H - 34);
      ctx.fillRect(20, WORLD_H - 24, WORLD_W - 40, 4);

      // 4. Wall Decor along Top Wall
      // Bulletin Board in Lobby (x: 42..126, y: 24..68)
      ctx.fillStyle = '#7d5533';
      ctx.fillRect(42, 24, 84, 44);
      ctx.fillStyle = '#c4925c';
      ctx.fillRect(46, 28, 76, 36);
      // Tiny colorful sticky notes on bulletin board
      const notes = [
        [52, 33, '#ffe066'], [66, 35, '#ff8787'], [82, 32, '#74c0fc'],
        [98, 36, '#8ce99a'], [58, 47, '#ffd8a8'], [78, 48, '#e599f7'], [96, 49, '#ffe066']
      ];
      for (const [nx, ny, col] of notes) {
        ctx.fillStyle = col;
        ctx.fillRect(nx, ny, 10, 10);
      }

      // Breakroom CAFE neon/wood sign
      ctx.fillStyle = '#3d281f';
      ctx.fillRect(1474, 26, 72, 30);
      ctx.strokeStyle = '#f4a261';
      ctx.lineWidth = 2;
      ctx.strokeRect(1476, 28, 68, 26);
      ctx.fillStyle = '#ffe8c2';
      ctx.font = 'bold 14px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('CAFE', 1510, 46);

      // 5. Static Lobby Furniture
      // Lobby Waiting Bench (46..124, 114..156)
      this.drawShadowRect(ctx, 46, 114, 78, 42);
      ctx.fillStyle = '#6c4932';
      ctx.fillRect(46, 114, 78, 40);
      ctx.fillStyle = '#d4825a';
      ctx.fillRect(50, 120, 70, 28);
      ctx.fillStyle = '#b96943';
      ctx.fillRect(50, 142, 70, 6);
      ctx.fillStyle = '#e39a75';
      ctx.fillRect(52, 122, 20, 16);
      ctx.fillRect(75, 122, 20, 16);
      ctx.fillRect(98, 122, 20, 16);

      // Water Cooler (218..254, 98..144)
      this.drawShadowRect(ctx, 218, 98, 34, 44);
      ctx.fillStyle = '#e9ecef';
      ctx.fillRect(220, 114, 30, 28);
      ctx.fillStyle = '#ced4da';
      ctx.fillRect(220, 134, 30, 8);
      ctx.fillStyle = '#74c0fc';
      ctx.fillRect(224, 98, 22, 18);
      ctx.fillStyle = '#a5d8ff';
      ctx.fillRect(226, 100, 8, 12);
      ctx.fillStyle = '#e05a4f';
      ctx.fillRect(228, 122, 5, 4);
      ctx.fillStyle = '#3b7dd8';
      ctx.fillRect(237, 122, 5, 4);

      // 6. Breakroom Static Counter, Snacks, Fridge, Sofas & Tables
      // Countertop (1155..1460, 94..156)
      this.drawShadowRect(ctx, 1155, 94, 305, 62);
      ctx.fillStyle = '#6f4e37';
      ctx.fillRect(1155, 94, 305, 62);
      ctx.fillStyle = '#f3e5d0';
      ctx.fillRect(1159, 98, 297, 44);
      ctx.fillStyle = '#d9c2a3';
      ctx.fillRect(1159, 138, 297, 4);
      ctx.fillStyle = '#583b28';
      ctx.fillRect(1155, 144, 305, 12);
      // Counter cabinets
      for (let cx = 1165; cx < 1445; cx += 48) {
        ctx.strokeStyle = '#3f281a';
        ctx.lineWidth = 2;
        ctx.strokeRect(cx, 146, 42, 8);
      }
      // Stacked coffee mugs left of espresso machine
      for (let m = 0; m < 3; m++) {
        ctx.fillStyle = ['#ffffff', '#ffe066', '#ff8787'][m];
        ctx.fillRect(1172 + m * 11, 112, 8, 10);
      }
      // Snack pastry tray & colorful pixel donuts (1302..1372)
      ctx.fillStyle = '#8b5e3c';
      ctx.fillRect(1306, 108, 62, 26);
      const donutCols = ['#f783ac', '#ffd43b', '#8d5524', '#74c0fc', '#ffa94d', '#b197fc'];
      for (let i = 0; i < 6; i++) {
        const dx = 1314 + (i % 3) * 18;
        const dy = 114 + ((i / 3) | 0) * 12;
        ctx.fillStyle = '#e0ac69';
        ctx.fillRect(dx, dy, 10, 8);
        ctx.fillStyle = donutCols[i];
        ctx.fillRect(dx + 1, dy, 8, 5);
        ctx.fillStyle = '#8b5e3c';
        ctx.fillRect(dx + 4, dy + 2, 2, 2);
      }
      // Microwave / Toaster oven (1384..1444)
      ctx.fillStyle = '#495057';
      ctx.fillRect(1386, 104, 56, 30);
      ctx.fillStyle = '#212529';
      ctx.fillRect(1390, 108, 36, 22);
      ctx.fillStyle = '#63e6be';
      ctx.fillRect(1430, 110, 8, 5);

      // Breakroom Mini/Full Fridge (1472..1546, 94..160)
      this.drawShadowRect(ctx, 1472, 94, 74, 66);
      ctx.fillStyle = '#dee2e6';
      ctx.fillRect(1472, 94, 74, 64);
      ctx.fillStyle = '#f8f9fa';
      ctx.fillRect(1476, 98, 66, 54);
      ctx.fillStyle = '#adb5bd';
      ctx.fillRect(1476, 144, 66, 10);
      // Fridge handle & cute colorful magnets
      ctx.fillStyle = '#495057';
      ctx.fillRect(1480, 112, 4, 24);
      ctx.fillStyle = '#ff6b6b';
      ctx.fillRect(1502, 110, 6, 6);
      ctx.fillStyle = '#339af0';
      ctx.fillRect(1516, 118, 6, 6);
      ctx.fillStyle = '#51cf66';
      ctx.fillRect(1506, 126, 8, 6);

      // Breakroom Bistro Table & Stools (1168..1234, 302..354)
      this.drawShadowRect(ctx, 1168, 302, 66, 52);
      // Stools
      ctx.fillStyle = '#d98a4e';
      ctx.fillRect(1148, 318, 16, 18);
      ctx.fillRect(1238, 318, 16, 18);
      ctx.fillStyle = '#7f5539';
      ctx.fillRect(1168, 302, 66, 52);
      ctx.fillStyle = '#b07d52';
      ctx.fillRect(1172, 306, 58, 42);
      // Coffee mug on bistro table
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(1196, 320, 8, 8);
      ctx.fillStyle = '#6f4225';
      ctx.fillRect(1198, 322, 4, 4);

      // Breakroom Cozy Lounge Sofas & Coffee Table
      // Top Sofa (1368..1518, 244..292)
      this.drawShadowRect(ctx, 1368, 244, 150, 48);
      ctx.fillStyle = '#2b5d66';
      ctx.fillRect(1368, 244, 150, 46);
      ctx.fillStyle = '#3e7f8a';
      ctx.fillRect(1376, 256, 134, 30);
      // Cushions
      ctx.fillStyle = '#4c96a2';
      ctx.fillRect(1380, 260, 40, 22);
      ctx.fillRect(1423, 260, 40, 22);
      ctx.fillRect(1466, 260, 40, 22);
      // Throw pillow
      ctx.fillStyle = '#f4a261';
      ctx.fillRect(1384, 258, 14, 14);

      // Right Sofa (1502..1550, 302..406)
      this.drawShadowRect(ctx, 1502, 302, 48, 104);
      ctx.fillStyle = '#2b5d66';
      ctx.fillRect(1502, 302, 46, 104);
      ctx.fillStyle = '#3e7f8a';
      ctx.fillRect(1506, 310, 32, 88);
      ctx.fillStyle = '#4c96a2';
      ctx.fillRect(1508, 314, 24, 38);
      ctx.fillRect(1508, 356, 24, 38);
      ctx.fillStyle = '#e9c46a';
      ctx.fillRect(1514, 376, 14, 14);

      // Low Coffee Table (1380..1480, 316..362)
      this.drawShadowRect(ctx, 1380, 316, 100, 46);
      ctx.fillStyle = '#6f4a2d';
      ctx.fillRect(1380, 316, 100, 46);
      ctx.fillStyle = '#9c6e46';
      ctx.fillRect(1384, 320, 92, 36);
      // Magazine & mug
      ctx.fillStyle = '#f8f9fa';
      ctx.fillRect(1396, 328, 20, 14);
      ctx.fillStyle = '#ff6b6b';
      ctx.fillRect(1398, 330, 16, 5);
      ctx.fillStyle = '#ffe066';
      ctx.fillRect(1450, 334, 8, 8);

      // 7. Glass Meeting Room Conference Table & Chairs (1248..1462, 618..736)
      // Conference chairs around table
      const confChairs = [
        [1276, 594], [1346, 594], [1416, 594],
        [1276, 742], [1346, 742], [1416, 742],
        [1220, 666], [1470, 666]
      ];
      for (const [cx, cy] of confChairs) {
        ctx.fillStyle = 'rgba(20, 26, 36, 0.22)';
        ctx.fillRect(cx + 2, cy + 4, 24, 20);
        ctx.fillStyle = '#334155';
        ctx.fillRect(cx, cy, 24, 20);
        ctx.fillStyle = '#475569';
        ctx.fillRect(cx + 3, cy + 3, 18, 14);
      }

      // Conference Table
      this.drawShadowRect(ctx, 1248, 618, 214, 118);
      ctx.fillStyle = '#6b472b';
      ctx.fillRect(1248, 618, 214, 118);
      ctx.fillStyle = '#a4754d';
      ctx.fillRect(1254, 624, 202, 102);
      ctx.fillStyle = '#b4845a';
      ctx.fillRect(1260, 630, 190, 90);
      // Center conference spider phone + closed laptops + notepad
      ctx.fillStyle = '#262b33';
      ctx.fillRect(1344, 666, 22, 18);
      ctx.fillStyle = '#38d9a9';
      ctx.fillRect(1352, 673, 6, 4);
      // Laptops on conference table
      ctx.fillStyle = '#ced4da';
      ctx.fillRect(1278, 638, 26, 18);
      ctx.fillRect(1408, 694, 26, 18);
      ctx.fillStyle = '#fff9db';
      ctx.fillRect(1414, 638, 16, 20);

      // 8. Ping-Pong Table Base & Beanbag (Bottom-Left)
      // Ping-Pong Table (82..218, 632..714)
      this.drawShadowRect(ctx, 82, 632, 136, 82);
      ctx.fillStyle = '#1b3d6e';
      ctx.fillRect(82, 632, 136, 82);
      ctx.fillStyle = '#2563eb';
      ctx.fillRect(86, 636, 128, 70);
      // Crisp white court lines
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(88, 638, 124, 2);
      ctx.fillRect(88, 702, 124, 2);
      ctx.fillRect(88, 638, 2, 66);
      ctx.fillRect(210, 638, 2, 66);
      ctx.fillRect(88, 670, 124, 2);
      // Center Net
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(148, 630, 4, 82);
      ctx.fillStyle = '#94a3b8';
      for (let ny = 634; ny < 708; ny += 6) {
        ctx.fillRect(149, ny, 2, 3);
      }
      // Resting Ping-Pong Paddles
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(94, 650, 10, 12);
      ctx.fillStyle = '#d4a373';
      ctx.fillRect(91, 658, 4, 6);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(196, 676, 10, 12);
      ctx.fillStyle = '#d4a373';
      ctx.fillRect(205, 682, 4, 6);

      // Cozy Beanbag Chair (226..274, 792..842)
      ctx.fillStyle = 'rgba(15, 18, 30, 0.35)';
      ctx.beginPath();
      ctx.ellipse(250, 826, 26, 20, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e05a4f';
      ctx.beginPath();
      ctx.ellipse(250, 818, 24, 20, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f0796f';
      ctx.beginPath();
      ctx.ellipse(246, 813, 14, 11, 0, 0, Math.PI * 2);
      ctx.fill();

      // 9. Bottom Decorative Bookshelves (380..540 & 780..940, y: 836..872)
      this.drawBookshelf(ctx, 380, 836, 160, 36);
      this.drawBookshelf(ctx, 780, 836, 160, 36);

      // 10. Elevator Lobby Frame Trim
      ctx.fillStyle = '#3f4552';
      ctx.fillRect(10, 362, 118, 156);
      ctx.fillStyle = '#60697a';
      ctx.fillRect(14, 366, 110, 148);
    }

    setBuildOverlay(cfg) {
      this.buildOverlay = cfg && cfg.active ? cfg : null;
    }

    drawDynamicRug(ctx, rug) {
      const theme = RUG_THEMES[rug.variant] || RUG_THEMES.sage;
      this.drawPixelRug(ctx, rug.x, rug.y, rug.w, rug.h, theme.main, theme.border, theme.accent);
      if (rug.id === 'rug_welcome' && rug.w >= 100 && rug.h >= 60) {
        ctx.fillStyle = theme.accent;
        ctx.font = 'bold 11px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('WELCOME', Math.round(rug.x + rug.w / 2), Math.round(rug.y + rug.h / 2 + 4));
      }
    }

    drawNotePlaque(ctx, note) {
      const text = String(note.text || 'TEAM ZONE').toUpperCase();
      ctx.save();
      ctx.font = 'bold 11px monospace';
      const tw = ctx.measureText(text).width;
      const pw = Math.max(82, Math.round(tw + 24));
      const ph = 24;
      const px = Math.round(note.x - pw / 2);
      const py = Math.round(note.y - ph / 2);

      const palettes = {
        dark: { bg: 'rgba(15, 23, 42, 0.88)', border: '#64748b', text: '#f1f5f9', dot: '#94a3b8' },
        amber: { bg: 'rgba(42, 27, 12, 0.9)', border: '#f5b942', text: '#fef3c7', dot: '#fbbf24' },
        cyan: { bg: 'rgba(10, 32, 46, 0.9)', border: '#38bdf8', text: '#e0f2fe', dot: '#38bdf8' }
      };
      const pal = palettes[note.style] || palettes.dark;

      ctx.fillStyle = 'rgba(12, 16, 26, 0.28)';
      this.roundRect(ctx, px + 2, py + 3, pw, ph, 5);
      ctx.fill();

      ctx.fillStyle = pal.bg;
      this.roundRect(ctx, px, py, pw, ph, 5);
      ctx.fill();
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Corner architectural rivets
      ctx.fillStyle = pal.dot;
      ctx.fillRect(px + 5, py + Math.round(ph / 2) - 1, 2, 2);
      ctx.fillRect(px + pw - 7, py + Math.round(ph / 2) - 1, 2, 2);

      ctx.fillStyle = pal.text;
      ctx.textAlign = 'center';
      ctx.fillText(text, Math.round(note.x), Math.round(py + 15.5));
      ctx.restore();
    }

    drawPixelRug(ctx, x, y, w, h, mainCol, borderCol, accentCol) {
      ctx.fillStyle = 'rgba(30, 20, 14, 0.14)';
      ctx.fillRect(x + 3, y + 3, w, h);
      ctx.fillStyle = borderCol;
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = mainCol;
      ctx.fillRect(x + 6, y + 6, w - 12, h - 12);
      ctx.fillStyle = accentCol;
      ctx.fillRect(x + 10, y + 10, w - 20, 2);
      ctx.fillRect(x + 10, y + h - 12, w - 20, 2);
      ctx.fillRect(x + 10, y + 10, 2, h - 20);
      ctx.fillRect(x + w - 12, y + 10, 2, h - 20);
    }

    drawShadowRect(ctx, x, y, w, h) {
      ctx.fillStyle = 'rgba(32, 20, 12, 0.22)';
      ctx.fillRect(x + 4, y + 6, w, h);
    }

    drawBookshelf(ctx, x, y, w, h) {
      this.drawShadowRect(ctx, x, y, w, h);
      ctx.fillStyle = '#5c3c24';
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = '#7c5334';
      ctx.fillRect(x + 4, y + 4, w - 8, h - 8);
      const bookCols = ['#e05a4f', '#3b7dd8', '#4fa872', '#e5a93b', '#8c63cc', '#f8f9fa', '#2fa4a9'];
      for (let bx = x + 8; bx < x + w - 12; bx += 10) {
        const col = bookCols[((bx * 13) >>> 0) % bookCols.length];
        ctx.fillStyle = col;
        ctx.fillRect(bx, y + 6, 8, h - 14);
        ctx.fillStyle = 'rgba(0,0,0,0.2)';
        ctx.fillRect(bx + 6, y + 6, 2, h - 14);
      }
    }

    drawPlant(ctx, cx, cy, style) {
      ctx.fillStyle = 'rgba(20, 14, 10, 0.22)';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 12, 16, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      // Terracotta pot
      ctx.fillStyle = '#b55d3b';
      ctx.fillRect(cx - 10, cy, 20, 14);
      ctx.fillStyle = '#cc704b';
      ctx.fillRect(cx - 12, cy - 3, 24, 5);
      ctx.fillStyle = '#523624';
      ctx.fillRect(cx - 8, cy - 1, 16, 3);

      // Crisp pixel foliage (tall ficus, round monstera, or desert cactus)
      if (style === 'tall') {
        ctx.fillStyle = '#2d6a4f';
        ctx.fillRect(cx - 12, cy - 22, 24, 18);
        ctx.fillRect(cx - 8, cy - 30, 16, 12);
        ctx.fillStyle = '#40916c';
        ctx.fillRect(cx - 14, cy - 16, 12, 10);
        ctx.fillRect(cx + 2, cy - 20, 12, 12);
        ctx.fillStyle = '#74c69d';
        ctx.fillRect(cx - 6, cy - 26, 8, 8);
        ctx.fillRect(cx + 4, cy - 18, 6, 6);
      } else if (style === 'cactus') {
        // Ribbed pixel saguaro cactus with twin arms and tiny coral blossom
        ctx.fillStyle = '#2f855a';
        ctx.fillRect(cx - 5, cy - 26, 10, 26);
        ctx.fillRect(cx - 12, cy - 18, 7, 5);
        ctx.fillRect(cx - 12, cy - 24, 5, 8);
        ctx.fillRect(cx + 5, cy - 15, 7, 5);
        ctx.fillRect(cx + 7, cy - 22, 5, 9);
        // Lighter green vertical highlights & spines
        ctx.fillStyle = '#48bb78';
        ctx.fillRect(cx - 2, cy - 25, 3, 23);
        ctx.fillRect(cx - 10, cy - 23, 2, 6);
        ctx.fillRect(cx + 9, cy - 21, 2, 6);
        // Tiny pink/coral blossom atop cactus
        ctx.fillStyle = '#fb7185';
        ctx.fillRect(cx - 3, cy - 30, 6, 4);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(cx - 1, cy - 29, 2, 2);
      } else {
        // Monstera / lush broad-leaf potted plant
        ctx.fillStyle = '#2d6a4f';
        ctx.fillRect(cx - 14, cy - 16, 28, 15);
        ctx.fillStyle = '#40916c';
        ctx.fillRect(cx - 11, cy - 20, 22, 12);
        ctx.fillStyle = '#74c69d';
        ctx.fillRect(cx - 7, cy - 18, 8, 5);
        ctx.fillRect(cx + 2, cy - 14, 7, 4);
        // Leaf split notches
        ctx.fillStyle = '#1b4332';
        ctx.fillRect(cx - 10, cy - 12, 3, 2);
        ctx.fillRect(cx + 7, cy - 11, 3, 2);
      }
    }

    // ---- Dynamic North Windows Sky (Time of Day) ----
    drawWindows(ctx, time, daylight) {
      for (const win of WINDOWS) {
        const y = 18;
        const h = 50;

        // Sky vertical gradient
        const grad = ctx.createLinearGradient(0, y, 0, y + h);
        grad.addColorStop(0, daylight.skyTop);
        grad.addColorStop(1, daylight.skyBottom);
        ctx.fillStyle = grad;
        ctx.fillRect(win.x, y, win.w, h);

        // Distant pixel city skyline silhouette at bottom of window
        ctx.fillStyle = daylight.phase === 'night' ? '#131b33' : 'rgba(55, 72, 102, 0.35)';
        for (let bx = win.x + 6; bx < win.x + win.w - 14; bx += 22) {
          const bh = 12 + (((bx * 17) >>> 0) % 18);
          ctx.fillRect(bx, y + h - bh, 16, bh);
          // Warm tiny city building windows at night / evening
          if (daylight.stars > 0) {
            ctx.fillStyle = 'rgba(255, 224, 130, 0.75)';
            for (let wy = y + h - bh + 4; wy < y + h - 4; wy += 6) {
              if (((bx + wy) % 3) !== 0) ctx.fillRect(bx + 3, wy, 3, 3);
              if (((bx + wy) % 2) === 0) ctx.fillRect(bx + 10, wy, 3, 3);
            }
            ctx.fillStyle = daylight.phase === 'night' ? '#131b33' : 'rgba(55, 72, 102, 0.35)';
          }
        }

        // Drifting pixel clouds (day/sunset) or twinkling stars & moon (night)
        if (daylight.stars > 0.5) {
          for (const st of this.stars) {
            if (st.x >= win.x + 4 && st.x <= win.x + win.w - 4) {
              const twinkle = 0.45 + 0.55 * Math.sin(time * 0.004 + st.phase);
              ctx.fillStyle = `rgba(255, 250, 220, ${twinkle.toFixed(2)})`;
              ctx.fillRect(st.x, st.y, 2, 2);
            }
          }
          // Crescent moon in middle window
          if (win.x === 620) {
            ctx.fillStyle = '#fff3bf';
            ctx.fillRect(win.x + 148, y + 8, 12, 12);
            ctx.fillStyle = daylight.skyTop;
            ctx.fillRect(win.x + 152, y + 6, 10, 10);
          }
        } else {
          // Drifting clouds
          const drift = ((time * 0.008) % (win.w + 48)) - 40;
          const cx = win.x + drift;
          ctx.save();
          ctx.beginPath();
          ctx.rect(win.x, y, win.w, h);
          ctx.clip();
          ctx.fillStyle = daylight.phase === 'evening' ? 'rgba(255, 214, 175, 0.75)' : 'rgba(255, 255, 255, 0.78)';
          ctx.fillRect(Math.round(cx), y + 10, 32, 8);
          ctx.fillRect(Math.round(cx + 6), y + 6, 18, 6);
          const cx2 = win.x + ((drift + win.w * 0.55) % (win.w + 48)) - 40;
          ctx.fillRect(Math.round(cx2), y + 20, 26, 7);
          ctx.fillRect(Math.round(cx2 + 5), y + 17, 14, 5);
          ctx.restore();
        }

        // Crisp Window Frame & Mullions
        ctx.strokeStyle = '#5c493e';
        ctx.lineWidth = 4;
        ctx.strokeRect(win.x, y, win.w, h);
        ctx.fillStyle = '#5c493e';
        ctx.fillRect(win.x + Math.floor(win.w / 2) - 2, y, 4, h);
        // Glass sheen
        ctx.fillStyle = 'rgba(255,255,255,0.18)';
        ctx.fillRect(win.x + 8, y + 4, 14, h - 8);
        // Sill
        ctx.fillStyle = '#c4a684';
        ctx.fillRect(win.x - 4, y + h, win.w + 8, 5);
      }
    }

    // ---- Entrance Elevator (Sliding Steel Doors) ----
    drawElevator(ctx, dt, isOpen, time) {
      const target = isOpen ? 1 : 0;
      this.elevatorOpenRatio += (target - this.elevatorOpenRatio) * Math.min(1, dt * 6.5);

      const x = 18;
      const y = 374;
      const w = 104;
      const h = 132;

      // Elevator warm carpeted cab interior
      ctx.fillStyle = '#3f352f';
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = '#e9d8a6';
      ctx.fillRect(x + 8, y + 12, w - 16, h - 24);
      // Warm interior glow when open
      if (this.elevatorOpenRatio > 0.05) {
        ctx.fillStyle = `rgba(255, 241, 184, ${(this.elevatorOpenRatio * 0.35).toFixed(2)})`;
        ctx.fillRect(x + w - 4, y + 10, 50, h - 20);
      }

      // Sliding twin metallic steel doors on right side (slide apart vertically!)
      const doorHalfH = 54;
      const slideOffset = Math.round(this.elevatorOpenRatio * 44);
      // Upper door leaf
      ctx.fillStyle = '#9aa5b4';
      ctx.fillRect(x + w - 16, y + 12 - slideOffset * 0.25, 16, Math.max(8, doorHalfH - slideOffset));
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(x + w - 13, y + 14 - slideOffset * 0.25, 4, Math.max(4, doorHalfH - slideOffset - 4));
      // Lower door leaf
      const lowerH = Math.max(8, doorHalfH - slideOffset);
      ctx.fillStyle = '#9aa5b4';
      ctx.fillRect(x + w - 16, y + h - 12 - lowerH + slideOffset * 0.25, 16, lowerH);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(x + w - 13, y + h - 10 - lowerH + slideOffset * 0.25, 4, Math.max(4, lowerH - 4));

      // Elevator floor indicator header above cab
      ctx.fillStyle = '#1e242e';
      ctx.fillRect(36, 352, 68, 18);
      ctx.fillStyle = isOpen ? '#51cf66' : '#ffd43b';
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(isOpen ? '▲ F12' : '• F12', 70, 365);

      // Call button LED beside door
      ctx.fillStyle = '#2d3748';
      ctx.fillRect(126, 492, 10, 16);
      ctx.fillStyle = isOpen || Math.sin(time * 0.005) > 0.3 ? '#51cf66' : '#f59f00';
      ctx.fillRect(129, 496, 4, 4);
    }

    // ---- Breakroom Espresso Machine ----
    drawEspressoMachine(ctx, time) {
      const x = 1214;
      const y = 96;
      // Red/Chrome retro commercial espresso bar
      ctx.fillStyle = '#b91c1c';
      ctx.fillRect(x, y, 68, 42);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(x + 4, y + 2, 60, 16);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(x + 6, y + 18, 56, 20);
      // Twin group heads
      ctx.fillStyle = '#334155';
      ctx.fillRect(x + 14, y + 20, 14, 8);
      ctx.fillRect(x + 40, y + 20, 14, 8);
      // Waiting cups underneath
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x + 17, y + 30, 8, 7);
      ctx.fillRect(x + 43, y + 30, 8, 7);
      // Dripping espresso stream
      ctx.fillStyle = '#5c3317';
      ctx.fillRect(x + 20, y + 28, 2, 3);
      // Blinking ready LED
      ctx.fillStyle = Math.floor(time / 500) % 2 === 0 ? '#4ade80' : '#16a34a';
      ctx.fillRect(x + 56, y + 7, 5, 5);
    }

    // ---- Glass Meeting Room Whiteboard (Dynamic Diagrams when 2+ Players!) ----
    drawWhiteboard(ctx, dt, meetingActive, time) {
      const target = meetingActive ? 1 : 0;
      this.whiteboardProgress += (target - this.whiteboardProgress) * Math.min(1, dt * 3.5);

      const x = 1218;
      const y = 486;
      const w = 274;
      const h = 50;

      // Board aluminum frame
      ctx.fillStyle = '#475569';
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(x + 4, y + 4, w - 8, h - 10);
      // Marker tray
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(x + 30, y + h - 5, w - 60, 4);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(x + 46, y + h - 6, 12, 3);
      ctx.fillStyle = '#3b82f6';
      ctx.fillRect(x + 64, y + h - 6, 12, 3);
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(x + 82, y + h - 6, 12, 3);

      if (this.whiteboardProgress < 0.06) {
        // Subtle idle doodle when room has <2 people
        ctx.fillStyle = 'rgba(100, 116, 139, 0.35)';
        ctx.font = 'bold 10px monospace';
        ctx.textAlign = 'left';
        ctx.fillText('MEETING BOARD • WALK IN WITH 2+ TO SYNC', x + 16, y + 27);
        return;
      }

      // Animated pixel architecture diagrams when 2+ players are inside!
      ctx.save();
      ctx.globalAlpha = Math.min(1, this.whiteboardProgress);

      // 1. Flowchart boxes + arrows (Left side)
      ctx.fillStyle = '#3b82f6';
      ctx.fillRect(x + 14, y + 10, 28, 12);
      ctx.fillStyle = '#8b5cf6';
      ctx.fillRect(x + 56, y + 10, 28, 12);
      ctx.fillStyle = '#10b981';
      ctx.fillRect(x + 36, y + 28, 32, 11);
      // Connectors
      ctx.fillStyle = '#334155';
      ctx.fillRect(x + 42, y + 15, 14, 2);
      ctx.fillRect(x + 68, y + 22, 2, 11);
      ctx.fillRect(x + 26, y + 22, 2, 11);
      ctx.fillRect(x + 26, y + 32, 10, 2);

      // 2. Live Ascending Bar Chart (Center)
      const bars = [12, 18, 15, 24, 29];
      const barCols = ['#f59e0b', '#fb923c', '#38bdf8', '#4ade80', '#22c55e'];
      for (let i = 0; i < bars.length; i++) {
        const pulse = Math.round(Math.sin(time * 0.005 + i) * 2);
        const bh = Math.max(6, Math.round((bars[i] + pulse) * this.whiteboardProgress));
        ctx.fillStyle = barCols[i];
        ctx.fillRect(x + 114 + i * 13, y + 40 - bh, 9, bh);
      }
      ctx.fillStyle = '#64748b';
      ctx.fillRect(x + 110, y + 40, 70, 2);

      // 3. Sprint Sticky Notes + Live Indicator (Right)
      ctx.fillStyle = '#fde047';
      ctx.fillRect(x + 196, y + 10, 14, 12);
      ctx.fillStyle = '#fca5a5';
      ctx.fillRect(x + 214, y + 10, 14, 12);
      ctx.fillStyle = '#86efac';
      ctx.fillRect(x + 196, y + 25, 14, 12);
      ctx.fillStyle = '#93c5fd';
      ctx.fillRect(x + 214, y + 25, 14, 12);

      // Pulsing LIVE badge
      if (Math.floor(time / 450) % 2 === 0) {
        ctx.fillStyle = '#22c55e';
        ctx.fillRect(x + 240, y + 12, 22, 10);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 8px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('SYNC', x + 251, y + 20);
      }

      ctx.restore();
    }

    // ---- Ping-Pong Rally & Retro Arcade Cabinets ----
    drawArcadeAndPingPong(ctx, players, time) {
      // Check if anyone is near Ping-Pong table
      let playingPingPong = false;
      for (const p of players) {
        if (pointInRect(p.x, p.y, ZONES.pingPongNear)) {
          playingPingPong = true;
          break;
        }
      }

      // Ping-Pong Ball
      if (playingPingPong) {
        const rally = (time * 0.0048) % 2;
        const t = rally <= 1 ? rally : 2 - rally;
        const bx = lerp(96, 204, t);
        const by = 668 + Math.sin(time * 0.009) * 18;
        const bounce = Math.abs(Math.sin(t * Math.PI * 2)) * 10;
        ctx.fillStyle = 'rgba(0,0,0,0.28)';
        ctx.fillRect(Math.round(bx), Math.round(by + 3), 5, 3);
        ctx.fillStyle = '#fffbeb';
        ctx.fillRect(Math.round(bx), Math.round(by - bounce), 5, 5);
      } else {
        ctx.fillStyle = '#fffbeb';
        ctx.fillRect(128, 658, 5, 5);
      }

      // Arcade Cabinet 1 (Vertical along left wall: 34..78, 746..838)
      this.drawArcadeCabinet(ctx, 34, 746, 44, 92, '#7c3aed', '#38bdf8', time, 0);
      // Arcade Cabinet 2 (Bottom-left facing up: 94..154, 804..858)
      this.drawArcadeCabinet(ctx, 94, 804, 60, 54, '#db2777', '#facc15', time, 1);
    }

    drawArcadeCabinet(ctx, x, y, w, h, bodyCol, accentCol, time, variant) {
      this.drawShadowRect(ctx, x, y, w, h);
      ctx.fillStyle = '#1e1b2e';
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = bodyCol;
      ctx.fillRect(x + 3, y + 3, w - 6, h - 6);
      // Glowing CRT Screen
      const sx = x + 8;
      const sy = y + 10;
      const sw = w - 16;
      const sh = Math.min(28, h - 24);
      ctx.fillStyle = '#090d16';
      ctx.fillRect(sx, sy, sw, sh);

      // Animated pixel mini-game inside CRT!
      const frame = Math.floor(time / 240);
      if (variant === 0) {
        // Tiny space invaders marching
        const ox = (frame % 4) * 2;
        ctx.fillStyle = '#4ade80';
        ctx.fillRect(sx + 4 + ox, sy + 5, 4, 3);
        ctx.fillRect(sx + 12 + ox, sy + 5, 4, 3);
        ctx.fillStyle = '#f472b6';
        ctx.fillRect(sx + 8 + ox, sy + 11, 4, 3);
        ctx.fillStyle = accentCol;
        ctx.fillRect(sx + Math.floor(sw / 2) - 3, sy + sh - 5, 6, 3);
      } else {
        // Pixel Pac-Man chomping pellets
        const px = sx + 4 + ((frame * 4) % Math.max(8, sw - 12));
        ctx.fillStyle = '#facc15';
        ctx.fillRect(px, sy + 10, 6, 6);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(sx + sw - 12, sy + 12, 2, 2);
        ctx.fillRect(sx + sw - 6, sy + 12, 2, 2);
      }

      // Joysticks & neon buttons
      ctx.fillStyle = '#334155';
      ctx.fillRect(x + 6, y + h - 12, w - 12, 8);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(x + 10, y + h - 10, 4, 4);
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(x + 18, y + h - 10, 4, 4);
      ctx.fillStyle = accentCol;
      ctx.fillRect(x + 6, y + 4, w - 12, 3);
    }

    // ---- Glass Meeting Room Translucent Walls ----
    drawGlassWalls(ctx, meetingActive) {
      // Top horizontal glass wall (1110..1576, 472..486)
      ctx.fillStyle = 'rgba(147, 224, 248, 0.34)';
      ctx.fillRect(1110, 472, 466, 14);
      ctx.fillStyle = '#334155';
      ctx.fillRect(1110, 472, 466, 3);
      ctx.fillRect(1110, 483, 466, 3);
      for (let gx = 1110; gx <= 1570; gx += 76) {
        ctx.fillRect(gx, 472, 4, 14);
      }

      // Left glass wall (upper 472..614 & lower 734..876, leaving 614..734 open doorway!)
      const drawVertGlass = (gy, gh) => {
        ctx.fillStyle = 'rgba(147, 224, 248, 0.34)';
        ctx.fillRect(1110, gy, 14, gh);
        ctx.fillStyle = '#334155';
        ctx.fillRect(1110, gy, 3, gh);
        ctx.fillRect(1121, gy, 3, gh);
        // Glass specular sheen
        ctx.fillStyle = 'rgba(255, 255, 255, 0.36)';
        ctx.fillRect(1114, gy + 10, 3, gh - 20);
      };
      drawVertGlass(472, 142);
      drawVertGlass(734, 142);

      // Doorway threshold & meeting status LED
      ctx.fillStyle = '#64748b';
      ctx.fillRect(1114, 614, 6, 120);
      ctx.fillStyle = meetingActive ? '#22c55e' : '#94a3b8';
      ctx.fillRect(1108, 602, 10, 8);
    }

    // ---- Desk & Ergonomic Chair Renderers (4 Orientations, Depth-Sorted!) ----
    drawChair(ctx, desk) {
      const cx = desk.chairX;
      const cy = desk.chairY;
      const dir = desk.sitDir || 'down';
      const vertical = dir === 'left' || dir === 'right';

      ctx.fillStyle = 'rgba(24, 18, 14, 0.2)';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 4, vertical ? 11 : 14, vertical ? 10 : 7, 0, 0, Math.PI * 2);
      ctx.fill();

      if (vertical) {
        // Side-facing ergonomic swivel chair
        ctx.fillStyle = '#2d3748';
        ctx.fillRect(cx - 8, cy - 12, 16, 24);
        ctx.fillStyle = '#4a5568';
        ctx.fillRect(cx - 6, cy - 10, 12, 20);
        ctx.fillStyle = '#1e293b';
        if (dir === 'right') {
          ctx.fillRect(cx - 11, cy - 12, 5, 24);
        } else {
          ctx.fillRect(cx + 6, cy - 12, 5, 24);
        }
      } else {
        // North / South facing ergonomic swivel chair
        ctx.fillStyle = '#2d3748';
        ctx.fillRect(cx - 12, cy - 8, 24, 16);
        ctx.fillStyle = '#4a5568';
        ctx.fillRect(cx - 10, cy - 6, 20, 12);
        ctx.fillStyle = '#1e293b';
        if (dir === 'down') {
          ctx.fillRect(cx - 12, cy - 11, 24, 5);
        } else {
          ctx.fillRect(cx - 12, cy + 5, 24, 5);
        }
      }
    }

    drawDesk(ctx, desk, isOccupied, time) {
      const { x, y, w, h } = desk;
      const sitDir = desk.sitDir || 'down';
      const vertical = sitDir === 'left' || sitDir === 'right';

      // Ground shadow
      ctx.fillStyle = 'rgba(30, 18, 10, 0.2)';
      ctx.fillRect(x + 3, y + 5, w, h);

      // Warm oak desktop
      ctx.fillStyle = '#7c5334';
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = '#d9b084';
      ctx.fillRect(x + 3, y + 3, w - 6, h - 8);
      ctx.fillStyle = '#c49668';
      ctx.fillRect(x + 3, y + h - 8, w - 6, 4);

      if (vertical) {
        // Vertical Desk (left / right facing)
        const chairOnLeft = sitDir === 'right';
        // Subtle acoustic edge spine on monitor side
        ctx.fillStyle = '#5f6f82';
        ctx.fillRect(chairOnLeft ? x + w - 4 : x, y, 4, h);
        ctx.fillStyle = '#8fa3b8';
        ctx.fillRect(chairOnLeft ? x + w - 3 : x + 1, y + 2, 2, h - 4);

        // Keyboard & Mouse on seated side
        const kbX = chairOnLeft ? x + 8 : x + w - 16;
        ctx.fillStyle = '#2d3748';
        ctx.fillRect(kbX, y + 42, 8, 34);
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(kbX + 2, y + 44, 4, 30);
        ctx.fillStyle = '#334155';
        ctx.fillRect(kbX + 1, y + 82, 7, 6);

        // Personal Coffee Mug & Mini Desk Succulent
        ctx.fillStyle = desk.mugColor || '#e05a4f';
        ctx.fillRect(chairOnLeft ? x + 10 : x + w - 19, y + 12, 8, 9);
        ctx.fillStyle = '#5c3317';
        ctx.fillRect(chairOnLeft ? x + 12 : x + w - 17, y + 14, 4, 4);
        if (desk.hasPlant) {
          ctx.fillStyle = '#c26a4a';
          ctx.fillRect(chairOnLeft ? x + 10 : x + w - 20, y + h - 22, 9, 8);
          ctx.fillStyle = '#40916c';
          ctx.fillRect(chairOnLeft ? x + 9 : x + w - 21, y + h - 27, 11, 6);
        }

        // Vertical Dual Monitors
        const monX = chairOnLeft ? x + 24 : x + 8;
        const monYs = [y + 24, y + 64];
        for (let m = 0; m < 2; m++) {
          const my = monYs[m];
          ctx.fillStyle = '#334155';
          ctx.fillRect(chairOnLeft ? monX + 14 : monX - 2, my + 14, 4, 8);
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(monX, my, 17, 36);
          if (isOccupied) {
            ctx.fillStyle = m === 0 ? '#0f2942' : '#132a2e';
            ctx.fillRect(monX + 2, my + 2, 13, 32);
            const scroll = Math.floor(time / 180 + desk.id + m) % 4;
            const lineCols = m === 0
              ? ['#38bdf8', '#4ade80', '#facc15', '#c084fc']
              : ['#2dd4bf', '#60a5fa', '#f472b6', '#a3e635'];
            for (let ln = 0; ln < 4; ln++) {
              const lh = 10 + (((ln + scroll + m * 2) * 7) % 16);
              ctx.fillStyle = lineCols[(ln + scroll) % lineCols.length];
              ctx.fillRect(monX + 4 + ln * 3, my + 4, 2, lh);
            }
            ctx.fillStyle = 'rgba(96, 200, 255, 0.16)';
            ctx.fillRect(chairOnLeft ? monX - 10 : monX + 16, my - 2, 11, 40);
          } else {
            ctx.fillStyle = '#162032';
            ctx.fillRect(monX + 2, my + 2, 13, 32);
            ctx.fillStyle = '#2b4060';
            ctx.fillRect(monX + 5, my + 6, 2, 14);
            ctx.fillRect(monX + 9, my + 6, 2, 9);
            ctx.fillStyle = '#38bdf8';
            ctx.fillRect(monX + 13, my + 31, 2, 2);
          }
        }
        return;
      }

      // Horizontal Desk (down / up facing)
      if (sitDir === 'down') {
        ctx.fillStyle = '#5f6f82';
        ctx.fillRect(x, y + h - 3, w, 6);
        ctx.fillStyle = '#8fa3b8';
        ctx.fillRect(x + 2, y + h - 2, w - 4, 2);
      }

      // Keyboard & Mouse
      const kbY = sitDir === 'down' ? y + 10 : y + h - 18;
      ctx.fillStyle = '#2d3748';
      ctx.fillRect(x + 42, kbY, 34, 8);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(x + 44, kbY + 2, 30, 4);
      // Mouse
      ctx.fillStyle = '#334155';
      ctx.fillRect(x + 82, kbY + 1, 6, 7);

      // Personal Coffee Mug & Mini Desk Succulent
      ctx.fillStyle = desk.mugColor || '#e05a4f';
      ctx.fillRect(x + 12, sitDir === 'down' ? y + 12 : y + 28, 8, 9);
      ctx.fillStyle = '#5c3317';
      ctx.fillRect(x + 14, sitDir === 'down' ? y + 14 : y + 30, 4, 4);
      if (desk.hasPlant) {
        ctx.fillStyle = '#c26a4a';
        ctx.fillRect(x + w - 20, sitDir === 'down' ? y + 12 : y + 28, 9, 8);
        ctx.fillStyle = '#40916c';
        ctx.fillRect(x + w - 21, sitDir === 'down' ? y + 7 : y + 23, 11, 6);
      }

      // Dual Monitors!
      const monY = sitDir === 'down' ? y + 26 : y + 6;
      const monPositions = [x + 24, x + 64];
      for (let m = 0; m < 2; m++) {
        const mx = monPositions[m];
        // Stand
        ctx.fillStyle = '#334155';
        ctx.fillRect(mx + 14, sitDir === 'down' ? monY + 14 : monY + 15, 8, 4);
        // Bezel
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(mx, monY, 36, 17);

        if (isOccupied) {
          // Bright active coding / analytics glow!
          ctx.fillStyle = m === 0 ? '#0f2942' : '#132a2e';
          ctx.fillRect(mx + 2, monY + 2, 32, 13);

          const scroll = Math.floor(time / 180 + desk.id + m) % 4;
          const lineCols = m === 0
            ? ['#38bdf8', '#4ade80', '#facc15', '#c084fc']
            : ['#2dd4bf', '#60a5fa', '#f472b6', '#a3e635'];
          for (let ln = 0; ln < 4; ln++) {
            const lw = 10 + (((ln + scroll + m * 2) * 7) % 18);
            ctx.fillStyle = lineCols[(ln + scroll) % lineCols.length];
            ctx.fillRect(mx + 4, monY + 4 + ln * 3, lw, 2);
          }

          // Subtle monitor glow cast onto desk surface
          ctx.fillStyle = 'rgba(96, 200, 255, 0.16)';
          ctx.fillRect(mx - 4, sitDir === 'down' ? monY - 10 : monY + 16, 44, 12);
        } else {
          // Calm dim screensaver
          ctx.fillStyle = '#162032';
          ctx.fillRect(mx + 2, monY + 2, 32, 13);
          ctx.fillStyle = '#2b4060';
          ctx.fillRect(mx + 5, monY + 6, 14, 2);
          ctx.fillRect(mx + 5, monY + 10, 9, 2);
          // Standby amber/blue LED
          ctx.fillStyle = '#38bdf8';
          ctx.fillRect(mx + 31, monY + 14, 2, 2);
        }
      }
    }

    // Crisp real teammate desk nameplate plaque (drawn above lighting for high readability on /play and /tv)
    drawDeskNameplate(ctx, desk) {
      if (!desk.label || !desk.label.trim()) return;
      const text = desk.label.trim();
      ctx.save();
      ctx.font = 'bold 10px monospace';
      const tw = ctx.measureText(text).width;
      const bw = Math.max(38, Math.round(tw + 14));
      const bh = 15;
      const cx = Math.round(desk.x + desk.w / 2);
      // Place cleanly on the opposite edge from the chair so it never hides seated players
      let bx = Math.round(cx - bw / 2);
      let by = Math.round(desk.y + desk.h - bh + 4);
      if (desk.sitDir === 'up') {
        by = Math.round(desk.y - 5);
      } else if (desk.sitDir === 'left' || desk.sitDir === 'right') {
        by = Math.round(desk.y - 7);
      }
      bx = Math.max(26, Math.min(WORLD_W - bw - 26, bx));
      by = Math.max(92, Math.min(WORLD_H - bh - 26, by));

      ctx.fillStyle = 'rgba(13, 18, 30, 0.9)';
      this.roundRect(ctx, bx, by, bw, bh, 4);
      ctx.fill();
      ctx.strokeStyle = '#f5b942';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.fillStyle = '#fef3c7';
      ctx.textAlign = 'center';
      ctx.fillText(text, Math.round(bx + bw / 2), by + 11);
      ctx.restore();
    }

    // ---- Autonomous NPC Renderers ----
    // 1. Mochi (Orange Office Cat)
    drawMochi(ctx, npc, time) {
      const cx = Math.round(npc.x);
      const cy = Math.round(npc.y);
      const isNap = npc.state === 'nap';
      const isPurr = npc.state === 'purr';
      const isRunning = npc.state === 'run_to_player';
      const bob = isNap ? 0 : Math.abs(Math.sin(time * (isRunning ? 0.022 : 0.012))) * -2.5;

      // Ground shadow
      ctx.fillStyle = 'rgba(20, 14, 10, 0.24)';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 4, isNap ? 14 : 11, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      if (isNap) {
        // Curled-up sleeping orange tabby croissant
        const breathe = Math.sin(time * 0.004) > 0 ? 1 : 0;
        ctx.fillStyle = '#eb8934';
        ctx.fillRect(cx - 12, cy - 6 - breathe, 24, 12 + breathe);
        ctx.fillStyle = '#c4631c'; // Tabby stripes
        ctx.fillRect(cx - 6, cy - 6 - breathe, 3, 6);
        ctx.fillRect(cx, cy - 6 - breathe, 3, 6);
        ctx.fillRect(cx + 6, cy - 5 - breathe, 3, 5);
        // Cute tucked ears & face
        ctx.fillStyle = '#eb8934';
        ctx.fillRect(cx - 10, cy - 9, 4, 4);
        ctx.fillRect(cx - 3, cy - 9, 4, 4);
        ctx.fillStyle = '#ffd6e0';
        ctx.fillRect(cx - 9, cy - 8, 2, 2);
        ctx.fillRect(cx - 2, cy - 8, 2, 2);
        // Closed sleepy eyes
        ctx.fillStyle = '#2b1b12';
        ctx.fillRect(cx - 8, cy - 2, 3, 1);
        ctx.fillRect(cx - 3, cy - 2, 3, 1);
        // White tail tip curled around
        ctx.fillStyle = '#fff3e0';
        ctx.fillRect(cx + 8, cy + 1, 5, 4);

        // Floating pixel Zzz
        const zOff = (time * 0.016) % 18;
        ctx.fillStyle = `rgba(255, 255, 255, ${(1 - zOff / 18).toFixed(2)})`;
        ctx.font = 'bold 10px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('z', cx + 12, Math.round(cy - 10 - zOff));
      } else {
        const flip = npc.dir === 'left' ? -1 : 1;
        const y = Math.round(cy + bob);
        const tailWag = Math.round(Math.sin(time * 0.014) * 3);

        // Wagging Tail
        ctx.fillStyle = '#eb8934';
        ctx.fillRect(cx - flip * 12, y - 10 + tailWag * 0.4, 4, 9);
        ctx.fillStyle = '#fff3e0';
        ctx.fillRect(cx - flip * 12, y - 12 + tailWag * 0.4, 4, 3);

        // Body
        ctx.fillStyle = '#eb8934';
        ctx.fillRect(cx - 9, y - 8, 18, 10);
        ctx.fillStyle = '#c4631c';
        ctx.fillRect(cx - 4, y - 8, 3, 5);
        ctx.fillRect(cx + 2, y - 8, 3, 5);
        // White paws
        const pawStep = Math.sin(time * 0.018) > 0 ? 1 : 0;
        ctx.fillStyle = '#fff3e0';
        ctx.fillRect(cx - 7, y + 1 - pawStep, 4, 3);
        ctx.fillRect(cx + 3, y + 1 + pawStep - 1, 4, 3);

        // Head
        const hx = cx + flip * 6;
        ctx.fillStyle = '#f2994a';
        ctx.fillRect(hx - 6, y - 14, 12, 10);
        // Ears
        ctx.fillRect(hx - 6, y - 18, 4, 4);
        ctx.fillRect(hx + 2, y - 18, 4, 4);
        ctx.fillStyle = '#ffb3c6';
        ctx.fillRect(hx - 5, y - 17, 2, 2);
        ctx.fillRect(hx + 3, y - 17, 2, 2);
        // Eyes & pink nose
        ctx.fillStyle = '#1f1612';
        if (isPurr) {
          ctx.fillRect(hx - 4, y - 10, 3, 1);
          ctx.fillRect(hx + 1, y - 10, 3, 1);
        } else {
          ctx.fillRect(hx - 4, y - 11, 2, 3);
          ctx.fillRect(hx + 2, y - 11, 2, 3);
        }
        ctx.fillStyle = '#ff8fa3';
        ctx.fillRect(hx - 1, y - 8, 2, 2);

        // Excited indicator when running to player
        if (isRunning) {
          ctx.fillStyle = '#ff6b6b';
          ctx.font = 'bold 12px monospace';
          ctx.textAlign = 'center';
          ctx.fillText('♥!', cx, y - 22);
        }
      }

      // Subtle Mochi tag
      ctx.font = 'bold 10px monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(20, 16, 14, 0.62)';
      ctx.fillRect(cx - 20, cy + 8, 40, 13);
      ctx.fillStyle = '#ffd8a8';
      ctx.fillText('Mochi', cx, cy + 18);
    }

    // 2. Roomba Bot
    drawRoomba(ctx, npc, time) {
      const cx = Math.round(npc.x);
      const cy = Math.round(npc.y);

      // Subtle shadow
      ctx.fillStyle = 'rgba(15, 20, 28, 0.28)';
      ctx.beginPath();
      ctx.ellipse(cx + 1, cy + 3, 14, 10, 0, 0, Math.PI * 2);
      ctx.fill();

      // Spinning corner sweeper bristles
      const ang = time * 0.015;
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        const a = ang + (i * Math.PI * 2) / 3;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(npc.angle || 0) * 8, cy + Math.sin(npc.angle || 0) * 6);
        ctx.lineTo(
          cx + Math.cos(npc.angle || 0) * 8 + Math.cos(a) * 9,
          cy + Math.sin(npc.angle || 0) * 6 + Math.sin(a) * 7
        );
        ctx.stroke();
      }

      // Main matte dark-slate chassis
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.ellipse(cx, cy, 13, 10, 0, 0, Math.PI * 2);
      ctx.fill();

      // Inner brushed metal lid
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.ellipse(cx, cy - 1, 9, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      // Teal bumper arc
      ctx.strokeStyle = '#2dd4bf';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 12, 9, 0, (npc.angle || 0) - 0.9, (npc.angle || 0) + 0.9);
      ctx.stroke();

      // Blinking Clean status LED
      ctx.fillStyle = Math.floor(time / 400) % 2 === 0 ? '#4ade80' : '#22c55e';
      ctx.fillRect(cx - 2, cy - 3, 4, 4);
    }

    // 3. Coffee Drone (Airborne above furniture!)
    drawCoffeeDrone(ctx, npc, time) {
      const cx = Math.round(npc.x);
      const cy = Math.round(npc.y);
      const z = npc.z || 28;
      const dy = Math.round(cy - z);

      // Ground shadow directly below drone
      ctx.fillStyle = 'rgba(15, 20, 28, 0.22)';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 4, 14, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      // Carried steaming coffee cup hanging underneath!
      if (npc.carryingCoffee) {
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(cx - 1, dy + 6, 2, 7);
        ctx.fillStyle = '#fffbeb';
        ctx.fillRect(cx - 5, dy + 12, 10, 10);
        ctx.fillStyle = '#b45309';
        ctx.fillRect(cx - 5, dy + 15, 10, 4);
        ctx.fillStyle = '#451a03';
        ctx.fillRect(cx - 4, dy + 11, 8, 2);
      }

      // Quadcopter arms
      ctx.fillStyle = '#475569';
      ctx.fillRect(cx - 16, dy - 2, 32, 4);
      ctx.fillRect(cx - 12, dy - 6, 24, 10);

      // Sleek white & amber body
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(cx - 9, dy - 6, 18, 11);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(cx - 7, dy - 4, 14, 4);
      // Glowing cyan belly sensor
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(cx - 3, dy + 3, 6, 2);

      // Spinning pixel propellers (4 rotors)
      const bladeW = Math.floor(time / 40) % 2 === 0 ? 12 : 6;
      ctx.fillStyle = 'rgba(226, 232, 240, 0.85)';
      ctx.fillRect(cx - 15 - bladeW / 2, dy - 7, bladeW, 2);
      ctx.fillRect(cx + 15 - bladeW / 2, dy - 7, bladeW, 2);
      ctx.fillRect(cx - 13 - bladeW / 2, dy + 2, bladeW, 2);
      ctx.fillRect(cx + 13 - bladeW / 2, dy + 2, bladeW, 2);
    }

    // ---- Paper Airplanes ----
    drawPaperAirplanes(ctx, planes) {
      if (!Array.isArray(planes)) return;
      for (const pl of planes) {
        const t = Math.max(0, Math.min(1, pl.progress || 0));
        const gx = lerp(pl.startX, pl.targetX, t);
        const gy = lerp(pl.startY, pl.targetY, t);
        const arcH = Math.sin(t * Math.PI) * 56;
        const px = gx;
        const py = gy - arcH;

        // Calculate flight tangent angle
        const tPrev = Math.max(0, t - 0.04);
        const prevX = lerp(pl.startX, pl.targetX, tPrev);
        const prevY = lerp(pl.startY, pl.targetY, tPrev) - Math.sin(tPrev * Math.PI) * 56;
        const angle = Math.atan2(py - prevY, px - prevX);

        // Dotted slipstream trail
        ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
        for (let k = 1; k <= 5; k++) {
          const kt = Math.max(0, t - k * 0.035);
          const tx = lerp(pl.startX, pl.targetX, kt);
          const ty = lerp(pl.startY, pl.targetY, kt) - Math.sin(kt * Math.PI) * 56;
          ctx.fillRect(Math.round(tx - 1), Math.round(ty - 1), 3, 3);
        }

        // Ground shadow
        ctx.fillStyle = 'rgba(20, 20, 30, 0.2)';
        ctx.beginPath();
        ctx.ellipse(gx, gy + 16, 8, 3, 0, 0, Math.PI * 2);
        ctx.fill();

        // Crisp folded origami paper dart
        ctx.save();
        ctx.translate(Math.round(px), Math.round(py));
        ctx.rotate(angle);
        // Main upper wing
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(13, 0);
        ctx.lineTo(-9, -8);
        ctx.lineTo(-5, 0);
        ctx.closePath();
        ctx.fill();
        // Lower wing
        ctx.fillStyle = '#e2e8f0';
        ctx.beginPath();
        ctx.moveTo(13, 0);
        ctx.lineTo(-9, 8);
        ctx.lineTo(-5, 0);
        ctx.closePath();
        ctx.fill();
        // Center crease fold
        ctx.fillStyle = '#94a3b8';
        ctx.beginPath();
        ctx.moveTo(13, 0);
        ctx.lineTo(-7, 2);
        ctx.lineTo(-5, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }

    // ---- Particles (Confetti, Steam, Hearts, Sparkles) ----
    spawnConfetti(x, y) {
      const colors = ['#ff6b6b', '#ffd43b', '#51cf66', '#339af0', '#cc5de8', '#ff922b', '#20c997'];
      for (let i = 0; i < 24; i++) {
        const ang = (Math.PI * 2 * i) / 24 + (Math.random() - 0.5) * 0.4;
        const speed = 45 + Math.random() * 95;
        this.particles.push({
          kind: 'confetti',
          x,
          y,
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed - 50,
          gravity: 170,
          size: 4 + (i % 3),
          color: colors[i % colors.length],
          life: 0,
          maxLife: 0.9 + Math.random() * 0.5
        });
      }
    }

    spawnSparkle(x, y, color = '#ffe066') {
      this.particles.push({
        kind: 'sparkle',
        x: x + (Math.random() - 0.5) * 16,
        y: y + (Math.random() - 0.5) * 10,
        vx: (Math.random() - 0.5) * 12,
        vy: -18 - Math.random() * 14,
        gravity: 0,
        size: 4,
        color,
        life: 0,
        maxLife: 0.75
      });
    }

    spawnSteam(x, y) {
      this.particles.push({
        kind: 'steam',
        x: x + (Math.random() - 0.5) * 10,
        y,
        vx: (Math.random() - 0.5) * 8,
        vy: -22 - Math.random() * 10,
        gravity: 0,
        size: 5,
        color: '#ffffff',
        life: 0,
        maxLife: 1.15
      });
    }

    spawnHeart(x, y) {
      this.particles.push({
        kind: 'heart',
        x: x + (Math.random() - 0.5) * 14,
        y,
        vx: (Math.random() - 0.5) * 10,
        vy: -28,
        gravity: 0,
        size: 6,
        color: '#ff6b8b',
        life: 0,
        maxLife: 1.25
      });
    }

    spawnTrailParticle(x, y, trail) {
      if (this.particles.length > 260) return;
      if (trail === 'sparkles') {
        const cols = ['#fef08a', '#38bdf8', '#ffffff', '#f5b942'];
        this.particles.push({
          kind: 'sparkle',
          x: x + (Math.random() - 0.5) * 12,
          y: y - 2 + (Math.random() - 0.5) * 6,
          vx: (Math.random() - 0.5) * 14,
          vy: -14 - Math.random() * 14,
          gravity: 0,
          size: Math.random() < 0.5 ? 3 : 4,
          color: cols[Math.floor(Math.random() * cols.length)],
          life: 0,
          maxLife: 0.55
        });
      } else if (trail === 'hearts') {
        this.particles.push({
          kind: 'heart',
          x: x + (Math.random() - 0.5) * 10,
          y: y - 4,
          vx: (Math.random() - 0.5) * 10,
          vy: -20 - Math.random() * 10,
          gravity: 0,
          size: 5,
          color: Math.random() < 0.5 ? '#fb7185' : '#fda4af',
          life: 0,
          maxLife: 0.72
        });
      } else if (trail === 'rainbow') {
        const rainbow = ['#f87171', '#fb923c', '#facc15', '#4ade80', '#38bdf8', '#c084fc'];
        const color = rainbow[this.rainbowIdx++ % rainbow.length];
        this.particles.push({
          kind: 'sparkle',
          x: x + (Math.random() - 0.5) * 6,
          y: y - 1 + (Math.random() - 0.5) * 4,
          vx: (Math.random() - 0.5) * 6,
          vy: -5,
          gravity: 0,
          size: 5,
          color,
          life: 0,
          maxLife: 0.62
        });
      }
    }

    setClickRipple(x, y) {
      this.clickRipple = { x, y, life: 0, maxLife: 0.55 };
    }

    updateAndDrawParticles(ctx, dt) {
      // Click-to-walk ground ripple
      if (this.clickRipple) {
        this.clickRipple.life += dt;
        const p = this.clickRipple.life / this.clickRipple.maxLife;
        if (p >= 1) {
          this.clickRipple = null;
        } else {
          ctx.save();
          ctx.strokeStyle = `rgba(96, 215, 255, ${(1 - p).toFixed(2)})`;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.ellipse(this.clickRipple.x, this.clickRipple.y, 6 + p * 22, 3 + p * 10, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }

      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.life += dt;
        if (pt.life >= pt.maxLife) {
          this.particles.splice(i, 1);
          continue;
        }
        pt.vy += pt.gravity * dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;

        const alpha = 1 - pt.life / pt.maxLife;
        ctx.save();
        ctx.globalAlpha = alpha;
        if (pt.kind === 'heart') {
          ctx.fillStyle = pt.color;
          const hx = Math.round(pt.x);
          const hy = Math.round(pt.y);
          ctx.fillRect(hx - 3, hy - 2, 3, 3);
          ctx.fillRect(hx + 1, hy - 2, 3, 3);
          ctx.fillRect(hx - 2, hy, 5, 3);
          ctx.fillRect(hx - 1, hy + 2, 3, 2);
        } else if (pt.kind === 'steam') {
          ctx.fillStyle = pt.color;
          const sz = Math.round(pt.size * (0.7 + (pt.life / pt.maxLife) * 0.8));
          ctx.fillRect(Math.round(pt.x - sz / 2), Math.round(pt.y - sz / 2), sz, sz);
        } else {
          ctx.fillStyle = pt.color;
          ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size);
        }
        ctx.restore();
      }
    }

    // ---- Ambient Window Lighting Overlay ----
    drawLightingOverlay(ctx, daylight, occupiedDesks) {
      // 1. Soft overall ambient time-of-day tint
      ctx.fillStyle = daylight.tint;
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);

      // 2. Diagonal window light shafts streaming from North windows
      ctx.save();
      ctx.fillStyle = daylight.rayColor;
      for (const win of WINDOWS) {
        ctx.beginPath();
        ctx.moveTo(win.x + 4, 72);
        ctx.lineTo(win.x + win.w - 4, 72);
        ctx.lineTo(win.x + win.w + 48, 250);
        ctx.lineTo(win.x + 28, 250);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // 3. Cozy warm lamp & monitor pools in Evening / Night
      if (daylight.lampStrength > 0.25) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const s = daylight.lampStrength;

        const addGlow = (gx, gy, r, rgb, a) => {
          const grad = ctx.createRadialGradient(gx, gy, 4, gx, gy, r);
          grad.addColorStop(0, `rgba(${rgb}, ${(a * s).toFixed(3)})`);
          grad.addColorStop(1, `rgba(${rgb}, 0)`);
          ctx.fillStyle = grad;
          ctx.fillRect(gx - r, gy - r, r * 2, r * 2);
        };

        // Breakroom warm Edison pendant glow
        addGlow(1310, 170, 140, '255, 198, 120', 0.26);
        addGlow(1430, 320, 125, '255, 190, 110', 0.22);
        // Meeting room soft overhead glow
        addGlow(1355, 670, 165, '190, 230, 255', 0.18);
        // Arcade neon glow
        addGlow(85, 800, 110, '180, 110, 255', 0.24);
        // Active working desk monitor pools
        for (const d of DESKS) {
          if (occupiedDesks.has(d.id)) {
            addGlow(d.x + d.w / 2, d.y + d.h / 2, 72, '100, 210, 255', 0.26);
          }
        }
        ctx.restore();
      }
    }

    // ---- Build Mode Architectural Grid, Selection Frame & Snapped Ghost ----
    drawBuildOverlay(ctx, time) {
      const ov = this.buildOverlay;
      if (!ov || !ov.active) return;

      ctx.save();
      // 1. Crisp 20x20px architectural snap grid across playable office interior
      ctx.lineWidth = 1;
      for (let gx = 40; gx <= WORLD_W - 40; gx += 20) {
        ctx.strokeStyle = gx % 100 === 0 ? 'rgba(56, 189, 248, 0.2)' : 'rgba(56, 189, 248, 0.09)';
        ctx.beginPath();
        ctx.moveTo(gx + 0.5, 96);
        ctx.lineTo(gx + 0.5, WORLD_H - 24);
        ctx.stroke();
      }
      for (let gy = 100; gy <= WORLD_H - 40; gy += 20) {
        ctx.strokeStyle = gy % 100 === 0 ? 'rgba(56, 189, 248, 0.2)' : 'rgba(56, 189, 248, 0.09)';
        ctx.beginPath();
        ctx.moveTo(24, gy + 0.5);
        ctx.lineTo(WORLD_W - 24, gy + 0.5);
        ctx.stroke();
      }

      const pulse = 0.65 + 0.35 * Math.sin(time * 0.008);

      // 2. Highlight box around currently selected item
      if (ov.selected && ov.selected.kind && ov.selected.id !== undefined) {
        const sel = ov.selected;
        let box = null;
        let chairPos = null;
        if (sel.kind === 'desk') {
          const d = DESKS.find((x) => x.id === sel.id);
          if (d) {
            box = { x: d.x - 4, y: d.y - 4, w: d.w + 8, h: d.h + 8 };
            chairPos = { x: d.chairX, y: d.chairY, dir: d.sitDir || 'down' };
          }
        } else if (sel.kind === 'plant') {
          const pl = LAYOUT_EXTRAS.decor.find((x) => x.id === sel.id && x.kind === 'plant');
          if (pl) box = { x: pl.x - 18, y: pl.y - 32, w: 36, h: 48 };
        } else if (sel.kind === 'rug') {
          const rg = LAYOUT_EXTRAS.decor.find((x) => x.id === sel.id && x.kind === 'rug');
          if (rg) box = { x: rg.x - 4, y: rg.y - 4, w: rg.w + 8, h: rg.h + 8 };
        } else if (sel.kind === 'note') {
          const nt = LAYOUT_EXTRAS.notes.find((x) => x.id === sel.id);
          if (nt) {
            const pw = Math.max(82, Math.round(String(nt.text || '').length * 7 + 26));
            box = { x: nt.x - pw / 2 - 4, y: nt.y - 16, w: pw + 8, h: 32 };
          }
        }

        if (box) {
          ctx.fillStyle = `rgba(56, 189, 248, ${(0.12 * pulse).toFixed(2)})`;
          ctx.fillRect(box.x, box.y, box.w, box.h);
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 2.4;
          ctx.setLineDash([6, 4]);
          ctx.strokeRect(box.x, box.y, box.w, box.h);
          ctx.setLineDash([]);

          // Corner handles
          ctx.fillStyle = '#e0f2fe';
          const handles = [
            [box.x - 3, box.y - 3],
            [box.x + box.w - 3, box.y - 3],
            [box.x - 3, box.y + box.h - 3],
            [box.x + box.w - 3, box.y + box.h - 3]
          ];
          for (const [hx, hy] of handles) ctx.fillRect(hx, hy, 6, 6);

          // Chair placement & orientation indicator for selected desk
          if (chairPos) {
            ctx.strokeStyle = '#f5b942';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(chairPos.x, chairPos.y, 13, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
      }

      // 3. Translucent snapped ghost when placing or dragging an item
      const ghost = ov.hoverGhost;
      if (ghost && Number.isFinite(ghost.x) && Number.isFinite(ghost.y)) {
        ctx.globalAlpha = 0.68;
        if (ghost.kind === 'desk') {
          const dir = ghost.sitDir || 'down';
          const vertical = dir === 'left' || dir === 'right';
          const w = vertical ? 52 : 124;
          const h = vertical ? 124 : 52;
          let chairX = ghost.x + Math.round(w / 2);
          let chairY = ghost.y - 18;
          if (dir === 'up') chairY = ghost.y + h + 22;
          else if (dir === 'right') {
            chairX = ghost.x - 20;
            chairY = ghost.y + Math.round(h / 2);
          } else if (dir === 'left') {
            chairX = ghost.x + w + 20;
            chairY = ghost.y + Math.round(h / 2);
          }
          const gDesk = {
            id: -1,
            x: ghost.x,
            y: ghost.y,
            w,
            h,
            chairX,
            chairY,
            sitDir: dir,
            mugColor: '#38bdf8',
            hasPlant: false
          };
          this.drawChair(ctx, gDesk);
          this.drawDesk(ctx, gDesk, false, time);
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 2;
          ctx.strokeRect(ghost.x - 2, ghost.y - 2, w + 4, h + 4);
        } else if (ghost.kind === 'plant') {
          this.drawPlant(ctx, ghost.x, ghost.y, ghost.variant || 'tall');
          ctx.strokeStyle = '#34d399';
          ctx.lineWidth = 2;
          ctx.strokeRect(ghost.x - 16, ghost.y - 30, 32, 44);
        } else if (ghost.kind === 'rug') {
          const rw = ghost.w || 120;
          const rh = ghost.h || 100;
          this.drawDynamicRug(ctx, {
            id: 'ghost',
            kind: 'rug',
            variant: ghost.variant || 'sage',
            x: ghost.x,
            y: ghost.y,
            w: rw,
            h: rh
          });
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 2;
          ctx.strokeRect(ghost.x - 2, ghost.y - 2, rw + 4, rh + 4);
        } else if (ghost.kind === 'note') {
          this.drawNotePlaque(ctx, {
            text: ghost.text || 'TEAM ZONE',
            style: ghost.style || 'dark',
            x: ghost.x,
            y: ghost.y
          });
        }
      }

      ctx.restore();
    }

    // ---- Floating Name Badges, Speech Bubbles & Emotes ----
    drawPlayerOverlays(ctx, p, isLocal, time) {
      const cx = Math.round(p.x);
      const cy = Math.round(p.y);

      // 1. Crisp Name Badge below avatar
      const stateIcon = p.state === 'working' ? '💻 ' : p.state === 'drinking_coffee' ? '☕ ' : '';
      const label = stateIcon + (p.name || 'Coworker');
      ctx.font = 'bold 11px monospace';
      const tw = ctx.measureText(label).width;
      const bw = Math.max(44, tw + 14);
      const bx = Math.round(cx - bw / 2);
      const by = cy + 7;

      ctx.fillStyle = isLocal ? 'rgba(30, 64, 130, 0.86)' : 'rgba(18, 22, 32, 0.78)';
      this.roundRect(ctx, bx, by, bw, 16, 4);
      ctx.fill();
      ctx.strokeStyle = isLocal ? '#60a5fa' : 'rgba(255, 255, 255, 0.22)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = isLocal ? '#eff6ff' : '#f8fafc';
      ctx.textAlign = 'center';
      ctx.fillText(label, cx, by + 11.5);

      // 2. Floating Emote Badge
      if (p.emote && p.emote.type) {
        const map = { wave: '👋', heart: '❤️', coffee: '☕' };
        const icon = map[p.emote.type] || '✨';
        const bounce = Math.sin(time * 0.012) * 3;
        const ey = cy - 58 + bounce;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
        this.roundRect(ctx, cx - 14, ey - 14, 28, 24, 7);
        ctx.fill();
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.font = '14px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(icon, cx, ey + 3);
      }

      // 3. Rounded Pixel Speech Bubble (6 seconds, auto-wrapping)
      if (p.chat && p.chat.text) {
        const rem = p.chat.remainingMs != null ? p.chat.remainingMs : 3000;
        const alpha = rem < 500 ? Math.max(0, rem / 500) : 1;
        const lines = this.wrapText(ctx, p.chat.text, 168);

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = 'bold 12px monospace';
        let maxW = 46;
        for (const line of lines) {
          maxW = Math.max(maxW, ctx.measureText(line).width);
        }
        const padX = 10;
        const padY = 7;
        const lineH = 15;
        const boxW = Math.round(maxW + padX * 2);
        const boxH = Math.round(lines.length * lineH + padY * 2);
        const bubbleX = Math.max(12, Math.min(WORLD_W - boxW - 12, Math.round(cx - boxW / 2)));
        const bubbleY = Math.max(10, Math.round(cy - (p.emote ? 86 : 54) - boxH));

        // Shadow
        ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
        this.roundRect(ctx, bubbleX + 2, bubbleY + 3, boxW, boxH, 7);
        ctx.fill();

        // White pixel speech box
        ctx.fillStyle = '#ffffff';
        this.roundRect(ctx, bubbleX, bubbleY, boxW, boxH, 7);
        ctx.fill();
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Pointer triangle
        const tipX = Math.max(bubbleX + 10, Math.min(bubbleX + boxW - 10, cx));
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(tipX - 5, bubbleY + boxH - 1);
        ctx.lineTo(tipX + 5, bubbleY + boxH - 1);
        ctx.lineTo(tipX, bubbleY + boxH + 6);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#1e293b';
        ctx.beginPath();
        ctx.moveTo(tipX - 5, bubbleY + boxH);
        ctx.lineTo(tipX, bubbleY + boxH + 6);
        ctx.lineTo(tipX + 5, bubbleY + boxH);
        ctx.stroke();

        // Text lines
        ctx.fillStyle = '#0f172a';
        ctx.textAlign = 'left';
        for (let i = 0; i < lines.length; i++) {
          ctx.fillText(lines[i], bubbleX + padX, bubbleY + padY + 11 + i * lineH);
        }
        ctx.restore();
      }
    }

    wrapText(ctx, text, maxWidth) {
      ctx.font = 'bold 12px monospace';
      const words = String(text).split(' ');
      const lines = [];
      let line = '';
      for (const word of words) {
        const test = line ? `${line} ${word}` : word;
        if (ctx.measureText(test).width > maxWidth && line) {
          lines.push(line);
          line = word;
        } else {
          line = test;
        }
      }
      if (line) lines.push(line);
      return lines.slice(0, 3);
    }

    roundRect(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    }

    // ---- Main 60fps Render Entry Point ----
    // camera: { mode: 'full' | 'follow', x, y, zoom }
    render(worldState, options = {}) {
      const now = performance.now();
      const dt = Math.min(0.1, (now - this.lastTickTime) / 1000);
      this.lastTickTime = now;

      const ctx = this.ctx;
      const cw = this.canvas.width;
      const ch = this.canvas.height;
      ctx.imageSmoothingEnabled = false;

      // Dark outer frame
      ctx.fillStyle = '#0e1118';
      ctx.fillRect(0, 0, cw, ch);

      // Compute responsive transform (either full 1600x900 fit or Follow-Me zoomed camera)
      const fitScale = Math.min(cw / WORLD_W, ch / WORLD_H);
      let scale = fitScale;
      let offsetX = (cw - WORLD_W * scale) / 2;
      let offsetY = (ch - WORLD_H * scale) / 2;

      const cam = options.camera;
      if (cam && cam.mode === 'follow' && Number.isFinite(cam.x) && Number.isFinite(cam.y)) {
        const desiredZoom = cam.zoom || 1.9;
        scale = fitScale * desiredZoom;
        const viewW = cw / scale;
        const viewH = ch / scale;
        const halfW = viewW / 2;
        const halfH = viewH / 2;

        const clampedX = viewW >= WORLD_W ? WORLD_W / 2 : Math.max(halfW, Math.min(WORLD_W - halfW, cam.x));
        const clampedY = viewH >= WORLD_H ? WORLD_H / 2 : Math.max(halfH, Math.min(WORLD_H - halfH, cam.y));
        offsetX = cw / 2 - clampedX * scale;
        offsetY = ch / 2 - clampedY * scale;
      }

      // Store last transform for accurate click-to-walk screen->world projection
      this.lastTransform = { scale, offsetX, offsetY };

      ctx.save();
      ctx.translate(offsetX, offsetY);
      ctx.scale(scale, scale);
      ctx.beginPath();
      ctx.rect(0, 0, WORLD_W, WORLD_H);
      ctx.clip();

      const state = worldState || { players: [], npcs: [], planes: [], elevatorOpen: false, meetingActive: false };
      const localPlayer = options.localPlayer || null;
      const localId = localPlayer ? localPlayer.id : null;
      const daylight = getDaylightInfo(new Date());

      // 1. Blit pre-rendered static map
      ctx.drawImage(this.staticCanvas, 0, 0);

      // 2. Dynamic architectural elements & Floor-layer Decor (Editable Rugs + Department Signs)
      this.drawWindows(ctx, now, daylight);
      this.drawElevator(ctx, dt, !!state.elevatorOpen, now);
      this.drawEspressoMachine(ctx, now);
      this.drawWhiteboard(ctx, dt, !!state.meetingActive, now);
      for (const item of LAYOUT_EXTRAS.decor) {
        if (item && item.kind === 'rug') this.drawDynamicRug(ctx, item);
      }
      for (const note of LAYOUT_EXTRAS.notes) {
        if (note) this.drawNotePlaque(ctx, note);
      }

      // 3. Smoothly interpolate remote players & merge local predicted player
      const renderPlayers = [];
      const seenIds = new Set();
      const occupiedDesks = new Set();

      if (localPlayer) {
        seenIds.add(localPlayer.id);
        renderPlayers.push(localPlayer);
        if (localPlayer.state === 'working' && localPlayer.deskId >= 0) {
          occupiedDesks.add(localPlayer.deskId);
        }
      }

      for (const rp of state.players || []) {
        if (rp.id === localId) {
          // Attach server-confirmed chat/emote onto local rendered player
          if (localPlayer) {
            localPlayer.chat = rp.chat;
            localPlayer.emote = rp.emote;
          }
          continue;
        }
        seenIds.add(rp.id);
        let ip = this.interpPlayers.get(rp.id);
        if (!ip) {
          ip = { ...rp };
          this.interpPlayers.set(rp.id, ip);
        } else {
          const factor = Math.min(1, dt * 15);
          ip.x = lerp(ip.x, rp.x, factor);
          ip.y = lerp(ip.y, rp.y, factor);
          ip.dir = rp.dir;
          ip.state = rp.state;
          ip.deskId = rp.deskId;
          ip.name = rp.name;
          ip.hairStyle = rp.hairStyle;
          ip.hairColor = rp.hairColor;
          ip.shirtColor = rp.shirtColor;
          ip.skinColor = rp.skinColor;
          ip.outfitStyle = rp.outfitStyle || 'tee';
          ip.accessory = rp.accessory || 'none';
          ip.trail = rp.trail || 'none';
          ip.chat = rp.chat;
          ip.emote = rp.emote;
        }
        renderPlayers.push(ip);
        if (ip.state === 'working' && ip.deskId >= 0) {
          occupiedDesks.add(ip.deskId);
        }
      }

      // Prune disconnected players from interpolation map
      for (const id of this.interpPlayers.keys()) {
        if (!seenIds.has(id)) this.interpPlayers.delete(id);
      }

      // Smoothly interpolate NPCs
      const renderNpcs = [];
      for (const rn of state.npcs || []) {
        let inp = this.interpNpcs.get(rn.id);
        if (!inp) {
          inp = { ...rn };
          this.interpNpcs.set(rn.id, inp);
        } else {
          const factor = Math.min(1, dt * 14);
          inp.x = lerp(inp.x, rn.x, factor);
          inp.y = lerp(inp.y, rn.y, factor);
          if (rn.z != null) inp.z = lerp(inp.z || rn.z, rn.z, factor);
          inp.dir = rn.dir;
          inp.state = rn.state;
          inp.angle = rn.angle;
          inp.carryingCoffee = rn.carryingCoffee;
        }
        renderNpcs.push(inp);
      }

      // Draw Ping-Pong & Arcade animations
      this.drawArcadeAndPingPong(ctx, renderPlayers, now);

      // Lightweight walking trail particle emissions (~13Hz while walking)
      if (now - this.lastTrailSpawn > 75) {
        this.lastTrailSpawn = now;
        for (const p of renderPlayers) {
          if (p.state === 'walk' && p.trail && p.trail !== 'none') {
            this.spawnTrailParticle(p.x, p.y, p.trail);
          }
        }
      }

      // Ambient periodic particle emissions (espresso steam, coffee drinker hearts, Mochi purr hearts)
      if (now - this.lastAmbientSpawn > 340) {
        this.lastAmbientSpawn = now;
        this.spawnSteam(1235, 96);
        this.spawnSteam(1260, 96);
        for (const p of renderPlayers) {
          if (p.state === 'drinking_coffee') {
            this.spawnSteam(p.x + 10, p.y - 26);
            if (Math.random() < 0.45) this.spawnHeart(p.x, p.y - 38);
          } else if (p.state === 'working' && Math.random() < 0.25) {
            this.spawnSparkle(p.x, p.y - 24, '#74c0fc');
          }
        }
        for (const n of renderNpcs) {
          if (n.type === 'cat' && n.state === 'purr') {
            this.spawnHeart(n.x, n.y - 20);
          } else if (n.type === 'roomba' && Math.random() < 0.35) {
            this.spawnSparkle(n.x, n.y + 4, '#5eead4');
          } else if (n.type === 'drone' && n.carryingCoffee) {
            this.spawnSteam(n.x, n.y - (n.z || 28) + 8);
          }
        }
      }

      // 4. Floor-level NPC (Roomba) & Chairs
      for (const d of DESKS) {
        this.drawChair(ctx, d);
      }
      for (const n of renderNpcs) {
        if (n.type === 'roomba') this.drawRoomba(ctx, n, now);
      }

      // 5. Depth-Sorted 2.5D Layer (Desks + Editable Plants + Players + Mochi)
      const drawables = [];
      for (const d of DESKS) {
        const sortY =
          d.sitDir === 'down'
            ? d.y + 20
            : d.sitDir === 'up'
              ? d.y + d.h - 4
              : d.y + d.h / 2;
        drawables.push({
          sortY,
          draw: () => this.drawDesk(ctx, d, occupiedDesks.has(d.id), now)
        });
      }
      for (const item of LAYOUT_EXTRAS.decor) {
        if (item && item.kind === 'plant') {
          drawables.push({
            sortY: item.y + 8,
            draw: () => this.drawPlant(ctx, item.x, item.y, item.variant || 'tall')
          });
        }
      }
      for (const p of renderPlayers) {
        drawables.push({
          sortY: p.y,
          draw: () =>
            drawAvatarSprite(ctx, p, p.x, p.y, {
              scale: 2,
              dir: p.dir,
              state: p.state,
              emote: p.emote ? p.emote.type : null,
              time: now
            })
        });
      }
      for (const n of renderNpcs) {
        if (n.type === 'cat') {
          drawables.push({
            sortY: n.y,
            draw: () => this.drawMochi(ctx, n, now)
          });
        }
      }

      drawables.sort((a, b) => a.sortY - b.sortY);
      for (let i = 0; i < drawables.length; i++) {
        drawables[i].draw();
      }

      // 6. Translucent Glass Meeting Room Partition Walls
      this.drawGlassWalls(ctx, !!state.meetingActive);

      // 7. Airborne Entities (Coffee Drone & Paper Airplanes)
      for (const n of renderNpcs) {
        if (n.type === 'drone') this.drawCoffeeDrone(ctx, n, now);
      }
      this.drawPaperAirplanes(ctx, state.planes);

      // 8. World Particles (Steam, Hearts, Trails, Confetti, Click Ripple)
      this.updateAndDrawParticles(ctx, dt);

      // 9. Dynamic Time-of-Day Ambient Lighting Overlay
      this.drawLightingOverlay(ctx, daylight, occupiedDesks);

      // 10. Crisp Desk Nameplates (drawn after lighting for sharp legibility on /play and /tv)
      for (const d of DESKS) {
        if (d.label) this.drawDeskNameplate(ctx, d);
      }

      // 11. Build Mode Architectural Grid, Selection & Placement Ghost
      if (this.buildOverlay && this.buildOverlay.active) {
        this.drawBuildOverlay(ctx, now);
      }

      // 12. Crisp Floating Name Badges, Emotes & Speech Bubbles (drawn on top)
      for (const p of renderPlayers) {
        this.drawPlayerOverlays(ctx, p, p.id === localId, now);
      }

      ctx.restore();
    }

    // Convert canvas mouse/touch client coordinates -> logical 1600x900 world coordinates
    screenToWorld(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      const dprX = this.canvas.width / rect.width;
      const dprY = this.canvas.height / rect.height;
      const cx = (clientX - rect.left) * dprX;
      const cy = (clientY - rect.top) * dprY;
      const tf = this.lastTransform || { scale: 1, offsetX: 0, offsetY: 0 };
      return {
        x: (cx - tf.offsetX) / tf.scale,
        y: (cy - tf.offsetY) / tf.scale
      };
    }
  }

  // Sync persisted office layout (desks, decor, notes) sent from host database
  function applyLayout(layout) {
    if (!layout || typeof layout !== 'object') return;
    if (Array.isArray(layout.desks)) {
      const mugPalette = ['#e05a4f', '#3b7dd8', '#e5a93b', '#4fa872', '#ec7fa3'];
      DESKS.length = 0;
      for (let i = 0; i < layout.desks.length; i++) {
        const d = layout.desks[i];
        const id = Number.isInteger(d.id) ? d.id : i;
        DESKS.push({
          id,
          x: d.x,
          y: d.y,
          w: d.w,
          h: d.h,
          chairX: d.chairX,
          chairY: d.chairY,
          sitDir: d.sitDir || 'down',
          label: typeof d.label === 'string' ? d.label : '',
          mugColor: d.mugColor || mugPalette[(id + 1) % mugPalette.length],
          hasPlant: d.hasPlant !== undefined ? !!d.hasPlant : (id + 1) % 3 === 0
        });
      }
    }
    if (Array.isArray(layout.decor)) {
      LAYOUT_EXTRAS.decor = layout.decor.map((item) => ({ ...item }));
    }
    if (Array.isArray(layout.notes)) {
      LAYOUT_EXTRAS.notes = layout.notes.map((n) => ({ ...n }));
    }
    rebuildLayoutColliders();
    navGrid = null;
  }

  // Hit-test Build Mode interactive objects in clean top-down visual priority
  function hitTestLayout(wx, wy) {
    // 1. Department / Zone Plaques
    for (let i = LAYOUT_EXTRAS.notes.length - 1; i >= 0; i--) {
      const nt = LAYOUT_EXTRAS.notes[i];
      const pw = Math.max(82, Math.round(String(nt.text || '').length * 7 + 26));
      if (wx >= nt.x - pw / 2 - 4 && wx <= nt.x + pw / 2 + 4 && wy >= nt.y - 16 && wy <= nt.y + 16) {
        return { kind: 'note', id: nt.id, item: nt };
      }
    }
    // 2. Potted Plants
    for (let i = LAYOUT_EXTRAS.decor.length - 1; i >= 0; i--) {
      const pl = LAYOUT_EXTRAS.decor[i];
      if (!pl || pl.kind !== 'plant') continue;
      if (Math.hypot(wx - pl.x, wy - (pl.y - 6)) <= 22) {
        return { kind: 'plant', id: pl.id, item: pl };
      }
    }
    // 3. Desks & their Swivel Chairs
    for (let i = DESKS.length - 1; i >= 0; i--) {
      const d = DESKS[i];
      if (
        (wx >= d.x - 4 && wx <= d.x + d.w + 4 && wy >= d.y - 4 && wy <= d.y + d.h + 4) ||
        Math.hypot(wx - d.chairX, wy - d.chairY) <= 18
      ) {
        return { kind: 'desk', id: d.id, item: d };
      }
    }
    // 4. Area Rugs (checked last because desks & plants sit on top of them)
    for (let i = LAYOUT_EXTRAS.decor.length - 1; i >= 0; i--) {
      const rg = LAYOUT_EXTRAS.decor[i];
      if (!rg || rg.kind !== 'rug') continue;
      if (wx >= rg.x && wx <= rg.x + rg.w && wy >= rg.y && wy <= rg.y + rg.h) {
        return { kind: 'rug', id: rg.id, item: rg };
      }
    }
    return null;
  }

  global.OfficeWorld = {
    WORLD_W,
    WORLD_H,
    AVATAR_OPTIONS,
    DESKS,
    COLLIDERS,
    ZONES,
    LAYOUT_EXTRAS,
    OfficeRenderer,
    drawAvatarSprite,
    drawAvatarPreview,
    isBlocked,
    resolveMovement,
    computePath,
    detectInteraction,
    getDaylightInfo,
    applyLayout,
    hitTestLayout,
    createDefaultDecor
  };
})(window);
