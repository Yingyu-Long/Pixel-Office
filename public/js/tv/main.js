import { OfficeWorld } from "../world/index.js";
import { escapeHtml } from "../shared/utils.js";
import { MiniQR } from "./qr-encoder.js";
import { ChimeSynth } from "./chime-synth.js";
import { initTvAdmin } from "./db-admin.js";

const canvas = document.getElementById("officeCanvas");
const joinCard = document.getElementById("joinCard");
const qrToggleBtn = document.getElementById("qrToggleBtn");
const qrCanvas = document.getElementById("qrCanvas");
const joinUrlText = document.getElementById("joinUrlText");
const onlineText = document.getElementById("onlineText");
const clockText = document.getElementById("clockText");
const clockIcon = document.getElementById("clockIcon");
const tickerText = document.getElementById("tickerText");
const connStatus = document.getElementById("connStatus");
const audioBtn = document.getElementById("audioBtn");
const officeTitleText = document.getElementById("officeTitleText");
const tvBankVal = document.getElementById("tvBankVal");
const tvCpiPill = document.getElementById("tvCpiPill");
const tvCpiVal = document.getElementById("tvCpiVal");
const tvMealPopup = document.getElementById("tvMealPopup");
const tvMealOrganizer = document.getElementById("tvMealOrganizer");
const tvMealCountdown = document.getElementById("tvMealCountdown");
const tvMealMessage = document.getElementById("tvMealMessage");
const tvMealParticipants = document.getElementById("tvMealParticipants");
const tvMealBarFill = document.getElementById("tvMealBarFill");

const QR_MIN_KEY = "office_pixel_tv_qr_minimized";
let qrMinimized = false;

function setQrMinimized(minimized) {
  qrMinimized = !!minimized;
  joinCard.classList.toggle("minimized", qrMinimized);
  qrToggleBtn.textContent = qrMinimized ? "QR +" : "−";
  qrToggleBtn.title = qrMinimized ? "Show QR code (Q)" : "Minimize QR code (Q)";
  qrToggleBtn.setAttribute("aria-label", qrMinimized ? "Show QR code" : "Minimize QR code");
  try {
    localStorage.setItem(QR_MIN_KEY, qrMinimized ? "1" : "0");
  } catch {}
}

try {
  if (localStorage.getItem(QR_MIN_KEY) === "1") setQrMinimized(true);
} catch {}

qrToggleBtn.addEventListener("click", (e) => {
  e.stopPropagation();
  setQrMinimized(!qrMinimized);
});

joinCard.addEventListener("click", () => {
  if (qrMinimized) setQrMinimized(false);
});

const tvAdmin = initTvAdmin({ officeTitleText });

window.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && tvAdmin.isOpen()) {
    tvAdmin.close();
    return;
  }
  if (tvAdmin.isOpen()) return;
  if (e.key.toLowerCase() === "q" && !e.metaKey && !e.ctrlKey && !e.altKey) {
    setQrMinimized(!qrMinimized);
  }
});

const renderer = new OfficeWorld.OfficeRenderer(canvas);
const synth = new ChimeSynth();

let worldState = null;
let currentJoinUrl = "";
let ws = null;
let reconnectDelay = 1000;
let reconnectTimer = null;
let activeMealRally = null;
let lastMealSecShown = -1;

function formatCpiMult(mult) {
  const n = Number.isFinite(mult) ? mult : 1;
  return `${n.toFixed(2).replace(/0$/, "")}x`;
}

function syncTvEconomyAndBank({ companyCoins, economy, terraceUnlocked }) {
  if (typeof terraceUnlocked === "boolean" && typeof OfficeWorld.setTerraceUnlocked === "function") {
    OfficeWorld.setTerraceUnlocked(terraceUnlocked);
  }
  const bankCoins =
    typeof companyCoins === "number"
      ? companyCoins
      : economy && typeof economy.companyCoins === "number"
        ? economy.companyCoins
        : null;
  if (bankCoins !== null && tvBankVal) {
    tvBankVal.textContent = bankCoins.toLocaleString();
  }
  if (economy && typeof economy === "object" && tvCpiPill && tvCpiVal) {
    const mult = Number.isFinite(economy.multiplier) ? economy.multiplier : 1.0;
    tvCpiPill.classList.toggle("show", mult > 1.001);
    tvCpiPill.classList.toggle("hot", mult >= 1.85);
    tvCpiVal.textContent = `CPI ${formatCpiMult(mult)}`;
    tvCpiPill.title = `${economy.tierName || "Stable"} (+${economy.inflationPct || 0}%) · ${(economy.totalCoins || 0).toLocaleString()} coins in circulation`;
  }
}

function renderMealParticipants(list) {
  if (!tvMealParticipants) return;
  const arr = Array.isArray(list) ? list : [];
  tvMealParticipants.innerHTML = arr
    .map(
      (name) =>
        `<span class="tv-meal-chip"><span class="tv-meal-chip-dot"></span>${escapeHtml(name)}</span>`,
    )
    .join("");
}

