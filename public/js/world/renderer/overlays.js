import {
  getWorldW,
  isTerraceUnlocked,
  WORLD_H,
  DESKS,
  WINDOWS,
  FURNITURE_SPECS,
  LAYOUT_EXTRAS,
} from "../config.js";
import { drawFurnitureItem } from "../furniture/index.js";

// Lighting pools, Build Mode architectural overlay & player HUD bubbles.
export const overlayMethods = {
  // ---- Ambient Window Lighting Overlay ----
  drawLightingOverlay(ctx, daylight, occupiedDesks, time = 0) {
    const worldW = getWorldW();
    const terraceOpen = isTerraceUnlocked();

    // 1. Soft overall ambient time-of-day tint
    ctx.fillStyle = daylight.tint;
    ctx.fillRect(0, 0, worldW, WORLD_H);

    // 2. Diagonal window light shafts streaming from North windows
    ctx.save();
    ctx.fillStyle = daylight.rayColor;
    for (const win of WINDOWS) {
      ctx.beginPath();
      ctx.moveTo(win.x + 4, 72);
      ctx.lineTo(win.x + win.w - 4, 72);
      ctx.lineTo(win.x + win.w + 48, 250);
      ctx.lineTo(win.x + 28, 250);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // 2b. Rooftop Terrace warm string fairy light bulbs
    const terraceBulbs = [];
    if (terraceOpen) {
      const cables = [
        [1594, 120, 2052, 220],
        [1594, 380, 2052, 490],
        [1594, 680, 2052, 790],
      ];
      for (let ci = 0; ci < cables.length; ci++) {
        const [x1, y1, x2, y2] = cables[ci];
        const mx = (x1 + x2) / 2;
        const my = (y1 + y2) / 2 + 24;
        for (let i = 1; i <= 6; i++) {
          const t = i / 7;
          const bx = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * mx + t * t * x2;
          const by = (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * my + t * t * y2;
          const tw = 0.72 + 0.28 * Math.sin(time * 0.004 + ci * 2.1 + i * 1.3);
          terraceBulbs.push([bx, by, tw]);
          ctx.fillStyle = daylight.lampStrength > 0.25 ? "#fef08a" : "#fde68a";
          ctx.fillRect(Math.round(bx - 2), Math.round(by - 2), 4, 4);
        }
      }
    }

    // 3. Cozy warm lamp, monitor, terrace fairy light & illuminated furniture pools in Evening / Night
    if (daylight.lampStrength > 0.25) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const s = daylight.lampStrength;

      const addGlow = (gx, gy, r, rgb, a) => {
        const grad = ctx.createRadialGradient(gx, gy, 4, gx, gy, r);
        grad.addColorStop(0, `rgba(${rgb}, ${(a * s).toFixed(3)})`);
        grad.addColorStop(1, `rgba(${rgb}, 0)`);
        ctx.fillStyle = grad;
        ctx.fillRect(gx - r, gy - r, r * 2, r * 2);
      };

      // Breakroom warm Edison pendant glow
      addGlow(1310, 170, 140, "255, 198, 120", 0.26);
      addGlow(1430, 320, 125, "255, 190, 110", 0.22);
      // Meeting room soft overhead glow
      addGlow(1355, 670, 165, "190, 230, 255", 0.18);
      // Arcade neon glow
      addGlow(85, 800, 110, "180, 110, 255", 0.24);
      // Rooftop Terrace warm fairy light glows
      for (let i = 0; i < terraceBulbs.length; i++) {
        const [bx, by, tw] = terraceBulbs[i];
        addGlow(bx, by, 58, "255, 214, 130", 0.22 * tw);
      }
      // Active working desk monitor pools
      for (const d of DESKS) {
        if (occupiedDesks.has(d.id)) {
          addGlow(d.x + d.w / 2, d.y + d.h / 2, 72, "100, 210, 255", 0.26);
        }
      }
      // Illuminated custom shop furniture pools
      for (const item of LAYOUT_EXTRAS.decor) {
        if (!item || item.kind !== "furniture") continue;
        const spec = FURNITURE_SPECS[item.variant];
        if (!spec) continue;
        const fx = item.x + (item.w || spec.w) / 2;
        const fy = item.y + (item.h || spec.h) / 2;
        if (item.variant === "pixel_fireplace") {
          addGlow(fx, fy, 130 + Math.sin(time * 0.015) * 8, "255, 162, 72", 0.34);
        } else if (item.variant === "indoor_firepit") {
          addGlow(fx, fy, 118 + Math.sin(time * 0.017) * 6, "255, 148, 64", 0.32);
        } else if (item.variant === "lava_lamp") {
          addGlow(fx, fy, 82, "192, 110, 255", 0.26);
        } else if (item.variant === "neon_flamingo") {
          const flickA = time % 4500 < 70 ? 0.1 : 0.28;
          addGlow(fx, fy, 88, "244, 114, 182", flickA);
        } else if (item.variant === "vinyl_jukebox") {
          addGlow(fx, fy, 105, "216, 120, 255", 0.26);
        } else if (item.variant === "hologram_table") {
          addGlow(fx, fy - 12, 115, "56, 189, 248", 0.3);
        } else if (item.variant === "tesla_coil") {
          addGlow(fx, fy - 14, 102, "129, 140, 248", 0.28);
        } else if (item.variant === "dance_floor") {
          addGlow(fx, fy, 148, "168, 85, 247", 0.24);
        } else if (item.variant === "golden_mochi_statue") {
          addGlow(fx, fy - 8, 112, "250, 204, 21", 0.28);
        } else if (item.variant === "arcane_rug") {
          addGlow(fx, fy, 110, "168, 85, 247", 0.24);
        } else if (item.variant === "coral_aquarium") {
          addGlow(fx, fy, 96, "56, 189, 248", 0.22);
        } else if (item.variant === "server_rack") {
          addGlow(fx, fy, 82, "74, 222, 128", 0.2);
        }
      }
      ctx.restore();
    }
  },

  // ---- Build Mode Architectural Grid, Selection Frame & Snapped Ghost ----
  drawBuildOverlay(ctx, time) {
    const ov = this.buildOverlay;
    if (!ov || !ov.active) return;

    const worldW = getWorldW();
    ctx.save();
    // 1. Crisp 20x20px architectural snap grid across playable office interior & terrace
    ctx.lineWidth = 1;
    for (let gx = 40; gx <= worldW - 40; gx += 20) {
      ctx.strokeStyle =
        gx % 100 === 0
          ? "rgba(56, 189, 248, 0.2)"
          : "rgba(56, 189, 248, 0.09)";
      ctx.beginPath();
      ctx.moveTo(gx + 0.5, 96);
      ctx.lineTo(gx + 0.5, WORLD_H - 24);
      ctx.stroke();
    }
    for (let gy = 100; gy <= WORLD_H - 40; gy += 20) {
      ctx.strokeStyle =
        gy % 100 === 0
          ? "rgba(56, 189, 248, 0.2)"
          : "rgba(56, 189, 248, 0.09)";
      ctx.beginPath();
      ctx.moveTo(24, gy + 0.5);
      ctx.lineTo(worldW - 24, gy + 0.5);
      ctx.stroke();
    }

    const pulse = 0.65 + 0.35 * Math.sin(time * 0.008);

    // 2. Highlight box around currently selected item
    if (ov.selected && ov.selected.kind && ov.selected.id !== undefined) {
      const sel = ov.selected;
      let box = null;
      let chairPos = null;
      if (sel.kind === "desk") {
        const d = DESKS.find((x) => x.id === sel.id);
        if (d) {
          box = { x: d.x - 4, y: d.y - 4, w: d.w + 8, h: d.h + 8 };
          chairPos = { x: d.chairX, y: d.chairY, dir: d.sitDir || "down" };
        }
      } else if (sel.kind === "plant") {
        const pl = LAYOUT_EXTRAS.decor.find(
          (x) => x.id === sel.id && x.kind === "plant",
        );
        if (pl) box = { x: pl.x - 18, y: pl.y - 32, w: 36, h: 48 };
      } else if (sel.kind === "rug") {
        const rg = LAYOUT_EXTRAS.decor.find(
          (x) => x.id === sel.id && x.kind === "rug",
        );
        if (rg) box = { x: rg.x - 4, y: rg.y - 4, w: rg.w + 8, h: rg.h + 8 };
      } else if (sel.kind === "furniture") {
        const fn = LAYOUT_EXTRAS.decor.find(
          (x) => x.id === sel.id && x.kind === "furniture",
        );
        if (fn) {
          const spec = FURNITURE_SPECS[fn.variant] || { w: 40, h: 40 };
          const fw = fn.w || spec.w;
          const fh = fn.h || spec.h;
          box = { x: fn.x - 4, y: fn.y - 4, w: fw + 8, h: fh + 8 };
        }
      } else if (sel.kind === "note") {
        const nt = LAYOUT_EXTRAS.notes.find((x) => x.id === sel.id);
        if (nt) {
          const pw = Math.max(
            82,
            Math.round(String(nt.text || "").length * 7 + 26),
          );
          box = { x: nt.x - pw / 2 - 4, y: nt.y - 16, w: pw + 8, h: 32 };
        }
      }

      if (box) {
        ctx.fillStyle = `rgba(56, 189, 248, ${(0.12 * pulse).toFixed(2)})`;
        ctx.fillRect(box.x, box.y, box.w, box.h);
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 2.4;
        ctx.setLineDash([6, 4]);
        ctx.strokeRect(box.x, box.y, box.w, box.h);
        ctx.setLineDash([]);

        // Corner handles
        ctx.fillStyle = "#e0f2fe";
        const handles = [
          [box.x - 3, box.y - 3],
          [box.x + box.w - 3, box.y - 3],
          [box.x - 3, box.y + box.h - 3],
          [box.x + box.w - 3, box.y + box.h - 3],
        ];
        for (const [hx, hy] of handles) ctx.fillRect(hx, hy, 6, 6);

        // Chair placement & orientation indicator for selected desk
        if (chairPos) {
          ctx.strokeStyle = "#f5b942";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(chairPos.x, chairPos.y, 13, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
    }

    // 3. Translucent snapped ghost when placing or dragging an item
    const ghost = ov.hoverGhost;
    if (ghost && Number.isFinite(ghost.x) && Number.isFinite(ghost.y)) {
      ctx.globalAlpha = 0.68;
      if (ghost.kind === "desk") {
        const dir = ghost.sitDir || "down";
        const vertical = dir === "left" || dir === "right";
        const w = vertical ? 52 : 124;
        const h = vertical ? 124 : 52;
        let chairX = ghost.x + Math.round(w / 2);
        let chairY = ghost.y - 18;
        if (dir === "up") chairY = ghost.y + h + 22;
        else if (dir === "right") {
          chairX = ghost.x - 20;
          chairY = ghost.y + Math.round(h / 2);
        } else if (dir === "left") {
          chairX = ghost.x + w + 20;
          chairY = ghost.y + Math.round(h / 2);
        }
        const gDesk = {
          id: -1,
          x: ghost.x,
          y: ghost.y,
          w,
          h,
          chairX,
          chairY,
          sitDir: dir,
          mugColor: "#38bdf8",
          hasPlant: false,
        };
        this.drawChair(ctx, gDesk);
        this.drawDesk(ctx, gDesk, false, time);
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 2;
        ctx.strokeRect(ghost.x - 2, ghost.y - 2, w + 4, h + 4);
      } else if (ghost.kind === "plant") {
        this.drawPlant(ctx, ghost.x, ghost.y, ghost.variant || "tall");
        ctx.strokeStyle = "#34d399";
        ctx.lineWidth = 2;
        ctx.strokeRect(ghost.x - 16, ghost.y - 30, 32, 44);
      } else if (ghost.kind === "rug") {
        const rw = ghost.w || 120;
        const rh = ghost.h || 100;
        this.drawDynamicRug(ctx, {
          id: "ghost",
          kind: "rug",
          variant: ghost.variant || "sage",
          x: ghost.x,
          y: ghost.y,
          w: rw,
          h: rh,
        });
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 2;
        ctx.strokeRect(ghost.x - 2, ghost.y - 2, rw + 4, rh + 4);
      } else if (ghost.kind === "furniture") {
        const spec = FURNITURE_SPECS[ghost.variant];
        if (spec) {
          drawFurnitureItem(
            ctx,
            {
              id: "ghost",
              kind: "furniture",
              variant: ghost.variant,
              x: ghost.x,
              y: ghost.y,
              w: spec.w,
              h: spec.h,
            },
            time,
            [],
          );
          ctx.strokeStyle = "#38bdf8";
          ctx.lineWidth = 2;
          ctx.strokeRect(ghost.x - 2, ghost.y - 2, spec.w + 4, spec.h + 4);
        }
      } else if (ghost.kind === "note") {
        this.drawNotePlaque(ctx, {
          text: ghost.text || "TEAM ZONE",
          style: ghost.style || "dark",
          x: ghost.x,
          y: ghost.y,
        });
      }
    }

    ctx.restore();
  },

  // ---- Floating Name Badges, Speech Bubbles & Emotes ----
  drawPlayerOverlays(ctx, p, isLocal, time) {
    const cx = Math.round(p.x);
    const cy = Math.round(p.y);

    // 1. Crisp Name Badge below avatar
    const stateIcon =
      p.state === "working"
        ? "💻 "
        : p.state === "drinking_coffee"
          ? "☕ "
          : "";
    const label = stateIcon + (p.name || "Coworker");
    ctx.font = "bold 11px monospace";
    const tw = ctx.measureText(label).width;
    const bw = Math.max(44, tw + 14);
    const bx = Math.round(cx - bw / 2);
    const by = cy + 7;

    ctx.fillStyle = isLocal
      ? "rgba(30, 64, 130, 0.86)"
      : "rgba(18, 22, 32, 0.78)";
    this.roundRect(ctx, bx, by, bw, 16, 4);
    ctx.fill();
    ctx.strokeStyle = isLocal ? "#60a5fa" : "rgba(255, 255, 255, 0.22)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = isLocal ? "#eff6ff" : "#f8fafc";
    ctx.textAlign = "center";
    ctx.fillText(label, cx, by + 11.5);

    // 2. Floating Emote Badge
    if (p.emote && p.emote.type) {
      const map = { wave: "👋", heart: "❤️", coffee: "☕" };
      const icon = map[p.emote.type] || "✨";
      const bounce = Math.sin(time * 0.012) * 3;
      const ey = cy - 58 + bounce;
      ctx.fillStyle = "rgba(255, 255, 255, 0.94)";
      this.roundRect(ctx, cx - 14, ey - 14, 28, 24, 7);
      ctx.fill();
      ctx.strokeStyle = "#1e293b";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.font = "14px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(icon, cx, ey + 3);
    }

    // 3. Rounded Pixel Speech Bubble (6 seconds, auto-wrapping)
    if (p.chat && p.chat.text) {
      const rem = p.chat.remainingMs != null ? p.chat.remainingMs : 3000;
      const alpha = rem < 500 ? Math.max(0, rem / 500) : 1;
      const lines = this.wrapText(ctx, p.chat.text, 168);

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = "bold 12px monospace";
      let maxW = 46;
      for (const line of lines) {
        maxW = Math.max(maxW, ctx.measureText(line).width);
      }
      const padX = 10;
      const padY = 7;
      const lineH = 15;
      const boxW = Math.round(maxW + padX * 2);
      const boxH = Math.round(lines.length * lineH + padY * 2);
      const bubbleX = Math.max(
        12,
        Math.min(getWorldW() - boxW - 12, Math.round(cx - boxW / 2)),
      );
      const bubbleY = Math.max(
        10,
        Math.round(cy - (p.emote ? 86 : 54) - boxH),
      );

      // Shadow
      ctx.fillStyle = "rgba(15, 23, 42, 0.25)";
      this.roundRect(ctx, bubbleX + 2, bubbleY + 3, boxW, boxH, 7);
      ctx.fill();

      // White pixel speech box
      ctx.fillStyle = "#ffffff";
      this.roundRect(ctx, bubbleX, bubbleY, boxW, boxH, 7);
      ctx.fill();
      ctx.strokeStyle = "#1e293b";
      ctx.lineWidth = 2;
      ctx.stroke();

      // Pointer triangle
      const tipX = Math.max(bubbleX + 10, Math.min(bubbleX + boxW - 10, cx));
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.moveTo(tipX - 5, bubbleY + boxH - 1);
      ctx.lineTo(tipX + 5, bubbleY + boxH - 1);
      ctx.lineTo(tipX, bubbleY + boxH + 6);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#1e293b";
      ctx.beginPath();
      ctx.moveTo(tipX - 5, bubbleY + boxH);
      ctx.lineTo(tipX, bubbleY + boxH + 6);
      ctx.lineTo(tipX + 5, bubbleY + boxH);
      ctx.stroke();

      // Text lines
      ctx.fillStyle = "#0f172a";
      ctx.textAlign = "left";
      for (let i = 0; i < lines.length; i++) {
        ctx.fillText(
          lines[i],
          bubbleX + padX,
          bubbleY + padY + 11 + i * lineH,
        );
      }
      ctx.restore();
    }
  }
};
