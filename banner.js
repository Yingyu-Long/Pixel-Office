// banner.js — Unified yyLONG Studio Animated Banner & Launch Dashboard
'use strict';

const path = require('path');

const INNER_W = 66; // Total box width = 68 chars

const LOGO = [
  "╔══════════════════════════════════════════════════════════════════╗",
  "║                                                                  ║",
  "║                     ██╗      ██████╗ ███╗   ██╗ ██████╗          ║",
  "║   ██╗   ██╗██╗   ██╗██║     ██╔═══██╗████╗  ██║██╔════╝          ║",
  "║   ╚██╗ ██╔╝╚██╗ ██╔╝██║     ██║   ██║██╔██╗ ██║██║  ███╗         ║",
  "║    ╚████╔╝  ╚████╔╝ ██║     ██║   ██║██║╚██╗██║██║   ██║         ║",
  "║     ╚██╔╝    ╚██╔╝  ███████╗╚██████╔╝██║ ╚████║╚██████╔╝         ║",
  "║    ███╔╝    ███╔╝   ╚══════╝ ╚═════╝ ╚═╝  ╚═══╝ ╚═════╝          ║",
  "║    ╚══╝     ╚══╝                                                 ║",
  "║   ▸ STUDIO // PIXEL ENGINE          [ BUILD v1.0 // READY ]      ║",
  "╚══════════════════════════════════════════════════════════════════╝"
];

// 渐变色带：赛博青 -> 电光蓝 -> 霓虹紫 -> 品红 (ANSI 256色)
const GRADIENT = [51, 45, 39, 33, 63, 99, 135, 171, 207];

