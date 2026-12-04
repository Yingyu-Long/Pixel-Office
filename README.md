<p align="center">
  <img src="assets/festo-digital-business.jpg" alt="FESTO Digital Business" width="100%" />
</p>

# 🏢 Office Pixel World

A local-network multiplayer 2D 16-bit pixel office web app designed for coworkers and a shared office TV display — powered by Node.js's built-in **SQLite (`node:sqlite`)** database with zero external cloud or CDN dependencies.

---

## ✨ Features

### 🚪 Onboarding & Role Selection (`/`)
- **📺 Office TV Display Setup**: On first launch (when `./data/office.db` does not exist yet), initialize a **New Office** (Office Name + scrypt-hashed 4–6 digit Admin PIN) or **Import a Backup (`.db` or `.json`)** to migrate seamlessly from another TV host.
- **Automatic Legacy Migration**: If a legacy `./data/office-db.json` file is present on startup, it is automatically migrated into `./data/office.db` inside a transaction and archived as `office-db.json.migrated`.

### 🧑‍💻 Coworker Client (`/play`)
- **Accounts & Cross-Device Persistence**: Register or log in with a username & password (hashed with `crypto.scryptSync`). Returning devices auto-authenticate with persistent HMAC session tokens for 1-click entry, and logging in from any laptop or phone resumes your exact `(x, y)` spot, desk, avatar, and coin balance.
- **Transactional Coin Ledger & Inventory**: Every new coworker starts with **🪙 100 coins** (logged in `coin_ledger` as `starter_bonus`), backed by ACID SQLite transactions (`adjustUserCoins`, `transferCoins`, `purchaseInventoryItem`) and an authenticated `GET /api/coins/ledger` endpoint.
- **Stay in Place & Clock Out**: Closing your browser leaves your pixel avatar right where you left it on TV mode; click **🚪 Leave** to clock out or **↪ Log Out** to switch accounts.
- **Desktop & Mobile Controls**: `WASD` / Arrow Keys, click-to-walk A* pathfinding, `Enter` for 6-second speech bubbles, auto-detected mobile touch D-pad, dual camera modes (**🔍 Follow Me** / **🗺️ Full Office**), emotes, **🐱 Call Cat**, and **✈️ Throw Plane**.

### 📺 Macro Office TV Display (`/tv`)
- **Full-Bleed Bird's-Eye View**: Crisp `1600×900` procedural 16-bit pixel canvas (`F11` full-screen friendly) with 5 interactive zones, 3 autonomous NPCs (**Mochi**, **Roomba Bot**, **Coffee Drone**), dynamic time-of-day window & lamp lighting, and native Web Audio 8-bit chimes.
- **Offline QR Code (Points to `/play`)**: Zero-dependency ISO/IEC 18004 QR generator with a minimize/expand toggle (`−` / `QR +` or press `Q`).
- **⚙️ TV-to-TV SQLite Backup & Restore Modal**: Unlocked via the Admin PIN to inspect office stats, **⬇️ Export SQLite (`.db`)** (WAL-free compacted snapshot via `VACUUM INTO`), **⬇️ Export JSON (`.json`)**, and drag-and-drop **⬆️ Restore Backup (`.db` or `.json`)** with live broadcast sync across all clients.

---

## 🚀 Quick Start

Requires **Node.js `>= 22.5.0`** (Node 24 recommended) for built-in `node:sqlite`.

### Run directly with Node.js
```bash
npm install && npm start
```
Then open:
- **Onboarding & Setup**: `http://localhost:3000/`
- **Macro Office TV Display**: `http://localhost:3000/tv` (press `F11` for full-screen)
- **Coworker Client**: `http://localhost:3000/play` (or scan the QR code on `/tv`)

### Run with Docker Compose (`node:24-alpine`)
```bash
docker compose up -d --build
```
The SQLite database is persisted via `./data:/app/data` (`./data/office.db`) so your office survives `git pull && docker compose up -d --build`.
> **Note for macOS / Windows Docker Desktop**: Uncomment and set `PUBLIC_URL=http://<YOUR_LAN_IP>:3000` in `docker-compose.yml` so the TV QR code points phones directly to `http://<YOUR_LAN_IP>:3000/play` on the office Wi-Fi.

---

## 📁 Project Structure

```text
.
├── assets/
│   └── festo-digital-business.jpg
├── data/                         # Local SQLite database (gitignored)
│   └── office.db
├── public/
│   ├── game-world.js
│   ├── index.html                # /play Coworker Client
│   ├── onboarding.html           # / Onboarding & TV Setup
│   └── tv.html                   # /tv Macro TV Display & SQLite Admin
├── .gitignore
├── Dockerfile                    # node:24-alpine
├── README.md
├── docker-compose.yml
├── package.json
└── server.js
```
