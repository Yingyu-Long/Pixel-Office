// 16 static designer furniture & floor pieces.
export function drawStaticFurniture(ctx, v, x, y, w, h, cx, cy, r, shadowRect, shadowEllipse) {
  if (v === "sakura_bonsai") {
  shadowEllipse(cx, y + h - 2, 14, 6);
  // Glazed cobalt ceramic rectangular bonsai pot
  r(x + 3, y + 14, 22, 12, "#1d4ed8");
  r(x + 2, y + 12, 24, 4, "#2563eb");
  r(x + 4, y + 13, 8, 2, "#93c5fd");
  r(x + 5, y + 14, 18, 3, "#451a03");
  r(x + 6, y + 25, 4, 2, "#1e3a8a");
  r(x + 18, y + 25, 4, 2, "#1e3a8a");
  // Twisted dark bonsai trunk & branches
  r(cx - 2, y + 4, 5, 11, "#5c3317");
  r(cx - 5, y + 1, 5, 5, "#451a03");
  r(cx + 1, y + 3, 6, 3, "#5c3317");
  // Layered sakura blossom clouds
  r(x - 1, y - 10, 18, 12, "#db2777");
  r(x + 10, y - 6, 17, 10, "#ec4899");
  r(x + 2, y - 14, 16, 10, "#f472b6");
  r(x + 12, y - 9, 12, 7, "#fbcfe8");
  r(x + 4, y - 12, 7, 5, "#fbcfe8");
  r(x + 7, y - 13, 3, 2, "#fff1f2");
  r(x + 17, y - 7, 3, 2, "#fff1f2");
} else if (v === "golden_monstera") {
  shadowEllipse(cx, y + h - 2, 13, 6);
  // Brushed gold cylinder planter
  r(x + 5, y + 11, 18, 15, "#ca8a04");
  r(x + 4, y + 9, 20, 4, "#eab308");
  r(x + 6, y + 12, 5, 13, "#facc15");
  r(x + 7, y + 10, 4, 14, "#fef08a");
  r(x + 6, y + 11, 16, 2, "#3f281a");
  // Lush variegated emerald & cream split monstera foliage
  r(x + 1, y - 10, 14, 14, "#15803d");
  r(x + 13, y - 8, 14, 12, "#166534");
  r(x + 5, y - 15, 18, 14, "#22c55e");
  // Variegated cream patches & split notches
  r(x + 7, y - 13, 6, 6, "#fef3c7");
  r(x + 16, y - 5, 5, 5, "#fef9c3");
  r(x + 3, y - 5, 3, 2, "#14532d");
  r(x + 11, y - 10, 3, 2, "#14532d");
  r(x + 20, y - 3, 3, 2, "#14532d");
} else if (v === "checkered_rug") {
  // Walkable retro 20x20 checkerboard rug (#1e293b / #a7f3d0)
  r(x + 2, y + 2, w, h, "rgba(18, 14, 12, 0.14)");
  r(x, y, w, h, "#334155");
  const tile = 20;
  const cols = Math.floor((w - 8) / tile);
  const rows = Math.floor((h - 8) / tile);
  const ox = x + Math.floor((w - cols * tile) / 2);
  const oy = y + Math.floor((h - rows * tile) / 2);
  for (let rr = 0; rr < rows; rr++) {
    for (let cc = 0; cc < cols; cc++) {
      const isMint = (rr + cc) % 2 === 0;
      r(ox + cc * tile, oy + rr * tile, tile, tile, isMint ? "#a7f3d0" : "#1e293b");
      if (isMint) {
        r(ox + cc * tile + 2, oy + rr * tile + 2, tile - 4, 2, "#d1fae5");
      }
    }
  }
  ctx.strokeStyle = "#6ee7b7";
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 2, y + 2, w - 4, h - 4);
} else if (v === "bamboo_screen") {
  shadowRect(x, y + 4, w, h - 2);
  // 3-panel Japanese shoji divider extending cleanly upward for 2.5D height
  const topY = y - 28;
  const totalH = h + 28;
  const panelW = Math.floor((w - 4) / 3);
  for (let p = 0; p < 3; p++) {
    const px = x + p * (panelW + 2);
    const tiltOff = p === 1 ? -2 : 0;
    r(px, topY + tiltOff, panelW, totalH, "#92400e");
    r(px + 2, topY + 2 + tiltOff, panelW - 4, totalH - 6, "#d9a05b");
    r(px + 4, topY + 4 + tiltOff, panelW - 8, totalH - 12, "#fef3c7");
    // Crisp shoji lattice grid
    r(px + Math.floor(panelW / 2), topY + 4 + tiltOff, 2, totalH - 12, "#b45309");
    for (let ly = topY + 12; ly < y + h - 10; ly += 10) {
      r(px + 4, ly + tiltOff, panelW - 8, 2, "#b45309");
    }
    // Subtle bamboo leaf artwork on center panel
    if (p === 1) {
      r(px + 8, topY + 18, 2, 16, "#15803d");
      r(px + 10, topY + 20, 5, 2, "#22c55e");
      r(px + 5, topY + 25, 4, 2, "#22c55e");
    }
    // Wooden foot stand
    r(px + 2, y + h - 4, panelW - 4, 4, "#78350f");
  }
} else if (v === "glass_partition") {
  shadowRect(x, y + 4, w, h - 2);
  const topY = y - 26;
  const totalH = h + 26;
  // Matte black architectural metal frame
  r(x, topY, w, totalH, "#0f172a");
  r(x + 2, topY + 2, w - 4, totalH - 5, "#1e293b");
  // Frosted translucent cyan glass panes
  const paneW = Math.floor((w - 12) / 2);
  for (let p = 0; p < 2; p++) {
    const px = x + 4 + p * (paneW + 4);
    r(px, topY + 4, paneW, totalH - 10, "rgba(125, 211, 252, 0.36)");
    // Frosted privacy center band
    r(px, topY + 14, paneW, 14, "rgba(224, 242, 254, 0.34)");
    // Diagonal glass specular reflection
    r(px + 4, topY + 6, 6, 4, "rgba(255, 255, 255, 0.45)");
    r(px + 10, topY + 10, 6, 4, "rgba(255, 255, 255, 0.35)");
    r(px + 16, topY + 14, 6, 4, "rgba(255, 255, 255, 0.28)");
  }
  // Matte steel feet
  r(x + 4, y + h - 3, 12, 4, "#334155");
  r(x + w - 16, y + h - 3, 12, 4, "#334155");
} else if (v === "persian_rug") {
  // Walkable Royal Persian Carpet with crimson, navy, gold medallion & knotted fringes
  r(x + 2, y + 2, w, h, "rgba(18, 12, 10, 0.16)");
  // Knotted cream pixel fringe along left & right edges
  for (let fy = y + 4; fy < y + h - 4; fy += 6) {
    r(x - 5, fy, 5, 2, "#f5ebd6");
    r(x + w, fy, 5, 2, "#f5ebd6");
  }
  // Outer crimson carpet field
  r(x, y, w, h, "#7f1d1d");
  r(x + 4, y + 4, w - 8, h - 8, "#991b1b");
  // Ornate gold & navy inner borders
  ctx.strokeStyle = "#f5b942";
  ctx.lineWidth = 3;
  ctx.strokeRect(x + 8, y + 8, w - 16, h - 16);
  r(x + 14, y + 14, w - 28, h - 28, "#1e3a5f");
  r(x + 20, y + 20, w - 40, h - 40, "#991b1b");
  // Corner floral gold motifs
  const corners = [
    [x + 24, y + 24],
    [x + w - 34, y + 24],
    [x + 24, y + h - 34],
    [x + w - 34, y + h - 34],
  ];
  for (const [kx, ky] of corners) {
    r(kx, ky, 10, 10, "#f5b942");
    r(kx + 3, ky + 3, 4, 4, "#1e3a5f");
  }
  // Stepped diamond center medallion
  r(cx - 28, cy - 16, 56, 32, "#1e3a5f");
  r(cx - 20, cy - 22, 40, 44, "#1e3a5f");
  r(cx - 22, cy - 12, 44, 24, "#f5b942");
  r(cx - 14, cy - 18, 28, 36, "#f5b942");
  r(cx - 14, cy - 8, 28, 16, "#fef3c7");
  r(cx - 8, cy - 12, 16, 24, "#fef3c7");
  r(cx - 6, cy - 6, 12, 12, "#0d9488");
  r(cx - 2, cy - 2, 4, 4, "#facc15");
} else if (v === "marble_table") {
  shadowRect(x, y + 4, w, h - 2);
  // Brushed gold frame & 4 corner legs
  r(x + 4, y + h - 10, 5, 10, "#ca8a04");
  r(x + w - 9, y + h - 10, 5, 10, "#ca8a04");
  r(x + 4, y + 4, 5, 8, "#eab308");
  r(x + w - 9, y + 4, 5, 8, "#eab308");
  r(x, y, w, h - 6, "#eab308");
  // White Carrara marble slab with soft cool grey veins
  r(x + 2, y + 2, w - 4, h - 10, "#f8fafc");
  r(x + 2, y + h - 10, w - 4, 2, "#e2e8f0");
  r(x + 12, y + 8, 18, 2, "#cbd5e1");
  r(x + 26, y + 10, 14, 2, "#cbd5e1");
  r(x + 38, y + 12, 16, 2, "#e2e8f0");
  r(x + 56, y + 22, 20, 2, "#cbd5e1");
  r(x + 16, y + 26, 22, 2, "#e2e8f0");
  // Designer coffee-table art book
  r(x + 14, y + 12, 22, 16, "#0f766e");
  r(x + 16, y + 14, 18, 12, "#14b8a6");
  r(x + 18, y + 16, 14, 4, "#fef3c7");
  // Tiny cobalt bud vase & white flower
  r(x + w - 26, y + 13, 10, 10, "#2563eb");
  r(x + w - 24, y + 10, 6, 4, "#60a5fa");
  r(x + w - 22, y + 6, 2, 5, "#22c55e");
  r(x + w - 24, y + 4, 6, 4, "#fda4af");
} else if (v === "velvet_sofa") {
  shadowRect(x, y + 4, w, h - 2);
  // Brass legs
  r(x + 6, y + h - 5, 5, 6, "#eab308");
  r(x + w - 11, y + h - 5, 5, 6, "#eab308");
  // Emerald velvet frame & backrest
  r(x, y, w, h - 4, "#064e3b");
  r(x + 2, y + 2, w - 4, 14, "#065f46");
  // Rolled armrests
  r(x + 2, y + 6, 12, h - 12, "#047857");
  r(x + w - 14, y + 6, 12, h - 12, "#047857");
  r(x + 4, y + 8, 4, h - 18, "#10b981");
  r(x + w - 10, y + 8, 4, h - 18, "#10b981");
  // Tufted emerald seat cushions
  const cw = Math.floor((w - 32) / 2);
  r(x + 15, y + 15, cw, h - 21, "#10b981");
  r(x + 17 + cw, y + 15, cw, h - 21, "#10b981");
  r(x + 15, y + h - 9, w - 30, 3, "#059669");
  // Tuft dimples on backrest
  for (let tx = x + 20; tx < x + w - 18; tx += 14) {
    r(tx, y + 7, 2, 2, "#022c22");
  }
  // Twin mustard velvet throw pillows
  r(x + 16, y + 12, 13, 13, "#d97706");
  r(x + 18, y + 14, 9, 9, "#f5b942");
  r(x + w - 29, y + 12, 13, 13, "#d97706");
  r(x + w - 27, y + 14, 9, 9, "#f5b942");
} else if (v === "zen_sand_garden") {
  // Walkable Zen Sand & Stone Mat
  r(x + 2, y + 2, w, h, "rgba(20, 14, 10, 0.14)");
  // Walnut timber border frame
  r(x, y, w, h, "#5c3c24");
  r(x + 4, y + 4, w - 8, h - 8, "#7c5334");
  // Cream fine gravel bed
  r(x + 8, y + 8, w - 16, h - 16, "#f5ebd6");
  // Crisp horizontal raked sand grooves
  for (let gy = y + 14; gy < y + h - 12; gy += 6) {
    r(x + 10, gy, w - 20, 2, "#e5d5b5");
  }
  // Concentric ripple rings around zen rocks
  const rocks = [
    { rx: x + 42, ry: y + 40, rw: 20, rh: 15 },
    { rx: x + 98, ry: y + 60, rw: 18, rh: 13 },
    { rx: x + 76, ry: y + 32, rw: 12, rh: 10 },
  ];
  ctx.strokeStyle = "#dfd0b0";
  ctx.lineWidth = 2;
  for (const rk of rocks) {
    ctx.beginPath();
    ctx.ellipse(rk.rx + rk.rw / 2, rk.ry + rk.rh / 2, rk.rw * 0.9, rk.rh * 0.9, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(rk.rx + rk.rw / 2, rk.ry + rk.rh / 2, rk.rw * 1.25, rk.rh * 1.25, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  // 3 Mossy zen slate stones
  for (const rk of rocks) {
    r(rk.rx + 2, rk.ry + 3, rk.rw, rk.rh, "rgba(30,24,20,0.22)");
    r(rk.rx, rk.ry, rk.rw, rk.rh, "#475569");
    r(rk.rx + 2, rk.ry + 2, rk.rw - 4, rk.rh - 5, "#64748b");
    r(rk.rx + 3, rk.ry + 2, 6, 4, "#94a3b8");
    r(rk.rx + rk.rw - 7, rk.ry + 2, 5, 4, "#4ade80");
  }
  // Tiny wooden sand rake resting along bottom-left corner
  r(x + 14, y + h - 18, 22, 2, "#92400e");
  r(x + 34, y + h - 22, 3, 10, "#92400e");
} else if (v === "bookshelf_grand") {
  shadowRect(x, y + 4, w, h - 2);
  const topY = y - 30;
  const totalH = h + 30;
  // Rich tall mahogany library case
  r(x, topY, w, totalH, "#3b1708");
  r(x + 3, topY + 3, w - 6, totalH - 6, "#5c2d1c");
  r(x - 2, topY, w + 4, 5, "#78350f"); // Crown cornice
  const bookCols = ["#dc2626", "#2563eb", "#16a34a", "#eab308", "#9333ea", "#f8fafc", "#0891b2", "#ea580c"];
  // 3 packed shelves of colorful books
  for (let sh = 0; sh < 3; sh++) {
    const sy = topY + 9 + sh * 17;
    r(x + 6, sy, w - 12, 14, "#291006");
    for (let bx = x + 8; bx < x + w - 14; bx += 7) {
      const idx = (bx * 3 + sh * 5) % bookCols.length;
      const bh = 10 + ((bx + sh) % 4);
      r(bx, sy + 14 - bh, 5, bh, bookCols[idx]);
      r(bx + 1, sy + 16 - bh, 3, 2, "rgba(255,255,255,0.28)");
    }
    r(x + 5, sy + 14, w - 10, 3, "#7c3f26");
  }
  // Brass rolling library ladder rail & ladder on right
  r(x + 4, topY + 6, w - 8, 2, "#f5b942");
  const lx = x + w - 22;
  r(lx, topY + 6, 2, totalH - 8, "#f5b942");
  r(lx + 11, topY + 6, 2, totalH - 8, "#eab308");
  for (let ry = topY + 14; ry < y + h - 4; ry += 9) {
    r(lx, ry, 13, 2, "#fef08a");
  }
  // Tiny desk globe perched atop left cornice
  r(x + 12, topY - 11, 10, 10, "#38bdf8");
  r(x + 14, topY - 9, 4, 4, "#4ade80");
  r(x + 18, topY - 6, 3, 3, "#22c55e");
  r(x + 14, topY - 1, 6, 2, "#f5b942");
} else if (v === "leather_chesterfield") {
  shadowRect(x, y + 4, w, h - 2);
  // Dark carved wooden bun feet
  r(x + 5, y + h - 4, 6, 5, "#3f281a");
  r(x + w - 11, y + h - 4, 6, 5, "#3f281a");
  // Rolled-arm cognac leather Chesterfield body
  r(x, y, w, h - 4, "#5c240c");
  r(x + 2, y + 2, w - 4, 15, "#9a4b24");
  // Prominent rolled armrests
  r(x + 1, y + 4, 14, h - 10, "#853d1b");
  r(x + 3, y + 6, 10, h - 16, "#b85d30");
  r(x + w - 15, y + 4, 14, h - 10, "#853d1b");
  r(x + w - 13, y + 6, 10, h - 16, "#b85d30");
  // 3 plush leather seat cushions
  const cw = Math.floor((w - 34) / 3);
  for (let c = 0; c < 3; c++) {
    const sx = x + 16 + c * (cw + 1);
    r(sx, y + 16, cw, h - 22, "#b85d30");
    r(sx + 2, y + 18, cw - 4, 4, "#d97742");
  }
  // Classic diamond button-tufting along backrest & front skirt
  for (let tx = x + 20; tx < x + w - 18; tx += 12) {
    r(tx, y + 6, 2, 2, "#451a03");
    r(tx + 6, y + 11, 2, 2, "#451a03");
    r(tx, y + h - 8, 2, 2, "#451a03");
  }
} else if (v === "kotatsu") {
  shadowRect(x + 4, y + 4, w - 8, h - 8, 0.2);
  // 4 cozy zabuton floor cushions tucked on all 4 sides
  r(cx - 12, y - 4, 24, 10, "#1e3a5f");
  r(cx - 10, y - 2, 20, 6, "#2b5d66");
  r(cx - 12, y + h - 6, 24, 10, "#1e3a5f");
  r(cx - 10, y + h - 4, 20, 6, "#2b5d66");
  r(x - 4, cy - 12, 10, 24, "#1e3a5f");
  r(x - 2, cy - 10, 6, 20, "#2b5d66");
  r(x + w - 6, cy - 12, 10, 24, "#1e3a5f");
  r(x + w - 4, cy - 10, 6, 20, "#2b5d66");
  // Draped quilted crimson futon blanket
  r(x + 4, y + 4, w - 8, h - 8, "#991b1b");
  r(x + 6, y + 6, w - 12, h - 12, "#b91c1c");
  // Quilted blanket diamond stitch hints
  ctx.fillStyle = "#dc2626";
  for (let qx = x + 10; qx < x + w - 12; qx += 12) {
    ctx.fillRect(qx, y + 8, 8, 4);
    ctx.fillRect(qx, y + h - 12, 8, 4);
  }
  // Square warm oak kotatsu tabletop
  r(x + 14, y + 12, w - 28, h - 24, "#7c5334");
  r(x + 17, y + 15, w - 34, h - 30, "#d9b084");
  // Woven basket bowl of bright orange mandarins in center
  r(cx - 11, cy - 8, 22, 16, "#78350f");
  r(cx - 9, cy - 6, 18, 12, "#b45309");
  r(cx - 7, cy - 4, 6, 6, "#f97316");
  r(cx, cy - 5, 6, 6, "#fb923c");
  r(cx - 3, cy, 6, 5, "#f97316");
  r(cx + 2, cy - 2, 5, 5, "#ea580c");
  r(cx - 1, cy - 6, 3, 2, "#22c55e"); // Mandarin leaf
  // Two tiny matcha teacups
  r(x + 21, y + 18, 6, 6, "#f8fafc");
  r(x + 22, y + 19, 4, 4, "#4ade80");
  r(x + w - 27, y + h - 24, 6, 6, "#f8fafc");
  r(x + w - 26, y + h - 23, 4, 4, "#4ade80");
} else if (v === "trophy_cabinet") {
  shadowRect(x, y + 4, w, h - 2);
  const topY = y - 28;
  const totalH = h + 28;
  // Dark walnut pedestal base + upper glass display frame
  r(x, topY, w, totalH, "#3f281a");
  r(x + 3, y + 12, w - 6, h - 15, "#5c3c24");
  r(x + 6, y + 18, w - 12, 2, "#92400e");
  // Illuminated glass cabinet upper section
  r(x + 4, topY + 4, w - 8, 34, "#1e293b");
  r(x + 6, topY + 6, w - 12, 30, "rgba(254, 243, 199, 0.2)");
  // Glass shelf divider
  r(x + 6, topY + 21, w - 12, 2, "rgba(186, 230, 253, 0.55)");
  // Top shelf: Golden Champion Trophy Cup + Silver Cup
  r(cx - 7, topY + 8, 14, 7, "#facc15");
  r(cx - 9, topY + 9, 2, 4, "#eab308");
  r(cx + 7, topY + 9, 2, 4, "#eab308");
  r(cx - 2, topY + 15, 4, 4, "#eab308");
  r(cx - 5, topY + 18, 10, 3, "#ca8a04");
  r(cx - 4, topY + 9, 4, 4, "#fef08a");
  // Left silver trophy
  r(x + 12, topY + 11, 8, 6, "#cbd5e1");
  r(x + 14, topY + 17, 4, 4, "#94a3b8");
  // Right framed team plaque
  r(x + w - 24, topY + 9, 14, 11, "#78350f");
  r(x + w - 22, topY + 11, 10, 7, "#fde047");
  // Lower shelf: Medals & golden star award
  r(x + 14, topY + 25, 4, 5, "#ef4444");
  r(x + 13, topY + 29, 6, 6, "#facc15");
  r(cx - 4, topY + 25, 8, 8, "#fbbf24");
  r(x + w - 22, topY + 25, 4, 5, "#38bdf8");
  r(x + w - 23, topY + 29, 6, 6, "#e2e8f0");
  // Diagonal glass glare
  r(x + 8, topY + 6, 8, 28, "rgba(255, 255, 255, 0.14)");
} else if (v === "cat_tree") {
  shadowRect(x + 2, y + 6, w - 4, h - 6);
  // Cream plush base pad
  r(x + 2, y + h - 14, w - 4, 14, "#d6ccb8");
  r(x + 4, y + h - 12, w - 8, 10, "#f5efe6");
  // Sisal scratching posts
  r(x + 9, y + 8, 7, h - 20, "#c7a572");
  r(x + 28, y - 4, 7, h - 10, "#d6b888");
  for (let sy = y + 2; sy < y + h - 14; sy += 4) {
    r(x + 9, sy, 7, 1, "#a68553");
    r(x + 28, sy, 7, 1, "#a68553");
  }
  // Cozy cat cubby condo mid-level
  r(x + 4, y + 22, 22, 20, "#e7dcc8");
  r(x + 6, y + 20, 18, 3, "#f5efe6");
  r(x + 9, y + 27, 12, 12, "#2d2420"); // Dark cozy entry hole
  // Mid-right plush perch
  r(x + 22, y + 14, 20, 7, "#f5efe6");
  r(x + 22, y + 19, 20, 2, "#fda4af");
  // Top plush crow's nest bed
  r(x + 14, y - 10, 26, 10, "#e7dcc8");
  r(x + 16, y - 8, 22, 6, "#f5efe6");
  r(x + 18, y - 7, 18, 4, "#fbcfe8");
  // Dangling pink pom-pom on string
  r(x + 18, y, 1, 9, "#94a3b8");
  r(x + 16, y + 8, 5, 5, "#f472b6");
  r(x + 17, y + 9, 2, 2, "#fbcfe8");
} else if (v === "snack_vending") {
  shadowRect(x, y + 4, w, h - 2);
  // Retro coral-and-cream vending cabinet
  r(x, y, w, h, "#be123c");
  r(x + 3, y + 3, w - 6, h - 6, "#fb7185");
  r(x + 4, y + 4, w - 8, 9, "#fef3c7"); // Retro cream marquee top
  r(x + 10, y + 7, w - 20, 3, "#e11d48");
  // Illuminated glass snack window
  r(x + 5, y + 15, 29, 32, "#0f172a");
  r(x + 6, y + 16, 27, 30, "#1e293b");
  const snackCols = [
    ["#facc15", "#ef4444", "#38bdf8"],
    ["#4ade80", "#fb923c", "#c084fc"],
    ["#f472b6", "#22d3ee", "#f59e0b"],
  ];
  for (let row = 0; row < 3; row++) {
    const sy = y + 18 + row * 9;
    for (let col = 0; col < 3; col++) {
      r(x + 8 + col * 8, sy, 6, 6, snackCols[row][col]);
    }
    r(x + 6, sy + 7, 27, 1, "#64748b");
  }
  // Glass highlight
  r(x + 7, y + 17, 4, 26, "rgba(255,255,255,0.14)");
  // Right control panel (digital readout, keypad & coin slot)
  r(x + 37, y + 16, 10, 30, "#334155");
  r(x + 38, y + 18, 8, 4, "#4ade80"); // Green LED price screen
  r(x + 38, y + 24, 8, 10, "#94a3b8"); // Keypad
  r(x + 40, y + 37, 4, 5, "#0f172a"); // Coin slot
  // Lower dispenser flap
  r(x + 7, y + 50, 32, 10, "#1e293b");
  r(x + 9, y + 52, 28, 6, "#090d16");
} else if (v === "espresso_cart") {
  shadowRect(x, y + 5, w, h - 2);
  // Spoked cart wheels peeking below
  r(x + 8, y + h - 4, 12, 6, "#1e293b");
  r(x + w - 20, y + h - 4, 12, 6, "#1e293b");
  // Cedar wood barista cart counter
  r(x + 4, y + 10, w - 8, h - 12, "#5c3c24");
  r(x + 6, y + 12, w - 12, h - 16, "#a4754d");
  // Vertical wood slat lines
  for (let sx = x + 14; sx < x + w - 10; sx += 10) {
    r(sx, y + 24, 2, h - 28, "#7c5334");
  }
  // Marble counter deck
  r(x + 4, y + 10, w - 8, 14, "#f3e5d0");
  // Brass grinder & glass carafes
  r(x + 12, y + 4, 11, 14, "#ca8a04");
  r(x + 14, y + 2, 7, 5, "#fef08a");
  r(x + 28, y + 10, 8, 9, "#bae6fd");
  r(x + 29, y + 14, 6, 4, "#5c3317");
  r(x + 40, y + 10, 8, 9, "#bae6fd");
  r(x + 41, y + 15, 6, 3, "#78350f");
  // Mini chalk menu sign on right side
  r(x + w - 22, y + 26, 14, 15, "#1e293b");
  r(x + w - 20, y + 29, 10, 2, "#f8fafc");
  r(x + w - 20, y + 33, 8, 2, "#fde047");
  r(x + w - 20, y + 37, 9, 2, "#94a3b8");
  // Canopy poles + coral & cream striped awning overhead
  r(x + 6, y - 16, 3, 28, "#334155");
  r(x + w - 9, y - 16, 3, 28, "#334155");
  for (let ax = x + 2; ax < x + w - 4; ax += 12) {
    const isCoral = Math.floor((ax - x) / 12) % 2 === 0;
    r(ax, y - 18, 12, 13, isCoral ? "#fb7185" : "#fef3c7");
    r(ax, y - 6, 12, 3, isCoral ? "#e11d48" : "#fde68a");
  }
  } else {
    return false;
  }
  return true;
}
