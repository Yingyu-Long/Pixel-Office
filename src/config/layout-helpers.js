const crypto = require('crypto');
const {
  WORLD_W,
  WORLD_H,
  GRID_SNAP,
  VALID_DIRS,
  VALID_PLANT_VARIANTS,
  VALID_RUG_VARIANTS,
  VALID_NOTE_STYLES,
  DESK_MUG_PALETTE,
} = require('./constants');
const { FURNITURE_SPECS } = require('./furniture-specs');

function snapToGrid(val, grid = GRID_SNAP) {
  return Math.round(Number(val) / grid) * grid;
}

function sanitizeDeskLabel(raw) {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[\r\n\t]+/g, ' ').trim().slice(0, 18);
}

function sanitizeNoteText(raw) {
  if (typeof raw !== 'string') return 'TEAM ZONE';
  const cleaned = raw.replace(/[\r\n\t]+/g, ' ').trim().slice(0, 24);
  return cleaned || 'TEAM ZONE';
}

function buildDeskGeometry({ id, x, y, sitDir = 'down', label = '', mugColor, hasPlant, snap = false, worldW = WORLD_W }) {
  const dir = VALID_DIRS.has(sitDir) ? sitDir : 'down';
  const vertical = dir === 'left' || dir === 'right';
  const w = vertical ? 52 : 124;
  const h = vertical ? 124 : 52;

  let nx = Number.isFinite(x) ? Number(x) : 340;
  let ny = Number.isFinite(y) ? Number(y) : 220;
  if (snap) {
    nx = snapToGrid(nx);
    ny = snapToGrid(ny);
  }

  // Clamp cleanly inside walkable office/terrace floor leaving room for swivel chair
  const minX = dir === 'right' ? 60 : 40;
  const maxX = worldW - (dir === 'left' ? 60 : 40) - w;
  const minY = dir === 'down' ? 120 : 100;
  const maxY = WORLD_H - (dir === 'up' ? 60 : 40) - h;
  nx = Math.max(minX, Math.min(maxX, Math.round(nx)));
  ny = Math.max(minY, Math.min(maxY, Math.round(ny)));

  let chairX = nx + Math.round(w / 2);
  let chairY = ny - 18;
  if (dir === 'up') {
    chairX = nx + Math.round(w / 2);
    chairY = ny + h + 22;
  } else if (dir === 'right') {
    chairX = nx - 20;
    chairY = ny + Math.round(h / 2);
  } else if (dir === 'left') {
    chairX = nx + w + 20;
    chairY = ny + Math.round(h / 2);
  }

  const cleanId = Number.isInteger(id) && id >= 0 ? id : 0;
  return {
    id: cleanId,
    x: nx,
    y: ny,
    w,
    h,
    centerX: nx + Math.round(w / 2),
    centerY: ny + Math.round(h / 2),
    chairX,
    chairY,
    sitDir: dir,
    label: sanitizeDeskLabel(label),
    mugColor:
      typeof mugColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(mugColor.trim())
        ? mugColor.trim()
        : DESK_MUG_PALETTE[(cleanId + 1) % DESK_MUG_PALETTE.length],
    hasPlant: hasPlant !== undefined ? Boolean(hasPlant) : (cleanId + 1) % 3 === 0
  };
}

// Canonical 16 desk positions (matched identically in public/game-world.js)
function createDefaultDesks() {
  const list = [];
  const cols = [340, 472, 724, 856];
  const rows = [
    { deskY: 214, sitDir: 'down' },
    { deskY: 276, sitDir: 'up' },
    { deskY: 546, sitDir: 'down' },
    { deskY: 608, sitDir: 'up' }
  ];
  let id = 0;
  for (const r of rows) {
    for (const x of cols) {
      list.push(
        buildDeskGeometry({
          id: id++,
          x,
          y: r.deskY,
          sitDir: r.sitDir,
          label: '',
          snap: false
        })
      );
    }
  }
  return list;
}

// Seed default potted plants & cozy woven area rugs (editable in Build Mode)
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

