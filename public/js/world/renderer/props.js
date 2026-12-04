import { getWorldW, WORLD_H, RUG_THEMES, ZONES, WINDOWS } from "../config.js";
import { lerp, pointInRect } from "../physics.js";

// Dynamic architectural fixtures, rugs, signs, plants, desks & interactive room zones.
export const propMethods = {
  drawDynamicRug(ctx, rug) {
    const theme = RUG_THEMES[rug.variant] || RUG_THEMES.sage;
    this.drawPixelRug(
      ctx,
      rug.x,
      rug.y,
      rug.w,
      rug.h,
      theme.main,
      theme.border,
      theme.accent,
    );
    if (rug.id === "rug_welcome" && rug.w >= 100 && rug.h >= 60) {
      ctx.fillStyle = theme.accent;
      ctx.font = "bold 11px monospace";
      ctx.textAlign = "center";
      ctx.fillText(
        "WELCOME",
        Math.round(rug.x + rug.w / 2),
        Math.round(rug.y + rug.h / 2 + 4),
      );
    }
  },

  drawNotePlaque(ctx, note) {
    const text = String(note.text || "TEAM ZONE").toUpperCase();
    ctx.save();
    ctx.font = "bold 11px monospace";
    const tw = ctx.measureText(text).width;
    const pw = Math.max(82, Math.round(tw + 24));
    const ph = 24;
    const px = Math.round(note.x - pw / 2);
    const py = Math.round(note.y - ph / 2);

    const palettes = {
      dark: {
        bg: "rgba(15, 23, 42, 0.88)",
        border: "#64748b",
        text: "#f1f5f9",
        dot: "#94a3b8",
      },
      amber: {
        bg: "rgba(42, 27, 12, 0.9)",
        border: "#f5b942",
        text: "#fef3c7",
        dot: "#fbbf24",
      },
      cyan: {
        bg: "rgba(10, 32, 46, 0.9)",
        border: "#38bdf8",
        text: "#e0f2fe",
        dot: "#38bdf8",
      },
    };
    const pal = palettes[note.style] || palettes.dark;

    ctx.fillStyle = "rgba(12, 16, 26, 0.28)";
    this.roundRect(ctx, px + 2, py + 3, pw, ph, 5);
    ctx.fill();

    ctx.fillStyle = pal.bg;
    this.roundRect(ctx, px, py, pw, ph, 5);
    ctx.fill();
    ctx.strokeStyle = pal.border;
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Corner architectural rivets
    ctx.fillStyle = pal.dot;
    ctx.fillRect(px + 5, py + Math.round(ph / 2) - 1, 2, 2);
    ctx.fillRect(px + pw - 7, py + Math.round(ph / 2) - 1, 2, 2);

    ctx.fillStyle = pal.text;
    ctx.textAlign = "center";
    ctx.fillText(text, Math.round(note.x), Math.round(py + 15.5));
    ctx.restore();
  },

  drawPlant(ctx, cx, cy, style) {
    ctx.fillStyle = "rgba(20, 14, 10, 0.22)";
    ctx.beginPath();
    ctx.ellipse(cx, cy + 12, 16, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Terracotta pot
    ctx.fillStyle = "#b55d3b";
    ctx.fillRect(cx - 10, cy, 20, 14);
    ctx.fillStyle = "#cc704b";
    ctx.fillRect(cx - 12, cy - 3, 24, 5);
    ctx.fillStyle = "#523624";
    ctx.fillRect(cx - 8, cy - 1, 16, 3);

    // Crisp pixel foliage (tall ficus, round monstera, or desert cactus)
    if (style === "tall") {
      ctx.fillStyle = "#2d6a4f";
      ctx.fillRect(cx - 12, cy - 22, 24, 18);
      ctx.fillRect(cx - 8, cy - 30, 16, 12);
      ctx.fillStyle = "#40916c";
      ctx.fillRect(cx - 14, cy - 16, 12, 10);
      ctx.fillRect(cx + 2, cy - 20, 12, 12);
      ctx.fillStyle = "#74c69d";
      ctx.fillRect(cx - 6, cy - 26, 8, 8);
      ctx.fillRect(cx + 4, cy - 18, 6, 6);
    } else if (style === "cactus") {
      // Ribbed pixel saguaro cactus with twin arms and tiny coral blossom
      ctx.fillStyle = "#2f855a";
      ctx.fillRect(cx - 5, cy - 26, 10, 26);
      ctx.fillRect(cx - 12, cy - 18, 7, 5);
      ctx.fillRect(cx - 12, cy - 24, 5, 8);
      ctx.fillRect(cx + 5, cy - 15, 7, 5);
      ctx.fillRect(cx + 7, cy - 22, 5, 9);
      // Lighter green vertical highlights & spines
      ctx.fillStyle = "#48bb78";
      ctx.fillRect(cx - 2, cy - 25, 3, 23);
      ctx.fillRect(cx - 10, cy - 23, 2, 6);
      ctx.fillRect(cx + 9, cy - 21, 2, 6);
      // Tiny pink/coral blossom atop cactus
      ctx.fillStyle = "#fb7185";
      ctx.fillRect(cx - 3, cy - 30, 6, 4);
      ctx.fillStyle = "#fde047";
      ctx.fillRect(cx - 1, cy - 29, 2, 2);
    } else {
      // Monstera / lush broad-leaf potted plant
      ctx.fillStyle = "#2d6a4f";
      ctx.fillRect(cx - 14, cy - 16, 28, 15);
      ctx.fillStyle = "#40916c";
      ctx.fillRect(cx - 11, cy - 20, 22, 12);
      ctx.fillStyle = "#74c69d";
      ctx.fillRect(cx - 7, cy - 18, 8, 5);
      ctx.fillRect(cx + 2, cy - 14, 7, 4);
      // Leaf split notches
      ctx.fillStyle = "#1b4332";
      ctx.fillRect(cx - 10, cy - 12, 3, 2);
      ctx.fillRect(cx + 7, cy - 11, 3, 2);
    }
  },

  // ---- Dynamic North Windows Sky (Time of Day) ----
  drawWindows(ctx, time, daylight) {
    for (const win of WINDOWS) {
      const y = 18;
      const h = 50;

      // Sky vertical gradient
      const grad = ctx.createLinearGradient(0, y, 0, y + h);
      grad.addColorStop(0, daylight.skyTop);
      grad.addColorStop(1, daylight.skyBottom);
      ctx.fillStyle = grad;
      ctx.fillRect(win.x, y, win.w, h);

      // Distant pixel city skyline silhouette at bottom of window
      ctx.fillStyle =
        daylight.phase === "night" ? "#131b33" : "rgba(55, 72, 102, 0.35)";
      for (let bx = win.x + 6; bx < win.x + win.w - 14; bx += 22) {
        const bh = 12 + (((bx * 17) >>> 0) % 18);
        ctx.fillRect(bx, y + h - bh, 16, bh);
        // Warm tiny city building windows at night / evening
        if (daylight.stars > 0) {
          ctx.fillStyle = "rgba(255, 224, 130, 0.75)";
          for (let wy = y + h - bh + 4; wy < y + h - 4; wy += 6) {
            if ((bx + wy) % 3 !== 0) ctx.fillRect(bx + 3, wy, 3, 3);
            if ((bx + wy) % 2 === 0) ctx.fillRect(bx + 10, wy, 3, 3);
          }
          ctx.fillStyle =
            daylight.phase === "night"
              ? "#131b33"
              : "rgba(55, 72, 102, 0.35)";
        }
      }

      // Drifting pixel clouds (day/sunset) or twinkling stars & moon (night)
      if (daylight.stars > 0.5) {
        for (const st of this.stars) {
          if (st.x >= win.x + 4 && st.x <= win.x + win.w - 4) {
            const twinkle = 0.45 + 0.55 * Math.sin(time * 0.004 + st.phase);
            ctx.fillStyle = `rgba(255, 250, 220, ${twinkle.toFixed(2)})`;
            ctx.fillRect(st.x, st.y, 2, 2);
          }
        }
        // Crescent moon in middle window
        if (win.x === 620) {
          ctx.fillStyle = "#fff3bf";
          ctx.fillRect(win.x + 148, y + 8, 12, 12);
          ctx.fillStyle = daylight.skyTop;
          ctx.fillRect(win.x + 152, y + 6, 10, 10);
        }
      } else {
        // Drifting clouds
        const drift = ((time * 0.008) % (win.w + 48)) - 40;
        const cx = win.x + drift;
        ctx.save();
        ctx.beginPath();
        ctx.rect(win.x, y, win.w, h);
        ctx.clip();
        ctx.fillStyle =
          daylight.phase === "evening"
            ? "rgba(255, 214, 175, 0.75)"
            : "rgba(255, 255, 255, 0.78)";
        ctx.fillRect(Math.round(cx), y + 10, 32, 8);
        ctx.fillRect(Math.round(cx + 6), y + 6, 18, 6);
        const cx2 = win.x + ((drift + win.w * 0.55) % (win.w + 48)) - 40;
        ctx.fillRect(Math.round(cx2), y + 20, 26, 7);
        ctx.fillRect(Math.round(cx2 + 5), y + 17, 14, 5);
        ctx.restore();
      }

      // Crisp Window Frame & Mullions
      ctx.strokeStyle = "#5c493e";
      ctx.lineWidth = 4;
      ctx.strokeRect(win.x, y, win.w, h);
      ctx.fillStyle = "#5c493e";
      ctx.fillRect(win.x + Math.floor(win.w / 2) - 2, y, 4, h);
      // Glass sheen
      ctx.fillStyle = "rgba(255,255,255,0.18)";
      ctx.fillRect(win.x + 8, y + 4, 14, h - 8);
      // Sill
      ctx.fillStyle = "#c4a684";
      ctx.fillRect(win.x - 4, y + h, win.w + 8, 5);
    }
  },

  // ---- Entrance Elevator (Sliding Steel Doors) ----
  drawElevator(ctx, dt, isOpen, time) {
    const target = isOpen ? 1 : 0;
    this.elevatorOpenRatio +=
      (target - this.elevatorOpenRatio) * Math.min(1, dt * 6.5);

    const x = 18;
    const y = 374;
    const w = 104;
    const h = 132;

    // Elevator warm carpeted cab interior
    ctx.fillStyle = "#3f352f";
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = "#e9d8a6";
    ctx.fillRect(x + 8, y + 12, w - 16, h - 24);
    // Warm interior glow when open
    if (this.elevatorOpenRatio > 0.05) {
      ctx.fillStyle = `rgba(255, 241, 184, ${(this.elevatorOpenRatio * 0.35).toFixed(2)})`;
      ctx.fillRect(x + w - 4, y + 10, 50, h - 20);
    }

    // Sliding twin metallic steel doors on right side (slide apart vertically!)
    const doorHalfH = 54;
    const slideOffset = Math.round(this.elevatorOpenRatio * 44);
    // Upper door leaf
    ctx.fillStyle = "#9aa5b4";
    ctx.fillRect(
      x + w - 16,
      y + 12 - slideOffset * 0.25,
      16,
      Math.max(8, doorHalfH - slideOffset),
    );
    ctx.fillStyle = "#cbd5e1";
    ctx.fillRect(
      x + w - 13,
      y + 14 - slideOffset * 0.25,
      4,
      Math.max(4, doorHalfH - slideOffset - 4),
    );
    // Lower door leaf
    const lowerH = Math.max(8, doorHalfH - slideOffset);
    ctx.fillStyle = "#9aa5b4";
    ctx.fillRect(
      x + w - 16,
      y + h - 12 - lowerH + slideOffset * 0.25,
      16,
      lowerH,
    );
    ctx.fillStyle = "#cbd5e1";
    ctx.fillRect(
      x + w - 13,
      y + h - 10 - lowerH + slideOffset * 0.25,
      4,
      Math.max(4, lowerH - 4),
    );

    // Elevator floor indicator header above cab
    ctx.fillStyle = "#1e242e";
    ctx.fillRect(36, 352, 68, 18);
    ctx.fillStyle = isOpen ? "#51cf66" : "#ffd43b";
    ctx.font = "bold 11px monospace";
    ctx.textAlign = "center";
    ctx.fillText(isOpen ? "▲ F12" : "• F12", 70, 365);

    // Call button LED beside door
    ctx.fillStyle = "#2d3748";
    ctx.fillRect(126, 492, 10, 16);
    ctx.fillStyle =
      isOpen || Math.sin(time * 0.005) > 0.3 ? "#51cf66" : "#f59f00";
    ctx.fillRect(129, 496, 4, 4);
  },

  // ---- Breakroom Espresso Machine ----
  drawEspressoMachine(ctx, time) {
    const x = 1214;
    const y = 96;
    // Red/Chrome retro commercial espresso bar
    ctx.fillStyle = "#b91c1c";
    ctx.fillRect(x, y, 68, 42);
    ctx.fillStyle = "#dc2626";
    ctx.fillRect(x + 4, y + 2, 60, 16);
    ctx.fillStyle = "#e2e8f0";
    ctx.fillRect(x + 6, y + 18, 56, 20);
    // Twin group heads
    ctx.fillStyle = "#334155";
    ctx.fillRect(x + 14, y + 20, 14, 8);
    ctx.fillRect(x + 40, y + 20, 14, 8);
    // Waiting cups underneath
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(x + 17, y + 30, 8, 7);
    ctx.fillRect(x + 43, y + 30, 8, 7);
    // Dripping espresso stream
    ctx.fillStyle = "#5c3317";
    ctx.fillRect(x + 20, y + 28, 2, 3);
    // Blinking ready LED
    ctx.fillStyle = Math.floor(time / 500) % 2 === 0 ? "#4ade80" : "#16a34a";
    ctx.fillRect(x + 56, y + 7, 5, 5);
  },

  // ---- Glass Meeting Room Whiteboard (Dynamic Diagrams when 2+ Players!) ----
  drawWhiteboard(ctx, dt, meetingActive, time) {
    const target = meetingActive ? 1 : 0;
    this.whiteboardProgress +=
      (target - this.whiteboardProgress) * Math.min(1, dt * 3.5);

    const x = 1218;
    const y = 486;
    const w = 274;
    const h = 50;

    // Board aluminum frame
    ctx.fillStyle = "#475569";
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(x + 4, y + 4, w - 8, h - 10);
    // Marker tray
    ctx.fillStyle = "#94a3b8";
    ctx.fillRect(x + 30, y + h - 5, w - 60, 4);
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(x + 46, y + h - 6, 12, 3);
    ctx.fillStyle = "#3b82f6";
    ctx.fillRect(x + 64, y + h - 6, 12, 3);
    ctx.fillStyle = "#22c55e";
    ctx.fillRect(x + 82, y + h - 6, 12, 3);

    if (this.whiteboardProgress < 0.06) {
      // Subtle idle doodle when room has <2 people
      ctx.fillStyle = "rgba(100, 116, 139, 0.35)";
      ctx.font = "bold 10px monospace";
      ctx.textAlign = "left";
      ctx.fillText("MEETING BOARD • WALK IN WITH 2+ TO SYNC", x + 16, y + 27);
      return;
    }

    // Animated pixel architecture diagrams when 2+ players are inside!
    ctx.save();
    ctx.globalAlpha = Math.min(1, this.whiteboardProgress);

    // 1. Flowchart boxes + arrows (Left side)
    ctx.fillStyle = "#3b82f6";
    ctx.fillRect(x + 14, y + 10, 28, 12);
    ctx.fillStyle = "#8b5cf6";
    ctx.fillRect(x + 56, y + 10, 28, 12);
    ctx.fillStyle = "#10b981";
    ctx.fillRect(x + 36, y + 28, 32, 11);
    // Connectors
    ctx.fillStyle = "#334155";
    ctx.fillRect(x + 42, y + 15, 14, 2);
    ctx.fillRect(x + 68, y + 22, 2, 11);
    ctx.fillRect(x + 26, y + 22, 2, 11);
    ctx.fillRect(x + 26, y + 32, 10, 2);

    // 2. Live Ascending Bar Chart (Center)
    const bars = [12, 18, 15, 24, 29];
    const barCols = ["#f59e0b", "#fb923c", "#38bdf8", "#4ade80", "#22c55e"];
    for (let i = 0; i < bars.length; i++) {
      const pulse = Math.round(Math.sin(time * 0.005 + i) * 2);
      const bh = Math.max(
        6,
        Math.round((bars[i] + pulse) * this.whiteboardProgress),
      );
      ctx.fillStyle = barCols[i];
      ctx.fillRect(x + 114 + i * 13, y + 40 - bh, 9, bh);
    }
    ctx.fillStyle = "#64748b";
    ctx.fillRect(x + 110, y + 40, 70, 2);

    // 3. Sprint Sticky Notes + Live Indicator (Right)
    ctx.fillStyle = "#fde047";
    ctx.fillRect(x + 196, y + 10, 14, 12);
    ctx.fillStyle = "#fca5a5";
    ctx.fillRect(x + 214, y + 10, 14, 12);
    ctx.fillStyle = "#86efac";
    ctx.fillRect(x + 196, y + 25, 14, 12);
    ctx.fillStyle = "#93c5fd";
    ctx.fillRect(x + 214, y + 25, 14, 12);

    // Pulsing LIVE badge
    if (Math.floor(time / 450) % 2 === 0) {
      ctx.fillStyle = "#22c55e";
      ctx.fillRect(x + 240, y + 12, 22, 10);
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 8px monospace";
      ctx.textAlign = "center";
      ctx.fillText("SYNC", x + 251, y + 20);
    }

    ctx.restore();
  },

  // ---- Ping-Pong Rally & Retro Arcade Cabinets ----
  drawArcadeAndPingPong(ctx, players, time) {
    // Check if anyone is near Ping-Pong table
    let playingPingPong = false;
    for (const p of players) {
      if (pointInRect(p.x, p.y, ZONES.pingPongNear)) {
        playingPingPong = true;
        break;
      }
    }

    // Ping-Pong Ball
    if (playingPingPong) {
      const rally = (time * 0.0048) % 2;
      const t = rally <= 1 ? rally : 2 - rally;
      const bx = lerp(96, 204, t);
      const by = 668 + Math.sin(time * 0.009) * 18;
      const bounce = Math.abs(Math.sin(t * Math.PI * 2)) * 10;
      ctx.fillStyle = "rgba(0,0,0,0.28)";
      ctx.fillRect(Math.round(bx), Math.round(by + 3), 5, 3);
      ctx.fillStyle = "#fffbeb";
      ctx.fillRect(Math.round(bx), Math.round(by - bounce), 5, 5);
    } else {
      ctx.fillStyle = "#fffbeb";
      ctx.fillRect(128, 658, 5, 5);
    }

    // Arcade Cabinet 1 (Vertical along left wall: 34..78, 746..838)
    this.drawArcadeCabinet(
      ctx,
      34,
      746,
      44,
      92,
      "#7c3aed",
      "#38bdf8",
      time,
      0,
    );
    // Arcade Cabinet 2 (Bottom-left facing up: 94..154, 804..858)
    this.drawArcadeCabinet(
      ctx,
      94,
      804,
      60,
      54,
      "#db2777",
      "#facc15",
      time,
      1,
    );
  },

  drawArcadeCabinet(ctx, x, y, w, h, bodyCol, accentCol, time, variant) {
    this.drawShadowRect(ctx, x, y, w, h);
    ctx.fillStyle = "#1e1b2e";
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = bodyCol;
    ctx.fillRect(x + 3, y + 3, w - 6, h - 6);
    // Glowing CRT Screen
    const sx = x + 8;
    const sy = y + 10;
    const sw = w - 16;
    const sh = Math.min(28, h - 24);
    ctx.fillStyle = "#090d16";
    ctx.fillRect(sx, sy, sw, sh);

    // Animated pixel mini-game inside CRT!
    const frame = Math.floor(time / 240);
    if (variant === 0) {
      // Tiny space invaders marching
      const ox = (frame % 4) * 2;
      ctx.fillStyle = "#4ade80";
      ctx.fillRect(sx + 4 + ox, sy + 5, 4, 3);
      ctx.fillRect(sx + 12 + ox, sy + 5, 4, 3);
      ctx.fillStyle = "#f472b6";
      ctx.fillRect(sx + 8 + ox, sy + 11, 4, 3);
      ctx.fillStyle = accentCol;
      ctx.fillRect(sx + Math.floor(sw / 2) - 3, sy + sh - 5, 6, 3);
    } else {
      // Pixel Pac-Man chomping pellets
      const px = sx + 4 + ((frame * 4) % Math.max(8, sw - 12));
      ctx.fillStyle = "#facc15";
      ctx.fillRect(px, sy + 10, 6, 6);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(sx + sw - 12, sy + 12, 2, 2);
      ctx.fillRect(sx + sw - 6, sy + 12, 2, 2);
    }

    // Joysticks & neon buttons
    ctx.fillStyle = "#334155";
    ctx.fillRect(x + 6, y + h - 12, w - 12, 8);
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(x + 10, y + h - 10, 4, 4);
    ctx.fillStyle = "#22c55e";
    ctx.fillRect(x + 18, y + h - 10, 4, 4);
    ctx.fillStyle = accentCol;
    ctx.fillRect(x + 6, y + 4, w - 12, 3);
  },

  // ---- Glass Meeting Room Translucent Walls ----
  drawGlassWalls(ctx, meetingActive) {
    // Top horizontal glass wall (1110..1576, 472..486)
    ctx.fillStyle = "rgba(147, 224, 248, 0.34)";
    ctx.fillRect(1110, 472, 466, 14);
    ctx.fillStyle = "#334155";
    ctx.fillRect(1110, 472, 466, 3);
    ctx.fillRect(1110, 483, 466, 3);
    for (let gx = 1110; gx <= 1570; gx += 76) {
      ctx.fillRect(gx, 472, 4, 14);
    }

    // Left glass wall (upper 472..614 & lower 734..876, leaving 614..734 open doorway!)
    const drawVertGlass = (gy, gh) => {
      ctx.fillStyle = "rgba(147, 224, 248, 0.34)";
      ctx.fillRect(1110, gy, 14, gh);
      ctx.fillStyle = "#334155";
      ctx.fillRect(1110, gy, 3, gh);
      ctx.fillRect(1121, gy, 3, gh);
      // Glass specular sheen
      ctx.fillStyle = "rgba(255, 255, 255, 0.36)";
      ctx.fillRect(1114, gy + 10, 3, gh - 20);
    };
    drawVertGlass(472, 142);
    drawVertGlass(734, 142);

    // Doorway threshold & meeting status LED
    ctx.fillStyle = "#64748b";
    ctx.fillRect(1114, 614, 6, 120);
    ctx.fillStyle = meetingActive ? "#22c55e" : "#94a3b8";
    ctx.fillRect(1108, 602, 10, 8);
  },

  // ---- Desk & Ergonomic Chair Renderers (4 Orientations, Depth-Sorted!) ----
  drawChair(ctx, desk) {
    const cx = desk.chairX;
    const cy = desk.chairY;
    const dir = desk.sitDir || "down";
    const vertical = dir === "left" || dir === "right";

    ctx.fillStyle = "rgba(24, 18, 14, 0.2)";
    ctx.beginPath();
    ctx.ellipse(
      cx,
      cy + 4,
      vertical ? 11 : 14,
      vertical ? 10 : 7,
      0,
      0,
      Math.PI * 2,
    );
    ctx.fill();

    if (vertical) {
      // Side-facing ergonomic swivel chair
      ctx.fillStyle = "#2d3748";
      ctx.fillRect(cx - 8, cy - 12, 16, 24);
      ctx.fillStyle = "#4a5568";
      ctx.fillRect(cx - 6, cy - 10, 12, 20);
      ctx.fillStyle = "#1e293b";
      if (dir === "right") {
        ctx.fillRect(cx - 11, cy - 12, 5, 24);
      } else {
        ctx.fillRect(cx + 6, cy - 12, 5, 24);
      }
    } else {
      // North / South facing ergonomic swivel chair
      ctx.fillStyle = "#2d3748";
      ctx.fillRect(cx - 12, cy - 8, 24, 16);
      ctx.fillStyle = "#4a5568";
      ctx.fillRect(cx - 10, cy - 6, 20, 12);
      ctx.fillStyle = "#1e293b";
      if (dir === "down") {
        ctx.fillRect(cx - 12, cy - 11, 24, 5);
      } else {
        ctx.fillRect(cx - 12, cy + 5, 24, 5);
      }
    }
  },

  drawDesk(ctx, desk, isOccupied, time) {
    const { x, y, w, h } = desk;
    const sitDir = desk.sitDir || "down";
    const vertical = sitDir === "left" || sitDir === "right";

    // Ground shadow
    ctx.fillStyle = "rgba(30, 18, 10, 0.2)";
    ctx.fillRect(x + 3, y + 5, w, h);

    // Warm oak desktop
    ctx.fillStyle = "#7c5334";
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = "#d9b084";
    ctx.fillRect(x + 3, y + 3, w - 6, h - 8);
    ctx.fillStyle = "#c49668";
    ctx.fillRect(x + 3, y + h - 8, w - 6, 4);

    if (vertical) {
      // Vertical Desk (left / right facing)
      const chairOnLeft = sitDir === "right";
      // Subtle acoustic edge spine on monitor side
      ctx.fillStyle = "#5f6f82";
      ctx.fillRect(chairOnLeft ? x + w - 4 : x, y, 4, h);
      ctx.fillStyle = "#8fa3b8";
      ctx.fillRect(chairOnLeft ? x + w - 3 : x + 1, y + 2, 2, h - 4);

      // Keyboard & Mouse on seated side
      const kbX = chairOnLeft ? x + 8 : x + w - 16;
      ctx.fillStyle = "#2d3748";
      ctx.fillRect(kbX, y + 42, 8, 34);
      ctx.fillStyle = "#cbd5e1";
      ctx.fillRect(kbX + 2, y + 44, 4, 30);
      ctx.fillStyle = "#334155";
      ctx.fillRect(kbX + 1, y + 82, 7, 6);

      // Personal Coffee Mug & Mini Desk Succulent
      ctx.fillStyle = desk.mugColor || "#e05a4f";
      ctx.fillRect(chairOnLeft ? x + 10 : x + w - 19, y + 12, 8, 9);
      ctx.fillStyle = "#5c3317";
      ctx.fillRect(chairOnLeft ? x + 12 : x + w - 17, y + 14, 4, 4);
      if (desk.hasPlant) {
        ctx.fillStyle = "#c26a4a";
        ctx.fillRect(chairOnLeft ? x + 10 : x + w - 20, y + h - 22, 9, 8);
        ctx.fillStyle = "#40916c";
        ctx.fillRect(chairOnLeft ? x + 9 : x + w - 21, y + h - 27, 11, 6);
      }

      // Vertical Dual Monitors
      const monX = chairOnLeft ? x + 24 : x + 8;
      const monYs = [y + 24, y + 64];
      for (let m = 0; m < 2; m++) {
        const my = monYs[m];
        ctx.fillStyle = "#334155";
        ctx.fillRect(chairOnLeft ? monX + 14 : monX - 2, my + 14, 4, 8);
        ctx.fillStyle = "#1e293b";
        ctx.fillRect(monX, my, 17, 36);
        if (isOccupied) {
          ctx.fillStyle = m === 0 ? "#0f2942" : "#132a2e";
          ctx.fillRect(monX + 2, my + 2, 13, 32);
          const scroll = Math.floor(time / 180 + desk.id + m) % 4;
          const lineCols =
            m === 0
              ? ["#38bdf8", "#4ade80", "#facc15", "#c084fc"]
              : ["#2dd4bf", "#60a5fa", "#f472b6", "#a3e635"];
          for (let ln = 0; ln < 4; ln++) {
            const lh = 10 + (((ln + scroll + m * 2) * 7) % 16);
            ctx.fillStyle = lineCols[(ln + scroll) % lineCols.length];
            ctx.fillRect(monX + 4 + ln * 3, my + 4, 2, lh);
          }
          ctx.fillStyle = "rgba(96, 200, 255, 0.16)";
          ctx.fillRect(chairOnLeft ? monX - 10 : monX + 16, my - 2, 11, 40);
        } else {
          ctx.fillStyle = "#162032";
          ctx.fillRect(monX + 2, my + 2, 13, 32);
          ctx.fillStyle = "#2b4060";
          ctx.fillRect(monX + 5, my + 6, 2, 14);
          ctx.fillRect(monX + 9, my + 6, 2, 9);
          ctx.fillStyle = "#38bdf8";
          ctx.fillRect(monX + 13, my + 31, 2, 2);
        }
      }
      return;
    }

    // Horizontal Desk (down / up facing)
    if (sitDir === "down") {
      ctx.fillStyle = "#5f6f82";
      ctx.fillRect(x, y + h - 3, w, 6);
      ctx.fillStyle = "#8fa3b8";
      ctx.fillRect(x + 2, y + h - 2, w - 4, 2);
    }

    // Keyboard & Mouse
    const kbY = sitDir === "down" ? y + 10 : y + h - 18;
    ctx.fillStyle = "#2d3748";
    ctx.fillRect(x + 42, kbY, 34, 8);
    ctx.fillStyle = "#cbd5e1";
    ctx.fillRect(x + 44, kbY + 2, 30, 4);
    // Mouse
    ctx.fillStyle = "#334155";
    ctx.fillRect(x + 82, kbY + 1, 6, 7);

    // Personal Coffee Mug & Mini Desk Succulent
    ctx.fillStyle = desk.mugColor || "#e05a4f";
    ctx.fillRect(x + 12, sitDir === "down" ? y + 12 : y + 28, 8, 9);
    ctx.fillStyle = "#5c3317";
    ctx.fillRect(x + 14, sitDir === "down" ? y + 14 : y + 30, 4, 4);
    if (desk.hasPlant) {
      ctx.fillStyle = "#c26a4a";
      ctx.fillRect(x + w - 20, sitDir === "down" ? y + 12 : y + 28, 9, 8);
      ctx.fillStyle = "#40916c";
      ctx.fillRect(x + w - 21, sitDir === "down" ? y + 7 : y + 23, 11, 6);
    }

    // Dual Monitors!
    const monY = sitDir === "down" ? y + 26 : y + 6;
    const monPositions = [x + 24, x + 64];
    for (let m = 0; m < 2; m++) {
      const mx = monPositions[m];
      // Stand
      ctx.fillStyle = "#334155";
      ctx.fillRect(mx + 14, sitDir === "down" ? monY + 14 : monY + 15, 8, 4);
      // Bezel
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(mx, monY, 36, 17);

      if (isOccupied) {
        // Bright active coding / analytics glow!
        ctx.fillStyle = m === 0 ? "#0f2942" : "#132a2e";
        ctx.fillRect(mx + 2, monY + 2, 32, 13);

        const scroll = Math.floor(time / 180 + desk.id + m) % 4;
        const lineCols =
          m === 0
            ? ["#38bdf8", "#4ade80", "#facc15", "#c084fc"]
            : ["#2dd4bf", "#60a5fa", "#f472b6", "#a3e635"];
        for (let ln = 0; ln < 4; ln++) {
          const lw = 10 + (((ln + scroll + m * 2) * 7) % 18);
          ctx.fillStyle = lineCols[(ln + scroll) % lineCols.length];
          ctx.fillRect(mx + 4, monY + 4 + ln * 3, lw, 2);
        }

        // Subtle monitor glow cast onto desk surface
        ctx.fillStyle = "rgba(96, 200, 255, 0.16)";
        ctx.fillRect(
          mx - 4,
          sitDir === "down" ? monY - 10 : monY + 16,
          44,
          12,
        );
      } else {
        // Calm dim screensaver
        ctx.fillStyle = "#162032";
        ctx.fillRect(mx + 2, monY + 2, 32, 13);
        ctx.fillStyle = "#2b4060";
        ctx.fillRect(mx + 5, monY + 6, 14, 2);
        ctx.fillRect(mx + 5, monY + 10, 9, 2);
        // Standby amber/blue LED
        ctx.fillStyle = "#38bdf8";
        ctx.fillRect(mx + 31, monY + 14, 2, 2);
      }
    }
  },

  // Crisp real teammate desk nameplate plaque (drawn above lighting for high readability on /play and /tv)
  drawDeskNameplate(ctx, desk) {
    if (!desk.label || !desk.label.trim()) return;
    const text = desk.label.trim();
    ctx.save();
    ctx.font = "bold 10px monospace";
    const tw = ctx.measureText(text).width;
    const bw = Math.max(38, Math.round(tw + 14));
    const bh = 15;
    const cx = Math.round(desk.x + desk.w / 2);
    // Place cleanly on the opposite edge from the chair so it never hides seated players
    let bx = Math.round(cx - bw / 2);
    let by = Math.round(desk.y + desk.h - bh + 4);
    if (desk.sitDir === "up") {
      by = Math.round(desk.y - 5);
    } else if (desk.sitDir === "left" || desk.sitDir === "right") {
      by = Math.round(desk.y - 7);
    }
    bx = Math.max(26, Math.min(getWorldW() - bw - 26, bx));
    by = Math.max(92, Math.min(WORLD_H - bh - 26, by));

    ctx.fillStyle = "rgba(13, 18, 30, 0.9)";
    this.roundRect(ctx, bx, by, bw, bh, 4);
    ctx.fill();
    ctx.strokeStyle = "#f5b942";
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.fillStyle = "#fef3c7";
    ctx.textAlign = "center";
    ctx.fillText(text, Math.round(bx + bw / 2), by + 11);
    ctx.restore();
  }
};
