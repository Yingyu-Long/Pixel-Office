'use strict';

const http = require('http');
const path = require('path');
const express = require('express');
const { WebSocketServer } = require('ws');

const { PORT, DB_PATH, BASE_URL, JOIN_URL } = require('./src/config/constants');
const { SHOP_CATALOG } = require('./src/config/shop-catalog');
const { FURNITURE_SPECS } = require('./src/config/furniture-specs');
const {
  closeSqliteSafely,
  getUserByUsername,
  getUserInventory,
  getActiveLayout,
  getWorldW,
  isTerraceUnlocked,
  getCompanyCoins,
  getCompanyOwnedFurniture,
  getUnlimitedUsers,
  isUserUnlimited,
  setUserUnlimited,
} = require('./src/db/store');
const {
  getEconomySnapshot,
  getInflatedPrice,
  getCompanyStatus,
  adjustUserCoins,
  grantCompanyCoins,
  transferCoins,
  purchaseInventoryItem,
} = require('./src/db/economy');
const world = require('./src/world/engine');
const { registerDbAdminRoutes } = require('./src/routes/db-admin');
const { registerAuthRoutes } = require('./src/routes/auth');
const { registerShopLayoutRoutes } = require('./src/routes/shop-layout');
const { registerCompanySocialRoutes } = require('./src/routes/company-social');
const { attachWebSocketHandlers } = require('./src/ws/socket-handler');

// ---- Express App & Static Routes ----
const app = express();
const publicDir = path.join(__dirname, 'public');

app.use(
  '/api/db/import',
  express.raw({
    type: ['application/octet-stream', 'application/x-sqlite3', 'application/vnd.sqlite3'],
    limit: '50mb',
  }),
);
app.use(express.json({ limit: '25mb' }));
app.use(express.static(publicDir, { index: false }));

app.get('/', (req, res) => {
  res.sendFile(path.join(publicDir, 'onboarding.html'));
});

app.get('/play', (req, res) => {
  res.sendFile(path.join(publicDir, 'index.html'));
});

app.get('/tv', (req, res) => {
  res.sendFile(path.join(publicDir, 'tv.html'));
});

registerDbAdminRoutes(app, world);
registerAuthRoutes(app, world);
registerShopLayoutRoutes(app, world);
registerCompanySocialRoutes(app, world);

// ---- HTTP + WebSocket Server ----
const server = http.createServer(app);
const wss = new WebSocketServer({ server });
world.setWss(wss);
const { heartbeatInterval, simInterval } = attachWebSocketHandlers(wss, world);

// Load persistent SQLite database (or auto-migrate legacy office-db.json)
const startupDbInfo = world.loadDbFromDisk({ silent: require.main === module });

// Graceful shutdown: flush positions, WAL checkpoint TRUNCATE, and close SQLite cleanly
function gracefulShutdown(signal) {
  console.log(`\n[Server] Received ${signal}, flushing SQLite database...`);
  try {
    world.flushDirtyPositions();
    closeSqliteSafely();
  } catch (err) {
    console.error('[DB] Shutdown flush failed:', err.message);
  }
  clearInterval(heartbeatInterval);
  clearInterval(simInterval);
  wss.close(() => {
    server.close(() => process.exit(0));
  });
  setTimeout(() => process.exit(0), 2000).unref();
}

if (require.main === module) {
  process.on('SIGINT', () => gracefulShutdown('SIGINT'));
  process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));

  server.listen(PORT, '0.0.0.0', () => {
    const { showStartupDashboard } = require('./banner');
    showStartupDashboard({
      port: PORT,
      baseUrl: BASE_URL,
      joinUrl: JOIN_URL,
      dbPath: DB_PATH,
      dbInfo: startupDbInfo,
    });
  });
}

module.exports = {
  app,
  server,
  wss,
  DB_PATH,
  SHOP_CATALOG,
  FURNITURE_SPECS,
  getLayout: () => getActiveLayout(),
  getWorldW,
  isTerraceUnlocked,
  getCompanyCoins,
  getCompanyOwnedFurniture,
  getUnlimitedUsers,
  isUserUnlimited,
  setUserUnlimited,
  getEconomySnapshot,
  getInflatedPrice,
  getCompanyStatus,
  getNpcObstacles: () => world.getNpcObstacles(),
  world,
  loadDbFromDisk: world.loadDbFromDisk,
  closeSqliteSafely,
  flushDirtyPositions: world.flushDirtyPositions,
  adjustUserCoins,
  grantCompanyCoins,
  transferCoins,
  purchaseInventoryItem,
  applyLayoutAction: world.applyLayoutAction,
  getUserByUsername,
  getUserInventory,
};