function showMealRallyPopup(evt, playSound = true) {
  if (!evt || !evt.expiresAt || Date.now() >= evt.expiresAt) return;
  activeMealRally = {
    id: evt.rallyId || evt.id,
    organizer: evt.organizer || "Coworker",
    message: evt.message || "Meal Rally! Who is hungry?",
    durationMs: evt.durationMs || 20000,
    expiresAt: evt.expiresAt,
    participants: Array.isArray(evt.participants) ? [...evt.participants] : [],
  };
  lastMealSecShown = -1;
  if (tvMealOrganizer) tvMealOrganizer.textContent = `Called by ${activeMealRally.organizer}`;
  if (tvMealMessage) tvMealMessage.textContent = activeMealRally.message;
  renderMealParticipants(activeMealRally.participants);
  if (tvMealPopup) tvMealPopup.classList.add("show");
  if (playSound) synth.playBellRing();
}

function updateMealRallyPopup(evt) {
  if (!evt) return;
  if (!activeMealRally || (evt.rallyId && activeMealRally.id !== evt.rallyId)) {
    if (evt.expiresAt && Date.now() < evt.expiresAt) {
      showMealRallyPopup(evt, false);
    }
    return;
  }
  if (Array.isArray(evt.participants)) {
    activeMealRally.participants = [...evt.participants];
    renderMealParticipants(activeMealRally.participants);
  }
}

function tickMealRallyPopup() {
  if (!activeMealRally) return;
  const remaining = activeMealRally.expiresAt - Date.now();
  if (remaining <= 0) {
    activeMealRally = null;
    lastMealSecShown = -1;
    if (tvMealPopup) tvMealPopup.classList.remove("show");
    return;
  }
  const sec = Math.max(0, Math.ceil(remaining / 1000));
  if (sec !== lastMealSecShown && tvMealCountdown) {
    lastMealSecShown = sec;
    tvMealCountdown.textContent = `${sec}s`;
  }
  if (tvMealBarFill) {
    const pct = Math.max(0, Math.min(100, (remaining / activeMealRally.durationMs) * 100));
    tvMealBarFill.style.width = `${pct.toFixed(1)}%`;
  }
}

function resizeCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);
}
window.addEventListener("resize", resizeCanvas);
resizeCanvas();

audioBtn.addEventListener("click", () => {
  const on = synth.toggle();
  audioBtn.textContent = on ? "🔊" : "🔇";
  audioBtn.classList.toggle("active", on);
});

function updateJoinCard(joinUrl, onlineCount, officeName) {
  if (officeName) {
    officeTitleText.textContent = officeName;
  }
  if (joinUrl && joinUrl !== currentJoinUrl) {
    currentJoinUrl = joinUrl;
    joinUrlText.textContent = joinUrl;
    MiniQR.renderToCanvas(qrCanvas, joinUrl);
  }
  if (typeof onlineCount === "number") {
    onlineText.textContent = `${onlineCount} Online`;
  }
}

function setTicker(text) {
  if (!text) return;
  tickerText.style.opacity = "0.35";
  setTimeout(() => {
    tickerText.textContent = text;
    tickerText.style.opacity = "1";
  }, 120);
}

async function fetchConfig() {
  try {
    const res = await fetch("/api/config", { cache: "no-store" });
    if (!res.ok) return;
    const cfg = await res.json();
    updateJoinCard(cfg.joinUrl, cfg.onlineCount, cfg.officeName);
    syncTvEconomyAndBank({
      companyCoins: cfg.companyCoins,
      economy: cfg.economy,
      terraceUnlocked: cfg.terraceUnlocked,
    });
  } catch {
    if (!currentJoinUrl) {
      const fallback = `${location.protocol}//${location.host}/play`;
      updateJoinCard(fallback, 0);
    }
  }
}

function updateClock() {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  clockText.textContent = `${hh}:${mm}`;
  const info = OfficeWorld.getDaylightInfo(now);
  clockIcon.textContent = info.icon;
}
updateClock();
setInterval(updateClock, 5000);

function handleServerEvent(evt) {
  if (!evt) return;
  if (evt.kind === "plane_impact") {
    renderer.spawnConfetti(evt.x, evt.y);
    synth.playPop();
    return;
  }
  if (evt.kind === "coffee_delivery" && Number.isFinite(evt.x)) {
    renderer.spawnSparkle(evt.x, evt.y - 10, "#f59e0b");
    renderer.spawnHeart(evt.x, evt.y - 16);
    if (evt.isTreat) {
      renderer.spawnConfetti(evt.x, evt.y - 12);
      synth.playPop();
    }
  }
  if (evt.kind === "meal_rally") {
    showMealRallyPopup(evt, true);
  } else if (evt.kind === "meal_rally_update") {
    updateMealRallyPopup(evt);
    return;
  } else if (evt.kind === "join") {
    synth.playJoin();
  } else if (evt.kind === "plane") {
    synth.playWhoosh();
  } else if (evt.kind === "pet" || evt.kind === "call_cat") {
    synth.playMeow();
  } else if (evt.kind === "terrace") {
    renderer.spawnConfetti(1584, 260);
    renderer.spawnConfetti(1584, 670);
    synth.playJoin();
  }
  if (evt.text) setTicker(evt.text);
}

