const os = require('os');
const path = require('path');

const ROOT_DIR = path.resolve(__dirname, '..', '..');

const PORT = parseInt(process.env.PORT, 10) || 3000;
const TICK_MS = 50; // 20Hz simulation & broadcast rate
const BASE_WORLD_W = 1600;
const TERRACE_WORLD_W = 2080;
const WORLD_W = BASE_WORLD_W;
const WORLD_H = 900;
const STARTER_COINS = 200;
const SQLITE_MAGIC = Buffer.from('SQLite format 3\0', 'ascii');
const REQUIRED_TABLES = ['office_meta', 'office_layout', 'users', 'user_inventory', 'coin_ledger'];
const DB_PATH = process.env.DB_PATH
  ? path.resolve(process.env.DB_PATH)
  : path.join(ROOT_DIR, 'data', 'office.db');
const DATA_DIR = path.dirname(DB_PATH);
const LEGACY_JSON_DB_PATH = path.join(DATA_DIR, 'office-db.json');

const VALID_HAIR_STYLES = new Set(['short', 'spiky', 'bob', 'ponytail', 'curly']);
const FREE_OUTFIT_STYLES = new Set(['tee', 'hoodie', 'shirt']);
const FREE_ACCESSORIES = new Set(['none', 'glasses', 'headphones', 'cat_ears', 'cap']);
const FREE_TRAILS = new Set(['none']);
const VALID_DIRS = new Set(['up', 'down', 'left', 'right']);
const VALID_STATES = new Set(['idle', 'walk', 'working', 'drinking_coffee', 'playing']);
const VALID_EMOTES = new Set(['wave', 'heart', 'coffee']);

// Coin economy, inflation & social constants
const DAILY_CHECKIN_REWARD = 145;
const DESK_WORK_REWARD = 20;
const DESK_WORK_INTERVAL_MS = parseInt(process.env.DESK_WORK_INTERVAL_MS, 10) || 180000; // 3 minutes
const DESK_WORK_DAILY_CAP = 240;
const PIGGY_BANK_MIN_DEPOSIT = 10;
const TERRACE_UNLOCK_COST = 2500;
const TREAT_COFFEE_BASE_COST = 50;
const TREAT_COFFEE_RECIPIENT_BONUS = 20;
const MEAL_RALLY_BASE_COST = 20;
const MEAL_RALLY_DURATION_MS = 20000;
const MEAL_RALLY_COOLDOWN_MS = 20000;

const INFLATION_TIERS = [
  { max: 1999, multiplier: 1.0, inflationPct: 0, tierName: 'Stable', nextThreshold: 2000 },
  { max: 4999, multiplier: 1.2, inflationPct: 20, tierName: 'Warming', nextThreshold: 5000 },
  { max: 9999, multiplier: 1.5, inflationPct: 50, tierName: 'Booming', nextThreshold: 10000 },
  { max: 19999, multiplier: 1.85, inflationPct: 85, tierName: 'Overheated', nextThreshold: 20000 },
  { max: Infinity, multiplier: 2.25, inflationPct: 125, tierName: 'Hyperinflation', nextThreshold: null },
];

// East wall segments along x=1576 when Rooftop Terrace is unlocked
// Leaves two wide sliding glass doorways: y=200..320 (Breakroom) and y=610..730 (Meeting Room)
const TERRACE_EAST_WALL_SEGMENTS = [
  { x: 1576, y: 92, w: 16, h: 108 },
  { x: 1576, y: 320, w: 16, h: 290 },
  { x: 1576, y: 730, w: 16, h: 146 },
];

const GRID_SNAP = 20;
const MAX_DESKS = 36;
const MAX_DECOR = 120;
const MAX_NOTES = 24;
const VALID_PLANT_VARIANTS = new Set(['tall', 'round', 'cactus']);
const VALID_RUG_VARIANTS = new Set(['sage', 'terracotta', 'teal', 'indigo']);
const VALID_NOTE_STYLES = new Set(['dark', 'amber', 'cyan']);
const DESK_MUG_PALETTE = ['#e05a4f', '#3b7dd8', '#e5a93b', '#4fa872', '#ec7fa3'];

const STATIC_NPC_OBSTACLES = [
  { x: 10, y: 365, w: 114, h: 150 },
  { x: 46, y: 114, w: 78, h: 42 },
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

function getBaseUrl() {
  if (process.env.PUBLIC_URL && process.env.PUBLIC_URL.trim()) {
    return process.env.PUBLIC_URL.trim().replace(/\/+$/, '').replace(/\/play$/i, '');
  }
  const ip = detectLanIp();
  return `http://${ip}:${PORT}`;
}

const BASE_URL = getBaseUrl();
const JOIN_URL = `${BASE_URL}/play`;

module.exports = {
  ROOT_DIR,
  PORT,
  TICK_MS,
  BASE_WORLD_W,
  TERRACE_WORLD_W,
  WORLD_W,
  WORLD_H,
  STARTER_COINS,
  SQLITE_MAGIC,
  REQUIRED_TABLES,
  DB_PATH,
  DATA_DIR,
  LEGACY_JSON_DB_PATH,
  VALID_HAIR_STYLES,
  FREE_OUTFIT_STYLES,
  FREE_ACCESSORIES,
  FREE_TRAILS,
  VALID_DIRS,
  VALID_STATES,
  VALID_EMOTES,
  DAILY_CHECKIN_REWARD,
  DESK_WORK_REWARD,
  DESK_WORK_INTERVAL_MS,
  DESK_WORK_DAILY_CAP,
  PIGGY_BANK_MIN_DEPOSIT,
  TERRACE_UNLOCK_COST,
  TREAT_COFFEE_BASE_COST,
  TREAT_COFFEE_RECIPIENT_BONUS,
  MEAL_RALLY_BASE_COST,
  MEAL_RALLY_DURATION_MS,
  MEAL_RALLY_COOLDOWN_MS,
  INFLATION_TIERS,
  TERRACE_EAST_WALL_SEGMENTS,
  GRID_SNAP,
  MAX_DESKS,
  MAX_DECOR,
  MAX_NOTES,
  VALID_PLANT_VARIANTS,
  VALID_RUG_VARIANTS,
  VALID_NOTE_STYLES,
  DESK_MUG_PALETTE,
  STATIC_NPC_OBSTACLES,
  detectLanIp,
  getBaseUrl,
  BASE_URL,
  JOIN_URL,
};
