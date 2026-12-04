import {
  getWorldW,
  WORLD_H,
  DESKS,
  COLLIDERS,
  ZONES,
  FURNITURE_SPECS,
  LAYOUT_EXTRAS,
  rebuildLayoutColliders,
  onTerraceChange,
} from "./config.js";

// ---- Color Manipulation Helpers ----
function shadeColor(hex, factor) {
  const clean = (hex || "#888888").replace("#", "");
  const num = parseInt(clean, 16);
  if (Number.isNaN(num)) return hex;
  const r = Math.max(
    0,
    Math.min(255, Math.round(((num >> 16) & 255) * factor)),
  );
  const g = Math.max(
    0,
    Math.min(255, Math.round(((num >> 8) & 255) * factor)),
  );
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
  const worldW = getWorldW();
  if (
    x - radius < 24 ||
    x + radius > worldW - 24 ||
    y - radius < 96 ||
    y + radius > WORLD_H - 24
  ) {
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
    x: Math.max(36, Math.min(getWorldW() - 36, nx)),
    y: Math.max(108, Math.min(WORLD_H - 36, ny)),
  };
}

// ---- Lightweight A* Pathfinding for Click-to-Walk ----
const NAV_CELL = 20;
const NAV_ROWS = WORLD_H / NAV_CELL; // 45
let navCols = getWorldW() / NAV_CELL;
let navGrid = null;

onTerraceChange(() => {
  navGrid = null;
});

function buildNavGrid() {
  navCols = Math.floor(getWorldW() / NAV_CELL);
  navGrid = new Uint8Array(navCols * NAV_ROWS);
  for (let gy = 0; gy < NAV_ROWS; gy++) {
    for (let gx = 0; gx < navCols; gx++) {
      const wx = gx * NAV_CELL + NAV_CELL * 0.5;
      const wy = gy * NAV_CELL + NAV_CELL * 0.5;
      navGrid[gy * navCols + gx] = isBlocked(wx, wy, 11) ? 1 : 0;
    }
  }
}