const C = {
  reset: "\x1b[0m",
  bold: "\x1b[1m",
  border: "\x1b[38;5;24m",
  rule: "\x1b[38;5;238m",
  tagline: "\x1b[38;5;245m",
  label: "\x1b[38;5;246m",
  muted: "\x1b[38;5;242m",
  white: "\x1b[1;38;5;255m",
  cyan: "\x1b[38;5;45m",
  url: "\x1b[38;5;117m",
  green: "\x1b[38;5;48m",
  amber: "\x1b[38;5;214m",
  pink: "\x1b[38;5;207m",
  red: "\x1b[38;5;203m"
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Calculate terminal column width (handles CJK full-width characters accurately)
function charWidth(ch) {
  const code = ch.codePointAt(0);
  if (
    (code >= 0x1100 && code <= 0x115f) ||
    (code >= 0x2e80 && code <= 0xa4cf) ||
    (code >= 0xac00 && code <= 0xd7a3) ||
    (code >= 0xf900 && code <= 0xfaff) ||
    (code >= 0xfe10 && code <= 0xfe6f) ||
    (code >= 0xff00 && code <= 0xff60) ||
    (code >= 0xffe0 && code <= 0xffe6)
  ) {
    return 2;
  }
  return 1;
}

function displayWidth(str) {
  let w = 0;
  for (const ch of String(str)) w += charWidth(ch);
  return w;
}

function fitEnd(str, maxCols) {
  const s = String(str);
  if (displayWidth(s) <= maxCols) return s;
  let out = "";
  let w = 0;
  for (const ch of s) {
    const cw = charWidth(ch);
    if (w + cw > maxCols - 3) break;
    out += ch;
    w += cw;
  }
  return out + "...";
}

function fitPath(fullPath, maxCols) {
  let display = String(fullPath || "");
  try {
    const rel = path.relative(process.cwd(), display);
    if (rel && !rel.startsWith("..") && !path.isAbsolute(rel)) {
      display = `./${rel.replace(/\\/g, "/")}`;
    }
  } catch {}
  if (displayWidth(display) <= maxCols) return display;
  const keepTail = Math.max(12, maxCols - 10);
  return "..." + display.slice(-keepTail);
}

function padRight(str, targetCols) {
  const pad = Math.max(0, targetCols - displayWidth(str));
  return str + " ".repeat(pad);
}

// 渲染 Logo 单帧（standalone 时用底框 ╚═╝，拼接面板时可切换底框为 ╠═╣）
function renderFrame(scanPos = -1, visibleLines = LOGO.length, joinBottom = false) {
  let output = "";
  for (let y = 0; y < visibleLines; y++) {
    let line = LOGO[y];
    if (joinBottom && y === LOGO.length - 1) {
      line = "╠" + "═".repeat(INNER_W) + "╣";
    }
    let coloredLine = "";
    for (let x = 0; x < line.length; x++) {
      const ch = line[x];
      if (ch === " ") {
        coloredLine += " ";
        continue;
      }

      const isBorder = y === 0 || y === LOGO.length - 1 || x === 0 || x === line.length - 1;
      const isTagline = y === LOGO.length - 2 && !isBorder;

      if (isBorder) {
        coloredLine += `${C.border}${ch}`;
      } else if (isTagline) {
        coloredLine += `${C.tagline}${ch}`;
      } else {
        if (scanPos >= 0 && Math.abs(x - scanPos) <= 2) {
          coloredLine += `\x1b[1;38;5;231m${ch}\x1b[22m`;
        } else {
          const colorIdx = Math.floor((x / line.length) * GRADIENT.length);
          const colorCode = GRADIENT[Math.min(colorIdx, GRADIENT.length - 1)];
          coloredLine += `\x1b[38;5;${colorCode}m${ch}`;
        }
      }
    }
    output += coloredLine + `${C.reset}\n`;
  }
  return output;
}

function frameRow(segments) {
  let visibleCols = 0;
  let inner = "";
  for (const seg of segments) {
    visibleCols += displayWidth(seg.text);
    inner += (seg.color || "") + seg.text;
  }
  const pad = Math.max(0, INNER_W - visibleCols);
  return `${C.border}║${C.reset}${inner}${" ".repeat(pad)}${C.border}║${C.reset}`;
}

function thinDivider() {
  return `${C.border}╠${C.rule}${"─".repeat(INNER_W)}${C.border}╣${C.reset}`;
}

function bottomBorder() {
  return `${C.border}╚${"═".repeat(INNER_W)}╝${C.reset}`;
}

function buildDashboardLines(info) {
  const port = info.port || 3000;
  const baseUrl = info.baseUrl || `http://localhost:${port}`;
  const joinUrl = info.joinUrl || `${baseUrl}/play`;
  const dbPath = info.dbPath || "./data/office.db";
  const dbInfo = info.dbInfo || { status: "awaiting_onboarding" };

  const lines = [];

  // Title + Live Port Status Row
  const leftTitle = "  ● OFFICE PIXEL WORLD";
  const rightStatus = `ONLINE · PORT ${port}  `;
  const midSpaces = Math.max(1, INNER_W - displayWidth(leftTitle) - displayWidth(rightStatus));
  lines.push(
    frameRow([
      { text: "  ● ", color: C.green },
      { text: "OFFICE PIXEL WORLD", color: C.white },
      { text: " ".repeat(midSpaces) },
      { text: "ONLINE", color: C.green },
      { text: " · ", color: C.muted },
      { text: `PORT ${port}  `, color: C.cyan }
    ])
  );

  lines.push(thinDivider());

  // Endpoints Section
  const endpoints = [
    { label: "ONBOARDING", url: `${baseUrl}/` },
    { label: "CLIENT", url: joinUrl },
    { label: "TV DISPLAY", url: `${baseUrl}/tv` },
    { label: "LOCALHOST", url: `http://localhost:${port}` }
  ];

  for (const ep of endpoints) {
    const lbl = padRight(ep.label, 13);
    const urlText = fitEnd(ep.url, INNER_W - 18);
    lines.push(
      frameRow([
        { text: "   ▸ ", color: C.cyan },
        { text: lbl, color: C.label },
        { text: urlText, color: C.url }
      ])
    );
  }

  lines.push(thinDivider());

  // SQLite Storage Section
  let dbGlyph = "◇";
  let dbGlyphColor = C.amber;
  let dbStatusText = "Awaiting setup -> open Onboarding at /";
  let dbStatusColor = C.amber;

  if (dbInfo.status === "loaded") {
    dbGlyph = "◆";
    dbGlyphColor = C.green;
    dbStatusColor = C.white;
    const acct = dbInfo.accountCount === 1 ? "1 account" : `${dbInfo.accountCount} accounts`;
    dbStatusText = `${dbInfo.officeName} (${acct} · ${dbInfo.inOfficeCount} in office)`;
  } else if (dbInfo.status === "migrated") {
    dbGlyph = "◆";
    dbGlyphColor = C.pink;
    dbStatusColor = C.pink;
    dbStatusText = `Migrated legacy JSON -> SQLite (${dbInfo.accountCount} accounts)`;
  } else if (dbInfo.status === "error") {
    dbGlyph = "✕";
    dbGlyphColor = C.red;
    dbStatusColor = C.red;
    dbStatusText = dbInfo.error || "Failed to load SQLite database";
  }

  lines.push(
    frameRow([
      { text: `   ${dbGlyph} `, color: dbGlyphColor },
      { text: padRight("SQLITE DB", 13), color: C.label },
      { text: fitEnd(dbStatusText, INNER_W - 18), color: dbStatusColor }
    ])
  );

  lines.push(
    frameRow([
      { text: "                  " },
      { text: fitPath(dbPath, INNER_W - 18), color: C.muted }
    ])
  );

  lines.push(bottomBorder());
  return lines;
}

async function runAnimatedHeader(joinBottom) {
  // 阶段 1：逐行扫描出场（每行 45ms）
  for (let i = 1; i <= LOGO.length; i++) {
    if (i > 1) process.stdout.write(`\x1b[${i - 1}A`);
    process.stdout.write(renderFrame(-1, i, joinBottom));
    await sleep(45);
  }

  // 阶段 2：横向霓虹扫光一次（每步 28ms）
  const width = LOGO[0].length;
  for (let scan = 0; scan < width + 5; scan += 3) {
    process.stdout.write(`\x1b[${LOGO.length}A`);
    process.stdout.write(renderFrame(scan, LOGO.length, joinBottom));
    await sleep(28);
  }

  // 定格在干净渐变画面
  process.stdout.write(`\x1b[${LOGO.length}A`);
  process.stdout.write(renderFrame(-1, LOGO.length, joinBottom));
}

async function showStartupDashboard(info = null) {
  const withDashboard = Boolean(info);
  const dashLines = withDashboard ? buildDashboardLines(info) : [];

  // 非 TTY 环境（Docker logs / CI / 管道）直接输出完整静态面板
  if (!process.stdout.isTTY) {
    process.stdout.write("\n" + renderFrame(-1, LOGO.length, withDashboard));
    if (withDashboard) {
      process.stdout.write(dashLines.join("\n") + "\n\n");
    } else {
      process.stdout.write("\n");
    }
    return;
  }

  const restoreCursor = () => process.stdout.write("\x1b[?25h");
  const onSignal = () => {
    restoreCursor();
    process.exit(130);
  };
  process.once("SIGINT", onSignal);
  process.once("SIGTERM", onSignal);

  process.stdout.write("\n\x1b[?25l");

  try {
    await runAnimatedHeader(withDashboard);

    // 阶段 3：下方控制台卡片逐行丝滑展开
    if (withDashboard) {
      for (const line of dashLines) {
        process.stdout.write(line + "\n");
        await sleep(28);
      }
    }
    process.stdout.write("\n");
  } finally {
    process.removeListener("SIGINT", onSignal);
    process.removeListener("SIGTERM", onSignal);
    restoreCursor();
  }
}

if (require.main === module) {
  showStartupDashboard(null);
}

module.exports = { LOGO, renderFrame, buildDashboardLines, showStartupDashboard };
