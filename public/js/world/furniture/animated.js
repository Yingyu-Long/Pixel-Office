import { drawStyledParticle } from "../particles.js";

// 18 animated high-tier showpiece furniture & interactive decor renderers.
export function drawAnimatedFurniture(ctx, v, x, y, w, h, cx, cy, time, floorWalkers, r, shadowRect, shadowEllipse) {
  if (v === "lava_lamp") {
  shadowEllipse(cx, y + h - 2, 12, 5);
  // Brushed chrome pedestal base
  r(cx - 10, y + h - 8, 20, 7, "#64748b");
  r(cx - 8, y + h - 12, 16, 5, "#94a3b8");
  r(cx - 5, y + h - 11, 4, 9, "#e2e8f0");
  // Glowing violet glass body
  r(cx - 7, y + 6, 14, h - 18, "#581c87");
  r(cx - 6, y + 7, 12, h - 20, "#7e22ce");
  // 3 smoothly rising/sinking neon-orange & pink wax blobs
  const blobCols = ["#fb923c", "#f472b6", "#facc15"];
  const midY = y + 18;
  for (let i = 0; i < 3; i++) {
    const by = midY + Math.sin(time * 0.0018 + i * 2.1) * 10;
    const bx = cx - 4 + Math.cos(time * 0.0014 + i * 2.3) * 2.5;
    r(bx, by - 3, 7, 7, blobCols[i]);
    r(bx + 1, by - 2, 3, 3, "#fef9c3");
  }
  // Glass reflection highlight + chrome cap
  r(cx - 5, y + 8, 2, h - 22, "rgba(255,255,255,0.34)");
  r(cx - 6, y + 1, 12, 6, "#94a3b8");
  r(cx - 4, y - 1, 8, 3, "#e2e8f0");
} else if (v === "neon_flamingo") {
  shadowEllipse(cx, y + h - 3, 12, 5);
  // Matte-black cylindrical stand
  r(cx - 10, y + h - 10, 20, 8, "#0f172a");
  r(cx - 8, y + h - 12, 16, 4, "#334155");
  // Realistic neon breathing glow + 70ms flicker every 4.5s
  const isFlicker = time % 4500 < 70;
  const neonAlpha = isFlicker ? 0.35 : 0.75 + 0.25 * Math.sin(time * 0.006);
  ctx.save();
  ctx.globalAlpha = neonAlpha;
  // Outer soft hot-pink neon halo
  r(cx - 3, y + 22, 6, 16, "rgba(244, 114, 182, 0.45)");
  r(cx - 10, y + 14, 19, 12, "rgba(244, 114, 182, 0.45)");
  r(cx + 2, y + 2, 10, 14, "rgba(244, 114, 182, 0.45)");
  // Main hot-pink glass tube flamingo
  r(cx - 1, y + 23, 3, 15, "#f472b6"); // Standing leg
  r(cx + 2, y + 26, 5, 2, "#f472b6"); // Bent knee
  r(cx - 8, y + 16, 15, 8, "#ec4899"); // Flamingo body
  r(cx - 10, y + 18, 4, 4, "#f472b6"); // Tail plume
  r(cx + 4, y + 4, 4, 14, "#f472b6"); // Graceful curved neck
  r(cx + 3, y + 2, 8, 5, "#f472b6"); // Head
  r(cx + 9, y + 4, 4, 4, "#fb7185"); // Curved beak
  // Bright luminous pastel-pink core tube
  r(cx, y + 24, 1, 13, "#fbcfe8");
  r(cx - 6, y + 18, 11, 4, "#fbcfe8");
  r(cx + 5, y + 4, 2, 13, "#ffffff");
  ctx.restore();
} else if (v === "kinetic_sculpture") {
  shadowRect(x + 2, y + h - 8, w - 4, 8);
  // Sleek slate wooden base + brushed steel twin arch frame
  r(x + 2, y + h - 10, w - 4, 10, "#1e293b");
  r(x + 4, y + h - 8, w - 8, 6, "#334155");
  // Vertical steel legs & top crossbars
  r(x + 6, y + 4, 3, h - 14, "#94a3b8");
  r(x + w - 9, y + 4, 3, h - 14, "#94a3b8");
  r(x + 6, y + 3, w - 12, 3, "#cbd5e1");
  // 5 silver spheres — exact Newton's Cradle outer-ball impulse physics!
  const s = Math.sin(time * 0.006);
  const startX = cx - 12;
  const restY = y + 20;
  for (let i = 0; i < 5; i++) {
    const anchorX = startX + i * 6;
    let bx = anchorX;
    let by = restY;
    if (i === 0 && s < 0) {
      bx += s * 9;
      by -= Math.abs(s) * 4;
    } else if (i === 4 && s > 0) {
      bx += s * 9;
      by -= Math.abs(s) * 4;
    }
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(anchorX, y + 6);
    ctx.lineTo(bx, by);
    ctx.stroke();
    // Silver sphere + specular glint
    r(bx - 3, by - 3, 6, 6, "#94a3b8");
    r(bx - 2, by - 2, 4, 4, "#e2e8f0");
    r(bx - 2, by - 2, 2, 2, "#ffffff");
  }
} else if (v === "grandfather_clock") {
  shadowRect(x + 2, y + 4, w - 4, h - 2);
  // Ornate tall walnut grandfather clock case
  r(x + 2, y + 2, w - 4, h - 2, "#3b1708");
  r(x + 4, y + 4, w - 8, h - 6, "#78350f");
  r(x, y, w, 6, "#5c2d1c"); // Top pediment crown
  r(x + 6, y - 4, w - 12, 5, "#92400e"); // Arch finial
  r(cx - 2, y - 7, 4, 4, "#facc15"); // Brass spire
  r(x, y + h - 8, w, 8, "#5c2d1c"); // Plinth base
  // Cream dial clock face displaying REAL current system hour & minute hands!
  r(cx - 11, y + 9, 22, 20, "#f5b942");
  r(cx - 9, y + 11, 18, 16, "#fefce8");
  const nowDate = new Date();
  const hr = (nowDate.getHours() % 12) + nowDate.getMinutes() / 60;
  const mn = nowDate.getMinutes();
  const hrAng = (hr / 12) * Math.PI * 2 - Math.PI / 2;
  const mnAng = (mn / 60) * Math.PI * 2 - Math.PI / 2;
  const dialY = y + 19;
  ctx.strokeStyle = "#1e293b";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx, dialY);
  ctx.lineTo(cx + Math.cos(hrAng) * 5, dialY + Math.sin(hrAng) * 5);
  ctx.stroke();
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(cx, dialY);
  ctx.lineTo(cx + Math.cos(mnAng) * 7, dialY + Math.sin(mnAng) * 7);
  ctx.stroke();
  r(cx - 1, dialY - 1, 2, 2, "#b91c1c");
  // Lower glass pendulum cabinet
  r(cx - 9, y + 32, 18, 22, "#1c1917");
  r(cx - 8, y + 33, 16, 20, "#292524");
  // Smoothly swinging 1Hz golden pendulum
  const pendX = cx + Math.round(Math.sin(time * 0.00314) * 5);
  ctx.strokeStyle = "#f5b942";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(cx, y + 33);
  ctx.lineTo(pendX, y + 48);
  ctx.stroke();
  r(pendX - 3, y + 45, 6, 6, "#facc15");
  r(pendX - 2, y + 46, 2, 2, "#fef9c3");
  // Glass pane glint
  r(cx - 7, y + 34, 3, 18, "rgba(255,255,255,0.14)");
} else if (v === "vinyl_jukebox") {
  shadowRect(x, y + 4, w, h - 2);
  // Retro arch-top mahogany & chrome jukebox
  r(x + 2, y + 6, w - 4, h - 6, "#5c240c");
  r(x + 6, y, w - 12, 8, "#7c2d12");
  // Cycling rainbow neon arch border tubes!
  const hue = Math.floor((time * 0.08) % 360);
  const neonCol = `hsl(${hue}, 85%, 62%)`;
  const neonCol2 = `hsl(${(hue + 140) % 360}, 85%, 62%)`;
  r(x + 2, y + 8, 4, h - 16, neonCol);
  r(x + w - 6, y + 8, 4, h - 16, neonCol2);
  r(x + 6, y + 2, w - 12, 4, neonCol);
  // Illuminated vinyl playback window
  r(x + 9, y + 10, w - 18, 22, "#0f172a");
  r(x + 11, y + 12, w - 22, 18, "#1e293b");
  // Spinning vinyl record inside window
  const recX = cx;
  const recY = y + 21;
  ctx.fillStyle = "#090b10";
  ctx.beginPath();
  ctx.arc(recX, recY, 8, 0, Math.PI * 2);
  ctx.fill();
  r(recX - 3, recY - 3, 6, 6, "#ef4444");
  r(recX - 1, recY - 1, 2, 2, "#f8fafc");
  const spinAng = time * 0.008;
  r(recX + Math.cos(spinAng) * 5 - 1, recY + Math.sin(spinAng) * 5 - 1, 2, 2, "#e2e8f0");
  // Chrome button strip & speaker grille
  r(x + 8, y + 34, w - 16, 4, "#cbd5e1");
  r(x + 9, y + 40, w - 18, 18, "#92400e");
  for (let gx = x + 12; gx < x + w - 12; gx += 5) {
    r(gx, y + 42, 2, 14, "#f5b942");
  }
  // Floating pixel musical note rising above jukebox every 700ms!
  const notePhase = (time % 700) / 700;
  const ny = y - 2 - notePhase * 18;
  const nx = cx + Math.sin(time * 0.008) * 6;
  ctx.save();
  ctx.globalAlpha = Math.max(0, 1 - notePhase);
  drawStyledParticle(ctx, "note", nx, ny, 5, neonCol, notePhase);
  ctx.restore();
} else if (v === "pixel_fireplace") {
  shadowRect(x, y + 4, w, h - 2);
  // Red-brick masonry hearth & warm oak mantle
  r(x, y + 4, w, h - 4, "#7f1d1d");
  r(x + 2, y + 6, w - 4, h - 8, "#b91c1c");
  // Crisp pixel brickwork mortar pattern
  for (let by = y + 10; by < y + h - 4; by += 8) {
    r(x + 2, by, w - 4, 1, "#94a3b8");
    const off = ((by - y) / 8) % 2 === 0 ? 0 : 7;
    for (let bx = x + 6 + off; bx < x + w - 6; bx += 14) {
      r(bx, by, 1, 8, "#94a3b8");
    }
  }
  // Heavy oak mantlepiece on top
  r(x - 3, y, w + 6, 8, "#5c3c24");
  r(x - 2, y + 1, w + 4, 4, "#8b5a2b");
  // Dark arched firebox & crossed logs
  r(x + 16, y + 14, w - 32, h - 18, "#181010");
  r(x + 22, y + h - 12, w - 44, 6, "#451a03");
  r(x + 26, y + h - 14, w - 52, 4, "#78350f");
  // 3-tier dancing flames across 7 columns!
  for (let col = 0; col < 7; col++) {
    const wave = Math.sin(time * 0.018 + col * 1.9);
    const fx = x + 21 + col * 6;
    const fhRed = Math.round(13 + wave * 4);
    const fhOrg = Math.round(9 + wave * 3);
    const fhYel = Math.round(5 + wave * 2);
    r(fx, y + h - 12 - fhRed, 6, fhRed, "#dc2626");
    r(fx + 1, y + h - 11 - fhOrg, 4, fhOrg, "#f97316");
    r(fx + 2, y + h - 10 - fhYel, 2, fhYel, "#fde047");
  }
  // Rising 2x2 glowing orange embers inside hearth
  for (let sp = 0; sp < 3; sp++) {
    const spPhase = ((time * 0.0014 + sp * 0.37) % 1);
    const sx = x + 28 + sp * 13 + Math.sin(time * 0.01 + sp) * 3;
    const sy = y + h - 18 - spPhase * 16;
    ctx.save();
    ctx.globalAlpha = 1 - spPhase;
    r(sx, sy, 2, 2, "#fb923c");
    ctx.restore();
  }
} else if (v === "server_rack") {
  shadowRect(x, y + 4, w, h - 2);
  // Matte-black enterprise AI server rack cabinet
  r(x, y, w, h, "#090d16");
  r(x + 2, y + 2, w - 4, h - 4, "#1e293b");
  // 6 horizontal server blades with 6x4 async blinking LEDs
  const ledCols = ["#4ade80", "#38bdf8", "#fbbf24", "#4ade80"];
  const tick = Math.floor(time / 140);
  for (let row = 0; row < 6; row++) {
    const by = y + 5 + row * 9;
    r(x + 5, by, w - 15, 7, "#0f172a");
    r(x + 7, by + 2, 10, 3, "#334155"); // Vent grille
    for (let col = 0; col < 4; col++) {
      const isOn = (tick * 17 + row * 7 + col * 13) % 5 !== 0;
      r(x + 20 + col * 4, by + 2, 2, 2, isOn ? ledCols[(row + col) % 4] : "#1e293b");
    }
  }
  // Pulsing cyan liquid-cooling vertical bar along right rail
  const coolAlpha = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(time * 0.005));
  r(x + w - 8, y + 5, 4, h - 10, "#0c4a6e");
  ctx.save();
  ctx.globalAlpha = coolAlpha;
  r(x + w - 7, y + 6, 2, h - 12, "#38bdf8");
  ctx.restore();
} else if (v === "arcane_rug") {
  // Walkable glowing arcane portal sigil rug
  ctx.save();
  ctx.translate(cx, cy);
  const rad = Math.min(w, h) / 2 - 4;
  // Deep obsidian indigo portal circle
  ctx.fillStyle = "rgba(15, 12, 34, 0.86)";
  ctx.beginPath();
  ctx.arc(0, 0, rad, 0, Math.PI * 2);
  ctx.fill();
  const pulse = 0.5 + 0.5 * Math.sin(time * 0.004);
  const sigilCol = pulse > 0.5 ? "#a855f7" : "#38bdf8";
  const altCol = pulse > 0.5 ? "#38bdf8" : "#c084fc";
  // Outer rotating rune ring (+time * 0.0008)
  ctx.save();
  ctx.rotate(time * 0.0008);
  ctx.strokeStyle = sigilCol;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, rad - 4, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, rad - 14, 0, Math.PI * 2);
  ctx.stroke();
  // 12 crisp pixel rune glyphs around outer ring
  ctx.fillStyle = altCol;
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI * 2) / 12;
    const rx = Math.round(Math.cos(a) * (rad - 9));
    const ry = Math.round(Math.sin(a) * (rad - 9));
    ctx.fillRect(rx - 2, ry - 2, 4, 4);
  }
  ctx.restore();
  // Counter-rotating inner 6-point hexagram star (-time * 0.0012)
  ctx.save();
  ctx.rotate(-time * 0.0012);
  ctx.strokeStyle = altCol;
  ctx.lineWidth = 2;
  for (let tri = 0; tri < 2; tri++) {
    ctx.beginPath();
    for (let k = 0; k < 3; k++) {
      const a = (k * Math.PI * 2) / 3 + (tri * Math.PI) / 3;
      const px = Math.cos(a) * (rad - 20);
      const py = Math.sin(a) * (rad - 20);
      if (k === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
  }
  ctx.fillStyle = "#e0f2fe";
  ctx.fillRect(-3, -3, 6, 6);
  ctx.restore();
  // Rising glowing 2x2 mana motes
  for (let m = 0; m < 5; m++) {
    const mp = (time * 0.0009 + m * 0.21) % 1;
    const mx = Math.cos(m * 1.9 + time * 0.001) * (rad * 0.55);
    const my = Math.sin(m * 2.3) * (rad * 0.35) - mp * 20;
    ctx.globalAlpha = 1 - mp;
    ctx.fillStyle = m % 2 === 0 ? "#c084fc" : "#7dd3fc";
    ctx.fillRect(Math.round(mx), Math.round(my), 3, 3);
  }
  ctx.restore();
} else if (v === "indoor_firepit") {
  shadowEllipse(cx, cy + 4, 38, 34);
  // Circular matte-black stone pit rim
  ctx.fillStyle = "#1e293b";
  ctx.beginPath();
  ctx.arc(cx, cy, 36, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#334155";
  ctx.beginPath();
  ctx.arc(cx, cy, 30, 0, Math.PI * 2);
  ctx.fill();
  // Glowing lava-stone ember bed
  ctx.fillStyle = "#450a0a";
  ctx.beginPath();
  ctx.arc(cx, cy, 22, 0, Math.PI * 2);
  ctx.fill();
  for (let e = 0; e < 8; e++) {
    const ea = (e * Math.PI * 2) / 8;
    r(cx + Math.cos(ea) * 12 - 2, cy + Math.sin(ea) * 10 - 2, 5, 4, e % 2 === 0 ? "#ea580c" : "#dc2626");
  }
  // 5 staggered flickering flame tongues (~10Hz)
  const ftick = Math.floor(time / 100);
  const offsets = [-10, -5, 0, 5, 10];
  for (let i = 0; i < 5; i++) {
    const fh = 12 + ((ftick + i * 3) % 4) * 3;
    const fx = cx + offsets[i] - 2;
    r(fx, cy + 4 - fh, 5, fh, "#dc2626");
    r(fx + 1, cy + 4 - Math.round(fh * 0.72), 3, Math.round(fh * 0.72), "#f97316");
    r(fx + 1, cy + 4 - Math.round(fh * 0.38), 2, Math.round(fh * 0.38), "#fef08a");
  }
  // Translucent glass wind-guard octagon rim
  ctx.strokeStyle = "rgba(186, 230, 253, 0.55)";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy - 2, 24, 0, Math.PI * 2);
  ctx.stroke();
} else if (v === "dance_floor") {
  // Walkable 7x5 interactive LED Disco Dance Floor!
  r(x - 2, y - 2, w + 4, h + 4, "#0f172a");
  const tile = 20;
  const cols = Math.max(1, Math.floor(w / tile));
  const rows = Math.max(1, Math.floor(h / tile));
  const beat = Math.floor(time / 320);
  const palette = ["#f43f5e", "#a855f7", "#38bdf8", "#2dd4bf", "#facc15", "#fb923c"];
  for (let rr = 0; rr < rows; rr++) {
    for (let cc = 0; cc < cols; cc++) {
      const tx = x + cc * tile;
      const ty = y + rr * tile;
      let stepped = false;
      if (Array.isArray(floorWalkers)) {
        for (let wi = 0; wi < floorWalkers.length; wi++) {
          const wk = floorWalkers[wi];
          if (wk && wk.x >= tx && wk.x < tx + tile && wk.y >= ty && wk.y < ty + tile) {
            stepped = true;
            break;
          }
        }
      }
      const baseCol = stepped
        ? "#ffffff"
        : palette[(cc + rr + beat) % palette.length];
      r(tx + 1, ty + 1, tile - 2, tile - 2, baseCol);
      r(tx + 3, ty + 3, tile - 6, tile - 6, stepped ? "#e0f2fe" : "rgba(255,255,255,0.22)");
    }
  }
} else if (v === "coral_aquarium") {
  shadowRect(x, y + 4, w, h - 2);
  // Teak cabinet stand & upper trim
  r(x, y + h - 12, w, 12, "#5c3c24");
  r(x + 3, y + h - 10, w - 6, 8, "#78350f");
  // Panoramic glass tank frame
  r(x, y - 10, w, h - 2, "#1e293b");
  const tx = x + 3;
  const ty = y - 7;
  const tw = w - 6;
  const th = h - 8;
  // Azure gradient water
  const wGrad = ctx.createLinearGradient(0, ty, 0, ty + th);
  wGrad.addColorStop(0, "#38bdf8");
  wGrad.addColorStop(1, "#0369a1");
  ctx.fillStyle = wGrad;
  ctx.fillRect(tx, ty, tw, th);
  // Warm sandy seabed + pink/purple reef coral
  r(tx, ty + th - 6, tw, 6, "#fde68a");
  r(tx + 10, ty + th - 14, 10, 9, "#f472b6");
  r(tx + 14, ty + th - 18, 4, 6, "#fbcfe8");
  r(tx + tw - 22, ty + th - 13, 12, 8, "#c084fc");
  // Swaying green kelp blades
  for (let k = 0; k < 4; k++) {
    const kx = tx + 26 + k * 14;
    const sway = Math.round(Math.sin(time * 0.003 + k) * 2);
    r(kx, ty + th - 14, 3, 9, "#16a34a");
    r(kx + sway, ty + th - 22, 3, 9, "#22c55e");
  }
  // 3 distinct swimming tropical fish flipping smoothly at glass walls!
  const fishDefs = [
    { speed: 0.022, yOff: 10, col: "#f97316", stripe: "#ffffff", phase: 0.1 }, // Clownfish
    { speed: 0.031, yOff: 19, col: "#38bdf8", stripe: "#ef4444", phase: 0.55 }, // Neon tetra
    { speed: 0.018, yOff: 26, col: "#facc15", stripe: "#eab308", phase: 0.8 }, // Yellow tang
  ];
  for (const f of fishDefs) {
    const span = tw - 16;
    const cycle = ((time * f.speed * 0.02 + f.phase) % 2);
    const goingRight = cycle < 1;
    const prog = goingRight ? cycle : 2 - cycle;
    const fx = tx + 6 + prog * span;
    const fy = ty + f.yOff + Math.sin(time * 0.005 + f.phase * 9) * 2;
    r(fx, fy, 7, 4, f.col);
    r(fx + 3, fy, 2, 4, f.stripe);
    r(goingRight ? fx - 3 : fx + 7, fy + 1, 3, 2, f.col); // Tail fin
  }
  // Rising 2x2 white bubbles
  for (let b = 0; b < 4; b++) {
    const bp = (time * 0.0007 + b * 0.27) % 1;
    r(tx + 14 + b * 22, ty + th - 8 - bp * (th - 10), 2, 2, "rgba(255,255,255,0.8)");
  }
  // Top tank lid & glass glint
  r(x, y - 11, w, 4, "#334155");
  r(tx + 4, ty + 2, 14, 2, "rgba(255,255,255,0.38)");
} else if (v === "marble_fountain") {
  shadowEllipse(cx, cy + 4, 42, 38);
  // Circular sculpted white marble outer basin
  ctx.fillStyle = "#cbd5e1";
  ctx.beginPath();
  ctx.arc(cx, cy, 40, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#f8fafc";
  ctx.beginPath();
  ctx.arc(cx, cy - 2, 37, 0, Math.PI * 2);
  ctx.fill();
  // Shimmering turquoise basin water
  ctx.fillStyle = "#0284c7";
  ctx.beginPath();
  ctx.arc(cx, cy - 1, 31, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#38bdf8";
  ctx.beginPath();
  ctx.arc(cx, cy - 2, 27, 0, Math.PI * 2);
  ctx.fill();
  // Expanding concentric pixel water ripples
  for (let rp = 0; rp < 2; rp++) {
    const prog = (time * 0.00075 + rp * 0.5) % 1;
    ctx.save();
    ctx.strokeStyle = `rgba(224, 242, 254, ${(1 - prog).toFixed(2)})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(cx, cy - 1, 10 + prog * 18, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  // Sculpted center marble pedestal & upper bowl
  r(cx - 8, cy - 14, 16, 18, "#e2e8f0");
  r(cx - 12, cy - 18, 24, 6, "#f8fafc");
  r(cx - 4, cy - 28, 8, 12, "#cbd5e1");
  // Animated cascading pixel water arcs (4-frame cycle every 90ms)
  const frame = Math.floor(time / 90) % 4;
  const jetCol = frame % 2 === 0 ? "#ffffff" : "#bae6fd";
  r(cx - 2, cy - 33 - (frame % 2), 4, 6, jetCol);
  for (const dir of [-1, 1]) {
    r(cx + dir * 4, cy - 30 + frame, 3, 4, jetCol);
    r(cx + dir * 9, cy - 25 + frame * 2, 3, 5, "#bae6fd");
    r(cx + dir * 13, cy - 14 + frame * 2, 3, 6, "#e0f2fe");
  }
} else if (v === "indoor_koi_pond") {
  shadowEllipse(cx, cy + 4, 58, 42);
  // Emerald pond water basin
  ctx.fillStyle = "#115e59";
  ctx.beginPath();
  ctx.ellipse(cx, cy, 56, 40, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#0f766e";
  ctx.beginPath();
  ctx.ellipse(cx, cy, 48, 33, 0, 0, Math.PI * 2);
  ctx.fill();
  // Mossy river-stone cobbled border rim
  for (let i = 0; i < 18; i++) {
    const a = (i * Math.PI * 2) / 18;
    const sx = cx + Math.cos(a) * 52;
    const sy = cy + Math.sin(a) * 36;
    r(sx - 6, sy - 5, 12, 10, i % 3 === 0 ? "#64748b" : "#94a3b8");
    if (i % 4 === 0) r(sx - 3, sy - 4, 5, 3, "#4ade80");
  }
  // Expanding white ripple ring every 1600ms
  const ripProg = (time % 1600) / 1600;
  ctx.save();
  ctx.strokeStyle = `rgba(255, 255, 255, ${(0.75 * (1 - ripProg)).toFixed(2)})`;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(cx - 12, cy + 4, 5 + ripProg * 22, 4 + ripProg * 14, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  // 2 articulated koi swimming smooth Lissajous figure-8 curves!
  const koiDefs = [
    { phase: 0, speed: 0.00095, body: "#f97316", spot: "#ffffff" },
    { phase: Math.PI, speed: 0.0008, body: "#ffffff", spot: "#ef4444" },
  ];
  for (const k of koiDefs) {
    const t = time * k.speed + k.phase;
    const kx = cx + Math.sin(t) * 34;
    const ky = cy + Math.sin(t * 2) * 20;
    const vx = Math.cos(t) * 34;
    const vy = Math.cos(t * 2) * 40;
    const ang = Math.atan2(vy, vx);
    const wag = Math.sin(time * 0.014 + k.phase) * 2;
    ctx.save();
    ctx.translate(Math.round(kx), Math.round(ky));
    ctx.rotate(ang);
    ctx.fillStyle = k.body;
    ctx.fillRect(-5, -3, 11, 6);
    ctx.fillStyle = k.spot;
    ctx.fillRect(-1, -2, 4, 4);
    ctx.fillStyle = k.body;
    ctx.fillRect(-10, -2 + wag * 0.5, 5, 4);
    ctx.restore();
  }
  // Floating emerald lily pads & blooming pink lotus
  const pads = [
    [cx - 28, cy - 16],
    [cx + 26, cy + 12],
    [cx + 18, cy - 18],
  ];
  for (let p = 0; p < pads.length; p++) {
    const [px, py] = pads[p];
    r(px - 6, py - 5, 12, 10, "#15803d");
    r(px - 4, py - 3, 8, 6, "#22c55e");
    r(px + 2, py - 1, 4, 2, "#0f766e"); // Notch
    if (p === 0) {
      r(px - 3, py - 4, 6, 6, "#f472b6");
      r(px - 1, py - 2, 2, 2, "#fef08a");
    }
  }
} else if (v === "desk_train_set") {
  shadowRect(x, y + 4, w, h - 2);
  // Walnut diorama table & lush alpine grass meadow
  r(x, y, w, h, "#5c3c24");
  r(x + 4, y + 4, w - 8, h - 8, "#15803d");
  r(x + 6, y + 6, w - 12, h - 12, "#22c55e");
  // Oval railway loop (radius rx=34, ry=20)
  const rx = 34;
  const ry = 20;
  ctx.strokeStyle = "#475569";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.stroke();
  // Tiny alpine village cabin & miniature pine trees in center
  r(cx - 10, cy - 4, 12, 9, "#fef3c7");
  r(cx - 12, cy - 8, 16, 5, "#dc2626");
  const pines = [[cx + 10, cy - 6], [cx + 18, cy + 2], [cx - 20, cy + 4]];
  for (const [px, py] of pines) {
    r(px, py + 4, 2, 4, "#78350f");
    r(px - 3, py - 2, 8, 6, "#14532d");
    r(px - 2, py - 5, 6, 4, "#166534");
  }
  // 3-car pixel train orbiting oval track smoothly!
  const baseProg = (time * 0.00025) % 1;
  const carCols = ["#dc2626", "#2563eb", "#eab308"];
  for (let car = 2; car >= 0; car--) {
    const p = (baseProg - car * 0.065 + 1) % 1;
    const a = p * Math.PI * 2;
    const tx = cx + Math.cos(a) * rx;
    const ty = cy + Math.sin(a) * ry;
    const ang = Math.atan2(Math.cos(a) * ry, -Math.sin(a) * rx);
    ctx.save();
    ctx.translate(Math.round(tx), Math.round(ty));
    ctx.rotate(ang);
    ctx.fillStyle = carCols[car];
    ctx.fillRect(-5, -3, 10, 6);
    ctx.fillStyle = car === 0 ? "#1e293b" : "#fef3c7";
    ctx.fillRect(car === 0 ? 1 : -3, -2, 3, 4);
    ctx.restore();
    // Rising white steam puffs from locomotive smokestack!
    if (car === 0) {
      const stPhase = (time * 0.003) % 1;
      ctx.save();
      ctx.globalAlpha = 1 - stPhase;
      r(tx - 1, ty - 5 - stPhase * 12, 3, 3, "#ffffff");
      ctx.restore();
    }
  }
  // Snow-capped rock mountain tunnel over north edge of track!
  r(cx - 16, y + 3, 32, 16, "#64748b");
  r(cx - 12, y + 1, 24, 9, "#94a3b8");
  r(cx - 8, y + 1, 16, 4, "#f8fafc");
} else if (v === "tesla_coil") {
  shadowEllipse(cx, y + h - 3, 18, 7);
  // Heavy insulated slate base
  r(x + 4, y + h - 14, w - 8, 12, "#1e293b");
  r(x + 6, y + h - 16, w - 12, 4, "#334155");
  r(cx - 4, y + h - 10, 8, 3, "#38bdf8");
  // Wound copper secondary cylinder
  r(cx - 7, y + 18, 14, h - 34, "#92400e");
  for (let cyy = y + 20; cyy < y + h - 16; cyy += 4) {
    r(cx - 7, cyy, 14, 2, "#d97706");
    r(cx - 4, cyy, 4, 2, "#fbbf24");
  }
  // Chrome top toroid capacitor ring
  r(cx - 15, y + 8, 30, 10, "#94a3b8");
  r(cx - 13, y + 9, 26, 6, "#cbd5e1");
  r(cx - 10, y + 10, 14, 3, "#f8fafc");
  // Every 85ms: 3 procedural jagged 4-segment pixel lightning bolts!
  const step = Math.floor(time / 85);
  for (let b = 0; b < 3; b++) {
    const hash = (n) => Math.sin(step * 12.9898 + b * 78.233 + n * 43.123) * 43758.5453;
    const rand = (n) => hash(n) - Math.floor(hash(n));
    const ang = (b * Math.PI * 2) / 3 + rand(1) * 1.4;
    const pts = [[cx + Math.cos(ang) * 12, y + 13]];
    for (let seg = 1; seg <= 4; seg++) {
      const dist = 12 + seg * 7;
      const jitterX = (rand(seg * 2) - 0.5) * 9;
      const jitterY = (rand(seg * 2 + 1) - 0.5) * 9;
      pts.push([cx + Math.cos(ang) * dist + jitterX, y + 13 + Math.sin(ang) * (dist * 0.55) + jitterY]);
    }
    // Indigo outer arc halo
    ctx.strokeStyle = "#818cf8";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let s = 1; s < pts.length; s++) ctx.lineTo(pts[s][0], pts[s][1]);
    ctx.stroke();
    // Crisp ice-white inner arc core
    ctx.strokeStyle = "#e0f2fe";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let s = 1; s < pts.length; s++) ctx.lineTo(pts[s][0], pts[s][1]);
    ctx.stroke();
  }
} else if (v === "hologram_table") {
  shadowEllipse(cx, cy + 8, 44, 28);
  // Dark hexagonal sci-fi war table chassis
  ctx.fillStyle = "#0f172a";
  ctx.beginPath();
  ctx.moveTo(x + 16, y + 6);
  ctx.lineTo(x + w - 16, y + 6);
  ctx.lineTo(x + w, cy);
  ctx.lineTo(x + w - 16, y + h - 6);
  ctx.lineTo(x + 16, y + h - 6);
  ctx.lineTo(x, cy);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#38bdf8";
  ctx.lineWidth = 2;
  ctx.stroke();
  // Inner projector emitter ring
  ctx.fillStyle = "#1e293b";
  ctx.beginPath();
  ctx.ellipse(cx, cy, 24, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#22d3ee";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Translucent cyan holographic light cone
  ctx.fillStyle = "rgba(56, 189, 248, 0.16)";
  ctx.beginPath();
  ctx.moveTo(cx - 18, cy);
  ctx.lineTo(cx + 18, cy);
  ctx.lineTo(cx + 28, cy - 34);
  ctx.lineTo(cx - 28, cy - 34);
  ctx.closePath();
  ctx.fill();
  // Floating rotating pixel Earth globe with scrolling continents inside clipped circle!
  const gy = cy - 22 + Math.sin(time * 0.004) * 2.5;
  const gr = 15;
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, gy, gr, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = "rgba(14, 165, 233, 0.72)";
  ctx.fillRect(cx - gr, gy - gr, gr * 2, gr * 2);
  // Horizontally scrolling pixel landmass blocks
  const scroll = ((time * 0.014) % 44) - 22;
  ctx.fillStyle = "#4ade80";
  const landmasses = [
    [-22, -8, 12, 8],
    [-4, -10, 14, 10],
    [14, -4, 10, 9],
    [-14, 4, 12, 7],
    [8, 6, 11, 6],
  ];
  for (const [lx, ly, lw, lh] of landmasses) {
    for (const wrap of [-44, 0, 44]) {
      ctx.fillRect(Math.round(cx + lx + scroll + wrap), Math.round(gy + ly), lw, lh);
    }
  }
  // Sweeping holographic scanline across globe
  const scanY = gy - gr + ((time * 0.025) % (gr * 2));
  ctx.fillStyle = "rgba(224, 242, 254, 0.65)";
  ctx.fillRect(cx - gr, Math.round(scanY), gr * 2, 2);
  ctx.restore();
  ctx.strokeStyle = "#7dd3fc";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(cx, gy, gr, 0, Math.PI * 2);
  ctx.stroke();
  // Orbiting bright pixel satellite
  const satA = time * 0.0036;
  const sx = cx + Math.cos(satA) * 22;
  const sy = gy + Math.sin(satA) * 7;
  r(sx - 2, sy - 2, 4, 4, "#ffffff");
  r(sx - 5, sy - 1, 2, 2, "#38bdf8");
  r(sx + 3, sy - 1, 2, 2, "#38bdf8");
} else if (v === "indoor_sakura_tree") {
  // Grand Indoor Sakura Tree (88x84, trunk collider 36x30 at bottom center)
  shadowEllipse(cx, y + h - 8, 36, 14, 0.22);
  // Fallen decorative pink petals resting around trunk base
  r(cx - 24, y + h - 10, 4, 2, "#fbcfe8");
  r(cx + 18, y + h - 7, 4, 2, "#f9a8d4");
  r(cx - 12, y + h - 4, 3, 2, "#f472b6");
  // Sturdy gnarled dark-cherry tree trunk & flaring roots
  r(cx - 14, y + h - 14, 28, 8, "#451a03");
  r(cx - 9, y + h - 42, 18, 32, "#5c2d1c");
  r(cx - 6, y + h - 38, 5, 24, "#7c3f26");
  r(cx - 20, y + h - 48, 16, 8, "#5c2d1c");
  r(cx + 4, y + h - 50, 18, 8, "#5c2d1c");
  // Lush multi-tiered sakura blossom canopy swaying gently!
  const sway = Math.sin(time * 0.002) * 2;
  const cyTop = y + 8;
  r(x + 2 + sway, cyTop + 8, 84, 32, "#be185d");
  r(x + 8 + sway, cyTop - 6, 72, 34, "#ec4899");
  r(x + 16 + sway * 1.2, cyTop - 16, 56, 26, "#f472b6");
  r(x + 6 + sway, cyTop + 4, 32, 20, "#f472b6");
  r(x + 50 + sway, cyTop + 2, 30, 20, "#f472b6");
  // Bright sun-dappled pastel pink highlights
  r(x + 18 + sway * 1.2, cyTop - 12, 26, 12, "#fbcfe8");
  r(x + 48 + sway, cyTop - 4, 20, 12, "#fbcfe8");
  r(x + 12 + sway, cyTop + 8, 18, 8, "#fbcfe8");
  r(x + 24 + sway * 1.2, cyTop - 10, 10, 5, "#fff1f2");
  r(x + 54 + sway, cyTop - 1, 8, 4, "#fff1f2");
  // 5 continuously drifting 3x2 pink petals fluttering downward!
  for (let p = 0; p < 5; p++) {
    const prog = (time * 0.00045 + p * 0.21) % 1;
    const px = x + 12 + p * 16 + Math.sin(time * 0.003 + p * 2.4) * 8;
    const py = cyTop + 6 + prog * 68;
    ctx.save();
    ctx.globalAlpha = prog > 0.85 ? (1 - prog) / 0.15 : 0.95;
    r(px, py, 3, 2, p % 2 === 0 ? "#fbcfe8" : "#f9a8d4");
    ctx.restore();
  }
} else if (v === "golden_mochi_statue") {
  // Legendary Golden Mochi Shrine Fountain (76x76)!
  shadowEllipse(cx, cy + 5, 38, 34);
  // Carved stone shrine basin rim + jade water pool
  ctx.fillStyle = "#94a3b8";
  ctx.beginPath();
  ctx.arc(cx, cy, 36, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#e2e8f0";
  ctx.beginPath();
  ctx.arc(cx, cy - 2, 33, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#0f766e";
  ctx.beginPath();
  ctx.arc(cx, cy - 1, 28, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#14b8a6";
  ctx.beginPath();
  ctx.arc(cx, cy - 2, 24, 0, Math.PI * 2);
  ctx.fill();
  // Golden center pedestal
  r(cx - 14, cy - 4, 28, 12, "#a16207");
  r(cx - 12, cy - 6, 24, 6, "#eab308");
  // Gleaming 24k Gold Mochi Cat Statue!
  r(cx - 11, cy - 20, 22, 16, "#ca8a04"); // Seated chubby body
  r(cx - 9, cy - 19, 18, 14, "#facc15");
  r(cx - 5, cy - 14, 10, 8, "#fef08a"); // Belly shine
  // Red shrine collar with tiny bell
  r(cx - 10, cy - 21, 20, 3, "#dc2626");
  r(cx - 2, cy - 19, 4, 4, "#fef08a");
  // Golden Mochi head & pointy ears
  r(cx - 10, cy - 34, 20, 14, "#eab308");
  r(cx - 8, cy - 33, 16, 12, "#facc15");
  r(cx - 10, cy - 39, 6, 6, "#eab308"); // Left ear
  r(cx + 4, cy - 39, 6, 6, "#eab308"); // Right ear
  r(cx - 9, cy - 37, 3, 3, "#fef08a");
  r(cx + 6, cy - 37, 3, 3, "#fef08a");
  // Happy smiling golden shrine cat face
  r(cx - 6, cy - 28, 3, 2, "#78350f");
  r(cx + 3, cy - 28, 3, 2, "#78350f");
  r(cx - 1, cy - 25, 2, 2, "#b45309");
  // Beckoning raised left lucky paw oscillating smoothly!
  const pawWave = Math.round(Math.sin(time * 0.005) * 3);
  r(cx - 14, cy - 28 + pawWave, 6, 9, "#facc15");
  r(cx - 13, cy - 27 + pawWave, 3, 4, "#fef08a");
  // Cascading golden fountain water jets pouring into jade basin
  const jetStep = Math.floor(time / 100) % 3;
  for (const side of [-1, 1]) {
    r(cx + side * 12, cy - 6 + jetStep, 3, 6, "#fde047");
    r(cx + side * 16, cy + jetStep * 2, 3, 5, "#fef9c3");
  }
  // Sweeping diagonal metallic white shine every 2200ms
  const shinePhase = (time % 2200) / 2200;
  if (shinePhase < 0.25) {
    const sOff = (shinePhase / 0.25) * 24 - 12;
    ctx.save();
    ctx.globalAlpha = 0.72;
    r(cx + sOff, cy - 34, 4, 26, "#ffffff");
    ctx.restore();
  }
  // 4 twinkling golden stars around fountain base
  for (let st = 0; st < 4; st++) {
    const a = (st * Math.PI) / 2 + Math.PI / 4;
    const tw = Math.floor(time / 240 + st) % 2 === 0;
    const sx = cx + Math.cos(a) * 29;
    const sy = cy + Math.sin(a) * 26;
    if (tw) {
      r(sx - 1, sy - 3, 2, 6, "#fef08a");
      r(sx - 3, sy - 1, 6, 2, "#fef08a");
    } else {
      r(sx - 1, sy - 1, 2, 2, "#facc15");
    }
  }
  } else {
    return false;
  }
  return true;
}