function findNearestWalkableCell(gx, gy) {
  if (!navGrid) buildNavGrid();
  gx = Math.max(1, Math.min(navCols - 2, gx));
  gy = Math.max(5, Math.min(NAV_ROWS - 2, gy));
  if (navGrid[gy * navCols + gx] === 0) return { gx, gy };

  for (let r = 1; r <= 8; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        const cx = gx + dx;
        const cy = gy + dy;
        if (cx > 0 && cx < navCols - 1 && cy > 4 && cy < NAV_ROWS - 1) {
          if (navGrid[cy * navCols + cx] === 0) {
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

  const startCell = findNearestWalkableCell(
    Math.floor(startX / NAV_CELL),
    Math.floor(startY / NAV_CELL),
  );
  const goalCell = findNearestWalkableCell(
    Math.floor(finalGoalX / NAV_CELL),
    Math.floor(finalGoalY / NAV_CELL),
  );
  if (!startCell || !goalCell) return [];

  const total = navCols * NAV_ROWS;
  const startIdx = startCell.gy * navCols + startCell.gx;
  const goalIdx = goalCell.gy * navCols + goalCell.gx;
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
  open.push({
    idx: startIdx,
    f: Math.hypot(goalCell.gx - startCell.gx, goalCell.gy - startCell.gy),
  });
  inOpen[startIdx] = 1;

  const dirs = [
    [1, 0, 1],
    [-1, 0, 1],
    [0, 1, 1],
    [0, -1, 1],
    [1, 1, 1.414],
    [-1, 1, 1.414],
    [1, -1, 1.414],
    [-1, -1, 1.414],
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

    const cx = cIdx % navCols;
    const cy = (cIdx / navCols) | 0;

    for (let d = 0; d < dirs.length; d++) {
      const nx = cx + dirs[d][0];
      const ny = cy + dirs[d][1];
      if (nx <= 0 || nx >= navCols - 1 || ny <= 4 || ny >= NAV_ROWS - 1)
        continue;
      const nIdx = ny * navCols + nx;
      if (closed[nIdx] || navGrid[nIdx] === 1) continue;

      // Prevent diagonal corner cutting through obstacles
      if (dirs[d][0] !== 0 && dirs[d][1] !== 0) {
        if (
          navGrid[cy * navCols + nx] === 1 ||
          navGrid[ny * navCols + cx] === 1
        )
          continue;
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
    const gx = cur % navCols;
    const gy = (cur / navCols) | 0;
    rawPoints.push({
      x: gx * NAV_CELL + NAV_CELL * 0.5,
      y: gy * NAV_CELL + NAV_CELL * 0.5,
    });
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
          if (
            p.id !== localId &&
            p.state === "working" &&
            p.deskId === d.id
          ) {
            taken = true;
            break;
          }
        }
      }
      if (!taken) {
        return {
          type: "chair",
          deskId: d.id,
          x: d.chairX,
          y: d.chairY,
          dir: d.sitDir,
        };
      }
    }
  }

  // Check Breakroom coffee machine trigger
  if (pointInRect(x, y, ZONES.coffeeTrigger)) {
    return { type: "coffee" };
  }

  // Check Ping-Pong / Arcade chill zone
  if (pointInRect(x, y, ZONES.arcadeZone)) {
    return { type: "arcade" };
  }

  return null;
}

// ---- Time-of-Day Lighting Computation ----
function getDaylightInfo(date) {
  const d = date || new Date();
  const h = d.getHours() + d.getMinutes() / 60;
  if (h >= 6 && h < 11.5) {
    return {
      phase: "morning",
      label: "Morning",
      icon: "☀️",
      skyTop: "#5ca9e6",
      skyBottom: "#c9e8fb",
      rayColor: "rgba(255, 252, 232, 0.14)",
      tint: "rgba(235, 248, 255, 0.04)",
      lampStrength: 0.12,
      stars: 0,
    };
  }
  if (h >= 11.5 && h < 17) {
    return {
      phase: "afternoon",
      label: "Afternoon",
      icon: "🌤️",
      skyTop: "#4a90d9",
      skyBottom: "#b8dff5",
      rayColor: "rgba(255, 238, 188, 0.16)",
      tint: "rgba(255, 236, 195, 0.06)",
      lampStrength: 0.15,
      stars: 0,
    };
  }
  if (h >= 17 && h < 20) {
    return {
      phase: "evening",
      label: "Sunset",
      icon: "🌅",
      skyTop: "#57467b",
      skyBottom: "#f29563",
      rayColor: "rgba(255, 166, 94, 0.20)",
      tint: "rgba(225, 118, 66, 0.11)",
      lampStrength: 0.45,
      stars: 0.25,
    };
  }
  return {
    phase: "night",
    label: "Night",
    icon: "🌙",
    skyTop: "#101830",
    skyBottom: "#23325a",
    rayColor: "rgba(130, 165, 235, 0.10)",
    tint: "rgba(16, 26, 56, 0.27)",
    lampStrength: 0.85,
    stars: 1,
  };
}

// Sync persisted office layout (desks, decor, notes) sent from host database
function applyLayout(layout) {
  if (!layout || typeof layout !== "object") return;
  if (Array.isArray(layout.desks)) {
    const mugPalette = [
      "#e05a4f",
      "#3b7dd8",
      "#e5a93b",
      "#4fa872",
      "#ec7fa3",
    ];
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
        sitDir: d.sitDir || "down",
        label: typeof d.label === "string" ? d.label : "",
        mugColor: d.mugColor || mugPalette[(id + 1) % mugPalette.length],
        hasPlant:
          d.hasPlant !== undefined ? !!d.hasPlant : (id + 1) % 3 === 0,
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
    const pw = Math.max(
      82,
      Math.round(String(nt.text || "").length * 7 + 26),
    );
    if (
      wx >= nt.x - pw / 2 - 4 &&
      wx <= nt.x + pw / 2 + 4 &&
      wy >= nt.y - 16 &&
      wy <= nt.y + 16
    ) {
      return { kind: "note", id: nt.id, item: nt };
    }
  }
  // 2. Potted Plants
  for (let i = LAYOUT_EXTRAS.decor.length - 1; i >= 0; i--) {
    const pl = LAYOUT_EXTRAS.decor[i];
    if (!pl || pl.kind !== "plant") continue;
    if (Math.hypot(wx - pl.x, wy - (pl.y - 6)) <= 22) {
      return { kind: "plant", id: pl.id, item: pl };
    }
  }
  // 3. Sorted Custom Shop Furniture & Showpieces
  for (let i = LAYOUT_EXTRAS.decor.length - 1; i >= 0; i--) {
    const fn = LAYOUT_EXTRAS.decor[i];
    if (!fn || fn.kind !== "furniture") continue;
    const spec = FURNITURE_SPECS[fn.variant];
    if (!spec || spec.layer === "floor") continue;
    const fw = fn.w || spec.w;
    const fh = fn.h || spec.h;
    if (
      wx >= fn.x - 4 &&
      wx <= fn.x + fw + 4 &&
      wy >= fn.y - 8 &&
      wy <= fn.y + fh + 4
    ) {
      return { kind: "furniture", id: fn.id, item: fn };
    }
  }
  // 4. Desks & their Swivel Chairs
  for (let i = DESKS.length - 1; i >= 0; i--) {
    const d = DESKS[i];
    if (
      (wx >= d.x - 4 &&
        wx <= d.x + d.w + 4 &&
        wy >= d.y - 4 &&
        wy <= d.y + d.h + 4) ||
      Math.hypot(wx - d.chairX, wy - d.chairY) <= 18
    ) {
      return { kind: "desk", id: d.id, item: d };
    }
  }
  // 5. Floor-Layer Custom Shop Furniture (rugs, zen garden, arcane sigil, dance floor)
  for (let i = LAYOUT_EXTRAS.decor.length - 1; i >= 0; i--) {
    const fn = LAYOUT_EXTRAS.decor[i];
    if (!fn || fn.kind !== "furniture") continue;
    const spec = FURNITURE_SPECS[fn.variant];
    if (!spec || spec.layer !== "floor") continue;
    const fw = fn.w || spec.w;
    const fh = fn.h || spec.h;
    if (wx >= fn.x && wx <= fn.x + fw && wy >= fn.y && wy <= fn.y + fh) {
      return { kind: "furniture", id: fn.id, item: fn };
    }
  }
  // 6. Area Rugs (checked last because desks & plants sit on top of them)
  for (let i = LAYOUT_EXTRAS.decor.length - 1; i >= 0; i--) {
    const rg = LAYOUT_EXTRAS.decor[i];
    if (!rg || rg.kind !== "rug") continue;
    if (wx >= rg.x && wx <= rg.x + rg.w && wy >= rg.y && wy <= rg.y + rg.h) {
      return { kind: "rug", id: rg.id, item: rg };
    }
  }
  return null;
}

export {
  shadeColor,
  lerp,
  pointInRect,
  PLAYER_RADIUS,
  isBlocked,
  resolveMovement,
  computePath,
  detectInteraction,
  getDaylightInfo,
  applyLayout,
  hitTestLayout,
};
