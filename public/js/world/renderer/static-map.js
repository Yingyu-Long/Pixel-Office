import { BASE_WORLD_W, WORLD_H, getWorldW, isTerraceUnlocked } from "../config.js";

// Pre-rendered static office floorplan & low-level drawing primitives.
export const staticMapMethods = {
  // Pre-draw static floor tiles, walls, rugs, and non-depth-sorted decor
  buildStaticMap() {
    const ctx = this.staticCtx;
    const worldW = getWorldW();
    const terraceOpen = isTerraceUnlocked();
    const officeW = BASE_WORLD_W;

    // 1. Base Wood Plank Floor (Warm Kairosoft / Gather Town oak planks inside main office)
    ctx.fillStyle = "#cfa376";
    ctx.fillRect(0, 0, officeW, WORLD_H);

    const plankH = 16;
    const plankW = 64;
    for (let y = 84; y < WORLD_H - 24; y += plankH) {
      const row = (y / plankH) | 0;
      const offset = (row % 2) * (plankW / 2);
      for (let x = 16 - offset; x < officeW - 16; x += plankW) {
        const hash = ((x * 73 + y * 137) >>> 0) % 5;
        const colors = [
          "#cfa376",
          "#c89b6e",
          "#d5ab7f",
          "#c59668",
          "#d1a679",
        ];
        ctx.fillStyle = colors[hash];
        ctx.fillRect(x, y, plankW, plankH);
        // Subtle plank seam
        ctx.fillStyle = "rgba(122, 82, 46, 0.22)";
        ctx.fillRect(x, y + plankH - 1, plankW, 1);
        ctx.fillRect(x + plankW - 1, y, 1, plankH);
      }
    }

    // 2. Zone Floor Treatments
    // Breakroom Checkered Kitchen Tile (Top-Right: 1110..1576, 88..452)
    const tileSize = 24;
    for (let y = 88; y < 462; y += tileSize) {
      for (let x = 1110; x < officeW - 24; x += tileSize) {
        const isAlt = (((x / tileSize) | 0) + ((y / tileSize) | 0)) % 2 === 0;
        ctx.fillStyle = isAlt ? "#eadac3" : "#dcc3a1";
        ctx.fillRect(x, y, tileSize, tileSize);
      }
    }
    // Subtle floor transition strip between workspace wood and breakroom tile
    ctx.fillStyle = "#9d7450";
    ctx.fillRect(1108, 88, 4, 384);

    // Glass Meeting Room Carpet (Bottom-Right: 1116..1576, 480..876)
    ctx.fillStyle = "#9aaec2";
    ctx.fillRect(1116, 480, 460, 396);
    ctx.fillStyle = "rgba(255,255,255,0.08)";
    for (let y = 480; y < 876; y += 20) {
      ctx.fillRect(1116, y, 460, 1);
    }
    for (let x = 1116; x < 1576; x += 20) {
      ctx.fillRect(x, 480, 1, 396);
    }

    // Ping-Pong / Arcade Corner Chill Mat (Bottom-Left: 32..292, 582..868)
    this.drawPixelRug(
      ctx,
      32,
      582,
      260,
      286,
      "#2d354f",
      "#3d4a70",
      "#4fd1c5",
    );
    // Subtle retro grid lines on arcade zone rug
    ctx.fillStyle = "rgba(79, 209, 197, 0.08)";
    for (let gx = 48; gx < 280; gx += 24) ctx.fillRect(gx, 594, 2, 262);
    for (let gy = 598; gy < 856; gy += 24) ctx.fillRect(44, gy, 236, 2);

    // Subtle Zone Floor Labels (ultra clean, low contrast architectural stencils)
    ctx.save();
    ctx.font = "bold 12px monospace";
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(82, 56, 36, 0.35)";
    ctx.fillText("OPEN WORKSPACE", 660, 444);
    ctx.fillStyle = "rgba(92, 68, 46, 0.42)";
    ctx.fillText("COFFEE BAR & LOUNGE", 1295, 222);
    ctx.fillStyle = "rgba(35, 52, 72, 0.42)";
    ctx.fillText("MEETING ROOM", 1355, 856);
    ctx.fillStyle = "rgba(130, 230, 220, 0.45)";
    ctx.fillText("ARCADE & PING-PONG", 162, 606);
    ctx.restore();

    // 3. Outer Architectural Walls (main office 0..1600)
    // Top interior wall panel (y: 0..92)
    ctx.fillStyle = "#262124";
    ctx.fillRect(0, 0, officeW, 14);
    ctx.fillStyle = "#e7dcc8";
    ctx.fillRect(24, 14, officeW - 48, 66);
    // Wainscoting / Baseboard along top wall
    ctx.fillStyle = "#a47d58";
    ctx.fillRect(24, 76, officeW - 48, 12);
    ctx.fillStyle = "#75553a";
    ctx.fillRect(24, 88, officeW - 48, 4);
    // Soft shadow cast onto floor by top wall
    ctx.fillStyle = "rgba(38, 26, 18, 0.16)";
    ctx.fillRect(24, 92, officeW - 48, 8);

    // Left & Bottom solid walls of main office
    ctx.fillStyle = "#2c2529";
    ctx.fillRect(0, 0, 24, WORLD_H);
    ctx.fillRect(0, WORLD_H - 24, officeW, 24);
    if (!terraceOpen) {
      ctx.fillRect(officeW - 24, 0, 24, WORLD_H);
    }

    // Inner warm trim along walls
    ctx.fillStyle = "#5c493e";
    ctx.fillRect(20, 14, 4, WORLD_H - 34);
    ctx.fillRect(20, WORLD_H - 24, officeW - 40, 4);
    if (!terraceOpen) {
      ctx.fillRect(officeW - 24, 14, 4, WORLD_H - 34);
    }

    // 4. Wall Decor along Top Wall
    // Bulletin Board in Lobby (x: 42..126, y: 24..68)
    ctx.fillStyle = "#7d5533";
    ctx.fillRect(42, 24, 84, 44);
    ctx.fillStyle = "#c4925c";
    ctx.fillRect(46, 28, 76, 36);
    // Tiny colorful sticky notes on bulletin board
    const notes = [
      [52, 33, "#ffe066"],
      [66, 35, "#ff8787"],
      [82, 32, "#74c0fc"],
      [98, 36, "#8ce99a"],
      [58, 47, "#ffd8a8"],
      [78, 48, "#e599f7"],
      [96, 49, "#ffe066"],
    ];
    for (const [nx, ny, col] of notes) {
      ctx.fillStyle = col;
      ctx.fillRect(nx, ny, 10, 10);
    }

    // Breakroom CAFE neon/wood sign
    ctx.fillStyle = "#3d281f";
    ctx.fillRect(1474, 26, 72, 30);
    ctx.strokeStyle = "#f4a261";
    ctx.lineWidth = 2;
    ctx.strokeRect(1476, 28, 68, 26);
    ctx.fillStyle = "#ffe8c2";
    ctx.font = "bold 14px monospace";
    ctx.textAlign = "center";
    ctx.fillText("CAFE", 1510, 46);

    // 5. Static Lobby Furniture
    // Lobby Waiting Bench (46..124, 114..156)
    this.drawShadowRect(ctx, 46, 114, 78, 42);
    ctx.fillStyle = "#6c4932";
    ctx.fillRect(46, 114, 78, 40);
    ctx.fillStyle = "#d4825a";
    ctx.fillRect(50, 120, 70, 28);
    ctx.fillStyle = "#b96943";
    ctx.fillRect(50, 142, 70, 6);
    ctx.fillStyle = "#e39a75";
    ctx.fillRect(52, 122, 20, 16);
    ctx.fillRect(75, 122, 20, 16);
    ctx.fillRect(98, 122, 20, 16);

    // Water Cooler (218..254, 98..144)
    this.drawShadowRect(ctx, 218, 98, 34, 44);
    ctx.fillStyle = "#e9ecef";
    ctx.fillRect(220, 114, 30, 28);
    ctx.fillStyle = "#ced4da";
    ctx.fillRect(220, 134, 30, 8);
    ctx.fillStyle = "#74c0fc";
    ctx.fillRect(224, 98, 22, 18);
    ctx.fillStyle = "#a5d8ff";
    ctx.fillRect(226, 100, 8, 12);
    ctx.fillStyle = "#e05a4f";
    ctx.fillRect(228, 122, 5, 4);
    ctx.fillStyle = "#3b7dd8";
    ctx.fillRect(237, 122, 5, 4);

    // 6. Breakroom Static Counter, Snacks, Fridge, Sofas & Tables
    // Countertop (1155..1460, 94..156)
    this.drawShadowRect(ctx, 1155, 94, 305, 62);
    ctx.fillStyle = "#6f4e37";
    ctx.fillRect(1155, 94, 305, 62);
    ctx.fillStyle = "#f3e5d0";
    ctx.fillRect(1159, 98, 297, 44);
    ctx.fillStyle = "#d9c2a3";
    ctx.fillRect(1159, 138, 297, 4);
    ctx.fillStyle = "#583b28";
    ctx.fillRect(1155, 144, 305, 12);
    // Counter cabinets
    for (let cx = 1165; cx < 1445; cx += 48) {
      ctx.strokeStyle = "#3f281a";
      ctx.lineWidth = 2;
      ctx.strokeRect(cx, 146, 42, 8);
    }
    // Stacked coffee mugs left of espresso machine
    for (let m = 0; m < 3; m++) {
      ctx.fillStyle = ["#ffffff", "#ffe066", "#ff8787"][m];
      ctx.fillRect(1172 + m * 11, 112, 8, 10);
    }
    // Snack pastry tray & colorful pixel donuts (1302..1372)
    ctx.fillStyle = "#8b5e3c";
    ctx.fillRect(1306, 108, 62, 26);
    const donutCols = [
      "#f783ac",
      "#ffd43b",
      "#8d5524",
      "#74c0fc",
      "#ffa94d",
      "#b197fc",
    ];
    for (let i = 0; i < 6; i++) {
      const dx = 1314 + (i % 3) * 18;
      const dy = 114 + ((i / 3) | 0) * 12;
      ctx.fillStyle = "#e0ac69";
      ctx.fillRect(dx, dy, 10, 8);
      ctx.fillStyle = donutCols[i];
      ctx.fillRect(dx + 1, dy, 8, 5);
      ctx.fillStyle = "#8b5e3c";
      ctx.fillRect(dx + 4, dy + 2, 2, 2);
    }
    // Microwave / Toaster oven (1384..1444)
    ctx.fillStyle = "#495057";
    ctx.fillRect(1386, 104, 56, 30);
    ctx.fillStyle = "#212529";
    ctx.fillRect(1390, 108, 36, 22);
    ctx.fillStyle = "#63e6be";
    ctx.fillRect(1430, 110, 8, 5);

    // Breakroom Mini/Full Fridge (1472..1546, 94..160)
    this.drawShadowRect(ctx, 1472, 94, 74, 66);
    ctx.fillStyle = "#dee2e6";
    ctx.fillRect(1472, 94, 74, 64);
    ctx.fillStyle = "#f8f9fa";
    ctx.fillRect(1476, 98, 66, 54);
    ctx.fillStyle = "#adb5bd";
    ctx.fillRect(1476, 144, 66, 10);
    // Fridge handle & cute colorful magnets
    ctx.fillStyle = "#495057";
    ctx.fillRect(1480, 112, 4, 24);
    ctx.fillStyle = "#ff6b6b";
    ctx.fillRect(1502, 110, 6, 6);
    ctx.fillStyle = "#339af0";
    ctx.fillRect(1516, 118, 6, 6);
    ctx.fillStyle = "#51cf66";
    ctx.fillRect(1506, 126, 8, 6);

    // Breakroom Bistro Table & Stools (1168..1234, 302..354)
    this.drawShadowRect(ctx, 1168, 302, 66, 52);
    // Stools
    ctx.fillStyle = "#d98a4e";
    ctx.fillRect(1148, 318, 16, 18);
    ctx.fillRect(1238, 318, 16, 18);
    ctx.fillStyle = "#7f5539";
    ctx.fillRect(1168, 302, 66, 52);
    ctx.fillStyle = "#b07d52";
    ctx.fillRect(1172, 306, 58, 42);
    // Coffee mug on bistro table
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(1196, 320, 8, 8);
    ctx.fillStyle = "#6f4225";
    ctx.fillRect(1198, 322, 4, 4);

    // Breakroom Cozy Lounge Sofas & Coffee Table
    // Top Sofa (1368..1518, 244..292)
    this.drawShadowRect(ctx, 1368, 244, 150, 48);
    ctx.fillStyle = "#2b5d66";
    ctx.fillRect(1368, 244, 150, 46);
    ctx.fillStyle = "#3e7f8a";
    ctx.fillRect(1376, 256, 134, 30);
    // Cushions
    ctx.fillStyle = "#4c96a2";
    ctx.fillRect(1380, 260, 40, 22);
    ctx.fillRect(1423, 260, 40, 22);
    ctx.fillRect(1466, 260, 40, 22);
    // Throw pillow
    ctx.fillStyle = "#f4a261";
    ctx.fillRect(1384, 258, 14, 14);

    // Right Sofa (1502..1550, 302..406)
    this.drawShadowRect(ctx, 1502, 302, 48, 104);
    ctx.fillStyle = "#2b5d66";
    ctx.fillRect(1502, 302, 46, 104);
    ctx.fillStyle = "#3e7f8a";
    ctx.fillRect(1506, 310, 32, 88);
    ctx.fillStyle = "#4c96a2";
    ctx.fillRect(1508, 314, 24, 38);
    ctx.fillRect(1508, 356, 24, 38);
    ctx.fillStyle = "#e9c46a";
    ctx.fillRect(1514, 376, 14, 14);

    // Low Coffee Table (1380..1480, 316..362)
    this.drawShadowRect(ctx, 1380, 316, 100, 46);
    ctx.fillStyle = "#6f4a2d";
    ctx.fillRect(1380, 316, 100, 46);
    ctx.fillStyle = "#9c6e46";
    ctx.fillRect(1384, 320, 92, 36);
    // Magazine & mug
    ctx.fillStyle = "#f8f9fa";
    ctx.fillRect(1396, 328, 20, 14);
    ctx.fillStyle = "#ff6b6b";
    ctx.fillRect(1398, 330, 16, 5);
    ctx.fillStyle = "#ffe066";
    ctx.fillRect(1450, 334, 8, 8);

    // 7. Glass Meeting Room Conference Table & Chairs (1248..1462, 618..736)
    // Conference chairs around table
    const confChairs = [
      [1276, 594],
      [1346, 594],
      [1416, 594],
      [1276, 742],
      [1346, 742],
      [1416, 742],
      [1220, 666],
      [1470, 666],
    ];
    for (const [cx, cy] of confChairs) {
      ctx.fillStyle = "rgba(20, 26, 36, 0.22)";
      ctx.fillRect(cx + 2, cy + 4, 24, 20);
      ctx.fillStyle = "#334155";
      ctx.fillRect(cx, cy, 24, 20);
      ctx.fillStyle = "#475569";
      ctx.fillRect(cx + 3, cy + 3, 18, 14);
    }

    // Conference Table
    this.drawShadowRect(ctx, 1248, 618, 214, 118);
    ctx.fillStyle = "#6b472b";
    ctx.fillRect(1248, 618, 214, 118);
    ctx.fillStyle = "#a4754d";
    ctx.fillRect(1254, 624, 202, 102);
    ctx.fillStyle = "#b4845a";
    ctx.fillRect(1260, 630, 190, 90);
    // Center conference spider phone + closed laptops + notepad
    ctx.fillStyle = "#262b33";
    ctx.fillRect(1344, 666, 22, 18);
    ctx.fillStyle = "#38d9a9";
    ctx.fillRect(1352, 673, 6, 4);
    // Laptops on conference table
    ctx.fillStyle = "#ced4da";
    ctx.fillRect(1278, 638, 26, 18);
    ctx.fillRect(1408, 694, 26, 18);
    ctx.fillStyle = "#fff9db";
    ctx.fillRect(1414, 638, 16, 20);

    // 8. Ping-Pong Table Base & Beanbag (Bottom-Left)
    // Ping-Pong Table (82..218, 632..714)
    this.drawShadowRect(ctx, 82, 632, 136, 82);
    ctx.fillStyle = "#1b3d6e";
    ctx.fillRect(82, 632, 136, 82);
    ctx.fillStyle = "#2563eb";
    ctx.fillRect(86, 636, 128, 70);
    // Crisp white court lines
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(88, 638, 124, 2);
    ctx.fillRect(88, 702, 124, 2);
    ctx.fillRect(88, 638, 2, 66);
    ctx.fillRect(210, 638, 2, 66);
    ctx.fillRect(88, 670, 124, 2);
    // Center Net
    ctx.fillStyle = "#e2e8f0";
    ctx.fillRect(148, 630, 4, 82);
    ctx.fillStyle = "#94a3b8";
    for (let ny = 634; ny < 708; ny += 6) {
      ctx.fillRect(149, ny, 2, 3);
    }
    // Resting Ping-Pong Paddles
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(94, 650, 10, 12);
    ctx.fillStyle = "#d4a373";
    ctx.fillRect(91, 658, 4, 6);
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(196, 676, 10, 12);
    ctx.fillStyle = "#d4a373";
    ctx.fillRect(205, 682, 4, 6);

    // Cozy Beanbag Chair (226..274, 792..842)
    ctx.fillStyle = "rgba(15, 18, 30, 0.35)";
    ctx.beginPath();
    ctx.ellipse(250, 826, 26, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#e05a4f";
    ctx.beginPath();
    ctx.ellipse(250, 818, 24, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f0796f";
    ctx.beginPath();
    ctx.ellipse(246, 813, 14, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    // 9. Bottom Decorative Bookshelves (380..540 & 780..940, y: 836..872)
    this.drawBookshelf(ctx, 380, 836, 160, 36);
    this.drawBookshelf(ctx, 780, 836, 160, 36);

    // 10. Elevator Lobby Frame Trim
    ctx.fillStyle = "#3f4552";
    ctx.fillRect(10, 362, 118, 156);
    ctx.fillStyle = "#60697a";
    ctx.fillRect(14, 366, 110, 148);

    // 11. Unlockable East Rooftop Garden Terrace (480x900 expansion: x 1584..2080)
    if (terraceOpen && worldW > officeW) {
      const tx0 = officeW - 16; // 1584
      const tw = worldW - tx0;  // 496

      // Cedar wood decking across terrace interior
      ctx.fillStyle = "#b87c4b";
      ctx.fillRect(tx0, 88, tw - 24, WORLD_H - 112);
      const deckW = 48;
      const deckH = 14;
      for (let dy = 88; dy < WORLD_H - 24; dy += deckH) {
        const off = (((dy / deckH) | 0) % 2) * 24;
        for (let dx = tx0 - off; dx < worldW - 24; dx += deckW) {
          const h = ((dx * 47 + dy * 97) >>> 0) % 4;
          const deckCols = ["#b87c4b", "#c48754", "#ad7243", "#be814f"];
          ctx.fillStyle = deckCols[h];
          ctx.fillRect(Math.max(tx0, dx), dy, deckW, deckH);
          ctx.fillStyle = "rgba(68, 40, 20, 0.24)";
          ctx.fillRect(Math.max(tx0, dx), dy + deckH - 1, deckW, 1);
          ctx.fillRect(dx + deckW - 1, dy, 1, deckH);
        }
      }

      // Inset Pixel Garden Lawn (x: 1736..2012, y: 244..656) with limestone stepping stones
      const lx = 1736;
      const ly = 244;
      const lw = 276;
      const lh = 412;
      ctx.fillStyle = "#94a3b8";
      ctx.fillRect(lx - 6, ly - 6, lw + 12, lh + 12);
      ctx.fillStyle = "#cbd5e1";
      ctx.fillRect(lx - 4, ly - 4, lw + 8, lh + 8);
      ctx.fillStyle = "#3f8f4f";
      ctx.fillRect(lx, ly, lw, lh);

      // Pixel grass blades & speckles
      for (let gy = ly + 4; gy < ly + lh - 6; gy += 12) {
        for (let gx = lx + 4; gx < lx + lw - 6; gx += 14) {
          const hash = ((gx * 31 + gy * 67) >>> 0) % 7;
          if (hash < 2) {
            ctx.fillStyle = "#4ca65c";
            ctx.fillRect(gx, gy, 4, 3);
          } else if (hash === 3) {
            ctx.fillStyle = "#2f743e";
            ctx.fillRect(gx + 2, gy + 2, 3, 3);
          }
        }
      }

      // Tiny blooming garden wildflowers along lawn edge
      const flowers = [
        [lx + 14, ly + 18, "#fef08a"],
        [lx + 30, ly + 14, "#fbcfe8"],
        [lx + lw - 24, ly + 22, "#c4b5fd"],
        [lx + lw - 18, ly + lh - 26, "#fef08a"],
        [lx + 22, ly + lh - 22, "#fbcfe8"],
        [lx + 16, ly + 190, "#bae6fd"],
        [lx + lw - 22, ly + 210, "#fda4af"],
      ];
      for (const [fx, fy, col] of flowers) {
        ctx.fillStyle = "#15803d";
        ctx.fillRect(fx - 1, fy + 2, 6, 4);
        ctx.fillStyle = col;
        ctx.fillRect(fx, fy, 4, 4);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(fx + 1, fy + 1, 2, 2);
      }

      // Limestone stepping-stone garden path connecting north & south doorways
      const stones = [
        [1650, 250, 32, 22],
        [1700, 256, 30, 22],
        [1762, 272, 34, 24],
        [1814, 312, 34, 24],
        [1854, 366, 36, 26],
        [1864, 434, 38, 28],
        [1854, 502, 36, 26],
        [1814, 560, 34, 24],
        [1762, 608, 34, 24],
        [1700, 646, 30, 22],
        [1650, 656, 32, 22],
      ];
      for (const [sx, sy, sw, sh] of stones) {
        ctx.fillStyle = "rgba(24, 34, 24, 0.2)";
        ctx.fillRect(sx + 2, sy + 3, sw, sh);
        ctx.fillStyle = "#cbd5e1";
        ctx.fillRect(sx, sy, sw, sh);
        ctx.fillStyle = "#e2e8f0";
        ctx.fillRect(sx + 2, sy + 2, sw - 4, sh - 6);
      }

      // Subtle architectural floor stencil
      ctx.save();
      ctx.font = "bold 12px monospace";
      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(255, 245, 224, 0.45)";
      ctx.fillText("ROOFTOP GARDEN TERRACE", 1836, 144);
      ctx.restore();

      // North Open-Air Terrace Parapet & Skyline Glass Safety Railing (y: 0..88)
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(officeW - 12, 0, worldW - officeW + 12, 14);
      ctx.fillStyle = "#334155";
      ctx.fillRect(officeW - 8, 14, worldW - officeW - 16, 62);
      // Translucent glass parapet panels looking out over city skyline
      ctx.fillStyle = "rgba(147, 224, 248, 0.34)";
      ctx.fillRect(officeW, 20, worldW - officeW - 28, 48);
      ctx.fillStyle = "#94a3b8";
      ctx.fillRect(officeW - 8, 76, worldW - officeW - 16, 12);
      ctx.fillStyle = "#64748b";
      ctx.fillRect(officeW - 8, 86, worldW - officeW - 16, 4);
      for (let px = officeW + 12; px < worldW - 24; px += 72) {
        ctx.fillStyle = "#475569";
        ctx.fillRect(px, 16, 6, 64);
      }

      // East & South Glass Safety Railings enclosing terrace at x=2056 and y=876
      ctx.fillStyle = "#2c2529";
      ctx.fillRect(worldW - 24, 0, 24, WORLD_H);
      ctx.fillRect(officeW - 12, WORLD_H - 24, worldW - officeW + 12, 24);
      ctx.fillStyle = "rgba(147, 224, 248, 0.42)";
      ctx.fillRect(worldW - 22, 16, 10, WORLD_H - 40);
      ctx.fillRect(officeW, WORLD_H - 22, worldW - officeW - 24, 10);
      ctx.fillStyle = "#94a3b8";
      for (let py = 84; py < WORLD_H - 24; py += 76) {
        ctx.fillRect(worldW - 24, py, 14, 6);
      }
      for (let px = officeW + 12; px < worldW - 24; px += 76) {
        ctx.fillRect(px, WORLD_H - 24, 6, 14);
      }

      // Architectural East Divider Wall at x=1576..1592 with TWO wide open glass sliding doorways!
      // Solid segments: y=14..200, y=320..610, y=730..880
      const wallSegs = [
        [14, 186],
        [320, 290],
        [730, 150],
      ];
      for (const [wy, wh] of wallSegs) {
        ctx.fillStyle = "#2c2529";
        ctx.fillRect(1576, wy, 16, wh);
        ctx.fillStyle = "#5c493e";
        ctx.fillRect(1576, wy, 3, wh);
        ctx.fillStyle = "#475569";
        ctx.fillRect(1589, wy, 3, wh);
      }

      // Glass sliding door thresholds & open pocket panels at y=200..320 & y=610..730
      const doorways = [
        [200, 120],
        [610, 120],
      ];
      for (const [dy, dh] of doorways) {
        // Aluminum sliding floor track
        ctx.fillStyle = "#94a3b8";
        ctx.fillRect(1578, dy, 12, dh);
        ctx.fillStyle = "#cbd5e1";
        ctx.fillRect(1582, dy, 4, dh);
        // Open sliding glass door pocket edges
        ctx.fillStyle = "rgba(147, 224, 248, 0.52)";
        ctx.fillRect(1579, dy - 18, 10, 20);
        ctx.fillRect(1579, dy + dh - 2, 10, 20);
      }

      // Warm string fairy light cables draped across the terrace
      ctx.strokeStyle = "rgba(51, 65, 85, 0.65)";
      ctx.lineWidth = 1.5;
      const cables = [
        [1594, 120, 2052, 220],
        [1594, 380, 2052, 490],
        [1594, 680, 2052, 790],
      ];
      for (const [x1, y1, x2, y2] of cables) {
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.quadraticCurveTo((x1 + x2) / 2, (y1 + y2) / 2 + 24, x2, y2);
        ctx.stroke();
      }
    }
  },

  drawPixelRug(ctx, x, y, w, h, mainCol, borderCol, accentCol) {
    ctx.fillStyle = "rgba(30, 20, 14, 0.14)";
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
  },

  drawShadowRect(ctx, x, y, w, h) {
    ctx.fillStyle = "rgba(32, 20, 12, 0.22)";
    ctx.fillRect(x + 4, y + 6, w, h);
  },

  drawBookshelf(ctx, x, y, w, h) {
    this.drawShadowRect(ctx, x, y, w, h);
    ctx.fillStyle = "#5c3c24";
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = "#7c5334";
    ctx.fillRect(x + 4, y + 4, w - 8, h - 8);
    const bookCols = [
      "#e05a4f",
      "#3b7dd8",
      "#4fa872",
      "#e5a93b",
      "#8c63cc",
      "#f8f9fa",
      "#2fa4a9",
    ];
    for (let bx = x + 8; bx < x + w - 12; bx += 10) {
      const col = bookCols[((bx * 13) >>> 0) % bookCols.length];
      ctx.fillStyle = col;
      ctx.fillRect(bx, y + 6, 8, h - 14);
      ctx.fillStyle = "rgba(0,0,0,0.2)";
      ctx.fillRect(bx + 6, y + 6, 2, h - 14);
    }
  },

  wrapText(ctx, text, maxWidth) {
    ctx.font = "bold 12px monospace";
    const words = String(text).split(" ");
    const lines = [];
    let line = "";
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
  },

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
};