function connectWs() {
  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }
  const proto = location.protocol === "https:" ? "wss:" : "ws:";
  ws = new WebSocket(`${proto}//${location.host}`);

  ws.addEventListener("open", () => {
    reconnectDelay = 1000;
    connStatus.classList.remove("show");
    ws.send(JSON.stringify({ type: "spectate" }));
  });

  ws.addEventListener("message", (ev) => {
    let msg;
    try {
      msg = JSON.parse(ev.data);
    } catch {
      return;
    }
    if (msg.type === "init") {
      syncTvEconomyAndBank({
        companyCoins: msg.company ? msg.company.companyCoins : undefined,
        economy: msg.economy,
        terraceUnlocked: msg.terraceUnlocked,
      });
      if (msg.layout && typeof OfficeWorld.applyLayout === "function") {
        OfficeWorld.applyLayout(msg.layout);
      }
      if (msg.joinUrl || msg.officeName) {
        updateJoinCard(msg.joinUrl, msg.state ? msg.state.onlineCount : 0, msg.officeName);
      }
      if (msg.state) worldState = msg.state;
      if (msg.activeMealRally) showMealRallyPopup(msg.activeMealRally, false);
      if (Array.isArray(msg.recentEvents) && msg.recentEvents.length > 0) {
        setTicker(msg.recentEvents[0].text);
      }
    } else if (msg.type === "db_reloaded") {
      syncTvEconomyAndBank({
        companyCoins: msg.company ? msg.company.companyCoins : undefined,
        economy: msg.economy,
        terraceUnlocked: msg.terraceUnlocked,
      });
      if (msg.layout && typeof OfficeWorld.applyLayout === "function") {
        OfficeWorld.applyLayout(msg.layout);
      }
      if (msg.state) worldState = msg.state;
      updateJoinCard(currentJoinUrl, msg.state ? msg.state.onlineCount : 0, msg.officeName);
      setTicker(`Office database restored: ${msg.officeName || "Office Pixel World"}`);
    } else if (msg.type === "economy_update") {
      syncTvEconomyAndBank({ economy: msg.economy });
    } else if (msg.type === "company_update") {
      syncTvEconomyAndBank({
        companyCoins: msg.company ? msg.company.companyCoins : undefined,
        economy: msg.company ? msg.company.economy : undefined,
        terraceUnlocked: msg.company ? msg.company.terraceUnlocked : undefined,
      });
    } else if (msg.type === "terrace_unlocked") {
      syncTvEconomyAndBank({
        companyCoins: msg.company ? msg.company.companyCoins : undefined,
        economy: msg.economy,
        terraceUnlocked: true,
      });
      if (msg.layout && typeof OfficeWorld.applyLayout === "function") {
        OfficeWorld.applyLayout(msg.layout);
      }
      renderer.spawnConfetti(1584, 260);
      renderer.spawnConfetti(1584, 670);
      synth.playJoin();
    } else if (msg.type === "layout_update") {
      if (msg.layout && typeof OfficeWorld.applyLayout === "function") {
        OfficeWorld.applyLayout(msg.layout);
      }
      if (msg.summary) {
        setTicker(msg.summary);
      }
    } else if (msg.type === "state") {
      worldState = msg;
      onlineText.textContent = `${msg.onlineCount || 0} Online`;
      syncTvEconomyAndBank({
        companyCoins: msg.companyCoins,
        economy: msg.economy,
        terraceUnlocked: msg.terraceUnlocked,
      });
    } else if (msg.type === "event") {
      handleServerEvent(msg.event);
    }
  });

  ws.addEventListener("close", () => {
    connStatus.classList.add("show");
    reconnectTimer = setTimeout(connectWs, reconnectDelay);
    reconnectDelay = Math.min(8000, Math.round(reconnectDelay * 1.5));
  });

  ws.addEventListener("error", () => {
    try {
      ws.close();
    } catch {}
  });
}

window.addEventListener("online", () => {
  if (!ws || ws.readyState !== WebSocket.OPEN) connectWs();
});

function frameLoop() {
  tickMealRallyPopup();
  renderer.render(worldState, { camera: { mode: "full" } });
  requestAnimationFrame(frameLoop);
}

fetchConfig();
connectWs();
requestAnimationFrame(frameLoop);