function sanitizeDecorItem(raw, fallbackId, worldW = WORLD_W) {
  if (!raw || typeof raw !== 'object') return null;
  const kind =
    raw.kind === 'rug'
      ? 'rug'
      : raw.kind === 'plant'
        ? 'plant'
        : raw.kind === 'furniture'
          ? 'furniture'
          : null;
  if (!kind) return null;
  const id =
    typeof raw.id === 'string' && raw.id.trim()
      ? raw.id.trim().slice(0, 48)
      : fallbackId || `${kind}_${crypto.randomBytes(4).toString('hex')}`;

  if (kind === 'plant') {
    const variant = VALID_PLANT_VARIANTS.has(raw.variant) ? raw.variant : 'tall';
    const x = Math.max(40, Math.min(worldW - 40, Math.round(Number.isFinite(raw.x) ? raw.x : 300)));
    const y = Math.max(104, Math.min(WORLD_H - 40, Math.round(Number.isFinite(raw.y) ? raw.y : 300)));
    return { id, kind: 'plant', variant, x, y, w: 28, h: 28 };
  }

  if (kind === 'furniture') {
    const variant = typeof raw.variant === 'string' ? raw.variant.trim() : '';
    const spec = FURNITURE_SPECS[variant];
    if (!spec) return null;
    const w = spec.w;
    const h = spec.h;
    const x = Math.max(30, Math.min(worldW - 30 - w, Math.round(Number.isFinite(raw.x) ? raw.x : 300)));
    const y = Math.max(96, Math.min(WORLD_H - 30 - h, Math.round(Number.isFinite(raw.y) ? raw.y : 300)));
    const placedBy =
      typeof raw.placedBy === 'string' && raw.placedBy.trim()
        ? raw.placedBy.trim().slice(0, 20)
        : undefined;
    const out = { id, kind: 'furniture', variant, x, y, w, h };
    if (placedBy) out.placedBy = placedBy;
    if (raw.companyOwned) out.companyOwned = true;
    return out;
  }

  const variant = VALID_RUG_VARIANTS.has(raw.variant) ? raw.variant : 'sage';
  const w = Math.max(80, Math.min(360, snapToGrid(Number.isFinite(raw.w) ? raw.w : 120)));
  const h = Math.max(60, Math.min(260, snapToGrid(Number.isFinite(raw.h) ? raw.h : 100)));
  const x = Math.max(30, Math.min(worldW - 30 - w, Math.round(Number.isFinite(raw.x) ? raw.x : 300)));
  const y = Math.max(100, Math.min(WORLD_H - 30 - h, Math.round(Number.isFinite(raw.y) ? raw.y : 300)));
  return { id, kind: 'rug', variant, x, y, w, h };
}

function sanitizeNoteItem(raw, fallbackId, worldW = WORLD_W) {
  if (!raw || typeof raw !== 'object') return null;
  const id =
    typeof raw.id === 'string' && raw.id.trim()
      ? raw.id.trim().slice(0, 48)
      : fallbackId || `note_${crypto.randomBytes(4).toString('hex')}`;
  const text = sanitizeNoteText(raw.text);
  const style = VALID_NOTE_STYLES.has(raw.style) ? raw.style : 'dark';
  const x = Math.max(80, Math.min(worldW - 80, Math.round(Number.isFinite(raw.x) ? raw.x : 660)));
  const y = Math.max(104, Math.min(WORLD_H - 40, Math.round(Number.isFinite(raw.y) ? raw.y : 440)));
  return { id, text, x, y, style };
}

function findDeskById(deskId, desksList = []) {
  if (!Number.isInteger(deskId) || deskId < 0 || !Array.isArray(desksList)) return null;
  for (let i = 0; i < desksList.length; i++) {
    if (desksList[i].id === deskId) return desksList[i];
  }
  return null;
}

function plantVariantDisplayName(variant) {
  if (variant === 'round') return 'Monstera';
  if (variant === 'cactus') return 'Cactus';
  return 'Tall Ficus';
}

module.exports = {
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
};
