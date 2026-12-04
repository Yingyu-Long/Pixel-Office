// Procedural 16-bit wings, back-layer orbitals & front accessories (43 styles).
function drawWingLayer(px, acc, dir, torsoY, isMoving, time) {
  if (acc === "butterfly_wings") {
    // Morpho Fairy Wings: oscillating wing width for smooth 3-stage flap cycle
    const wingW = Math.max(
      2,
      Math.round(4 + Math.sin(time * (isMoving ? 0.024 : 0.013)) * 2.5),
    );
    if (dir === "left" || dir === "right") {
      const backDir = dir === "right" ? -1 : 1;
      const bx = backDir < 0 ? -4 - wingW : 4;
      px(bx - 0.5, torsoY - 2.4, wingW + 1, 7.6, "#0f172a");
      px(bx, torsoY - 1.8, wingW, 4, "#0ea5e9");
      px(bx + 0.5, torsoY + 2.2, Math.max(1.5, wingW - 1), 2.5, "#8b5cf6");
      px(bx + (backDir < 0 ? 0.4 : wingW - 1.4), torsoY - 1.3, 1, 1, "#ffffff");
    } else {
      // Twin symmetrical morpho wings
      px(-5.2 - wingW, torsoY - 2.4, wingW + 0.8, 7.8, "#0f172a");
      px(4.4, torsoY - 2.4, wingW + 0.8, 7.8, "#0f172a");
      px(-4.8 - wingW, torsoY - 1.8, wingW, 4, "#0ea5e9");
      px(4.8, torsoY - 1.8, wingW, 4, "#0ea5e9");
      px(-4.4 - wingW * 0.8, torsoY + 2.2, Math.max(1.5, wingW * 0.8), 2.6, "#8b5cf6");
      px(4.8, torsoY + 2.2, Math.max(1.5, wingW * 0.8), 2.6, "#8b5cf6");
      // White corner wing dots
      px(-4.4 - wingW, torsoY - 1.4, 1.1, 1.1, "#ffffff");
      px(3.3 + wingW, torsoY - 1.4, 1.1, 1.1, "#ffffff");
    }
  } else if (acc === "angel_wings") {
    // Seraphim Feather Wings: crisp layered white feathers with gentle bob & flap
    const bobY = Math.sin(time * 0.006) * 1.2;
    const flap = Math.sin(time * 0.011) * 1.6;
    const wy = torsoY - 2.6 + bobY;
    if (dir === "left" || dir === "right") {
      const bx = dir === "right" ? -10 - flap * 0.6 : 4;
      px(bx, wy, 6 + flap * 0.6, 4.4, "#ffffff");
      px(bx + (dir === "right" ? 0.5 : 1), wy + 4.2, 4.5, 2.2, "#cbd5e1");
      px(bx + (dir === "right" ? 1.5 : 1.5), wy + 6, 3, 1.4, "#e2e8f0");
    } else {
      const span = 5.4 + flap;
      // Left feathered wing
      px(-4.6 - span, wy, span, 3.6, "#ffffff");
      px(-4.6 - span * 0.85, wy + 3.4, span * 0.85, 2.2, "#e2e8f0");
      px(-4.6 - span * 0.65, wy + 5.4, span * 0.65, 1.8, "#cbd5e1");
      // Right feathered wing
      px(4.6, wy, span, 3.6, "#ffffff");
      px(4.6, wy + 3.4, span * 0.85, 2.2, "#e2e8f0");
      px(4.6, wy + 5.4, span * 0.65, 1.8, "#cbd5e1");
    }
  } else if (acc === "cyber_wings") {
    // Hard-Light Neon Wings: 6 detached floating diagonal cyan energy blades
    const alpha = 0.65 + 0.35 * Math.sin(time * 0.007);
    const outer = `rgba(34, 211, 238, ${alpha.toFixed(2)})`;
    const core = `rgba(224, 242, 254, ${Math.min(1, alpha + 0.15).toFixed(2)})`;
    for (let i = 0; i < 3; i++) {
      const hover = Math.sin(time * 0.009 + i * 0.6) * 1.5;
      const by = torsoY - 2.8 + i * 2.5 + hover;
      const len = 5.4 - i * 0.9;
      if (dir === "left" || dir === "right") {
        const sx = dir === "right" ? -5.5 - len - i * 0.4 : 5.5 + i * 0.4;
        px(sx, by, len, 1.5, outer);
        px(sx + 0.7, by + 0.35, len - 1.4, 0.7, core);
      } else {
        // Left 3 blades
        const lx = -5.6 - len - (2 - i) * 0.6;
        px(lx, by, len, 1.5, outer);
        px(lx + 0.7, by + 0.35, len - 1.4, 0.7, core);
        // Right 3 blades
        const rx = 5.6 + (2 - i) * 0.6;
        px(rx, by, len, 1.5, outer);
        px(rx + 0.7, by + 0.35, len - 1.4, 0.7, core);
      }
    }
  }
}

// Back accessory layer drawn behind head (orbit_planet, floating_candles back arc, headband tails)
function drawAccessoryBack(px, acc, dir, headY, time) {
  if (acc === "orbit_planet") {
    const ang = time * 0.0032;
    if (Math.sin(ang) < 0) {
      const ox = Math.cos(ang) * 9.5;
      const oy = headY + 1.8 + Math.sin(ang) * 3.4;
      px(ox - 2.6, oy - 0.5, 5.2, 1, "#fde047");
      px(ox - 1.5, oy - 1.5, 3, 3, "#38bdf8");
      px(ox - 1, oy - 1, 1.2, 1, "#bae6fd");
    }
  } else if (acc === "floating_candles") {
    for (let i = 0; i < 3; i++) {
      const ang = time * 0.0022 + (i * Math.PI * 2) / 3;
      if (Math.sin(ang) < 0) {
        const cx = Math.cos(ang) * 8.4;
        const cy = headY - 4.2 + Math.sin(ang) * 2.4;
        const flick = Math.floor(time / 110 + i) % 2 === 0;
        px(cx - 0.9, cy, 1.8, 3.2, "#f8fafc");
        px(cx - 0.6, cy - 1.6, 1.2, 1.6, flick ? "#facc15" : "#f97316");
        px(cx - 0.3, cy - 1.2, 0.6, 0.8, "#ffffff");
      }
    }
  } else if (acc === "headband" && dir === "down") {
    const fl = Math.sin(time * 0.01) * 0.7;
    px(5, headY + 1.8, 2.4, 1.2, "#b91c1c");
    px(6.2 + fl, headY + 2.8, 1.8, 2, "#dc2626");
  }
}

// Front accessory layer (12 existing + 22 new = 34 non-'none' accessories)
function drawAccessory(px, acc, dir, headY, time) {
  if (!acc || acc === "none") return;

  if (acc === "glasses") {
    if (dir === "down") {
      px(-4.2, headY + 3.4, 3.6, 3.2, "#222630");
      px(0.6, headY + 3.4, 3.6, 3.2, "#222630");
      px(-0.8, headY + 4.4, 1.6, 1, "#222630");
      px(-3.5, headY + 4, 2.2, 2, "rgba(180, 232, 255, 0.55)");
      px(1.3, headY + 4, 2.2, 2, "rgba(180, 232, 255, 0.55)");
      px(-3.3, headY + 4.1, 0.9, 0.8, "#ffffff");
      px(1.5, headY + 4.1, 0.9, 0.8, "#ffffff");
    } else if (dir === "left") {
      px(-5, headY + 3.5, 3.4, 3, "#222630");
      px(-4.3, headY + 4.1, 2, 1.8, "rgba(180, 232, 255, 0.55)");
      px(-1.6, headY + 4.3, 3, 0.9, "#222630");
    } else if (dir === "right") {
      px(1.6, headY + 3.5, 3.4, 3, "#222630");
      px(2.3, headY + 4.1, 2, 1.8, "rgba(180, 232, 255, 0.55)");
      px(-1.4, headY + 4.3, 3, 0.9, "#222630");
    }
  } else if (acc === "sunglasses") {
    if (dir === "down") {
      px(-4.6, headY + 3.4, 4.1, 3.1, "#0f172a");
      px(0.5, headY + 3.4, 4.1, 3.1, "#0f172a");
      px(-0.6, headY + 4.1, 1.2, 1, "#0f172a");
      px(-3.9, headY + 3.9, 1.4, 0.8, "#38bdf8");
      px(-3.1, headY + 4.7, 0.9, 0.7, "#ffffff");
      px(1.2, headY + 3.9, 1.4, 0.8, "#38bdf8");
      px(2, headY + 4.7, 0.9, 0.7, "#ffffff");
    } else if (dir === "left") {
      px(-5.2, headY + 3.4, 3.8, 3, "#0f172a");
      px(-4.5, headY + 4, 1.3, 0.9, "#38bdf8");
      px(-1.4, headY + 4.1, 3.2, 1, "#0f172a");
    } else if (dir === "right") {
      px(1.4, headY + 3.4, 3.8, 3, "#0f172a");
      px(2.3, headY + 4, 1.3, 0.9, "#38bdf8");
      px(-1.8, headY + 4.1, 3.2, 1, "#0f172a");
    }
  } else if (acc === "headphones") {
    px(-6, headY - 2.6, 12, 1.6, "#2d3748");
    px(-4.5, headY - 3.2, 9, 1.2, "#4a5568");
    if (dir === "down" || dir === "up") {
      px(-6.8, headY + 2, 2, 4.5, "#2d3748");
      px(4.8, headY + 2, 2, 4.5, "#2d3748");
      px(-6.5, headY + 3, 1.2, 2.5, "#38d9a9");
      px(5.3, headY + 3, 1.2, 2.5, "#38d9a9");
    } else {
      px(-1.5, headY + 2, 3.2, 4.4, "#2d3748");
      px(-0.8, headY + 2.8, 1.8, 2.8, "#38d9a9");
    }
  } else if (acc === "cat_ears") {
    px(-5, headY - 2, 10, 1, "#26232a");
    px(-5.5, headY - 4.8, 3.2, 3, "#26232a");
    px(-4.8, headY - 5.6, 1.8, 1.2, "#26232a");
    px(-4.7, headY - 4, 1.6, 1.8, "#f79cb4");
    px(2.3, headY - 4.8, 3.2, 3, "#26232a");
    px(3, headY - 5.6, 1.8, 1.2, "#26232a");
    px(3.1, headY - 4, 1.6, 1.8, "#f79cb4");
  } else if (acc === "cap") {
    const capColor = "#d94848";
    const capDark = "#a62c2c";
    px(-5.8, headY - 2.8, 11.6, 3.6, capColor);
    px(-4, headY - 3.4, 8, 1.2, "#f06565");
    if (dir === "down") {
      px(-6.5, headY + 0.4, 13, 1.8, capDark);
      px(-1.5, headY - 1.8, 3, 1.6, "#fff3bf");
    } else if (dir === "up") {
      px(-5.8, headY + 0.2, 11.6, 1.6, capDark);
      px(-1.5, headY + 0.3, 3, 1.2, "#e9ecef");
    } else if (dir === "left") {
      px(-8.4, headY + 0.4, 7, 1.6, capDark);
    } else {
      px(1.4, headY + 0.4, 7, 1.6, capDark);
    }
  } else if (acc === "flower") {
    const sway = Math.sin(time * 0.008) * 0.5;
    px(-0.6, headY - 5.2, 1.2, 3.6, "#22c55e");
    px(-2.8 + sway * 0.4, headY - 4.2, 2.4, 1.2, "#4ade80");
    px(0.5 + sway * 0.4, headY - 4.2, 2.4, 1.2, "#16a34a");
    px(-2.2 + sway, headY - 7.6, 4.4, 2.4, "#fef08a");
    px(-1.1 + sway, headY - 8.4, 2.2, 4, "#fef08a");
    px(-0.9 + sway, headY - 7, 1.8, 1.6, "#f97316");
  } else if (acc === "beanie") {
    px(-5.8, headY - 3.6, 11.6, 3.8, "#e06c4b");
    px(-4.5, headY - 4.6, 9, 1.6, "#ef8566");
    px(-6.2, headY - 0.5, 12.4, 2, "#f5efe6");
    px(-4.2, headY - 0.5, 1.1, 2, "#d8ccb8");
    px(-1, headY - 0.5, 1.1, 2, "#d8ccb8");
    px(2.4, headY - 0.5, 1.1, 2, "#d8ccb8");
    px(-1.8, headY - 6.8, 3.6, 2.4, "#f8fafc");
    px(-1.1, headY - 7.3, 2.2, 1, "#e2e8f0");
  } else if (acc === "beret") {
    const tilt = dir === "left" ? -1.2 : 1.2;
    px(-6.4 + tilt * 0.5, headY - 3.4, 12.8, 2.6, "#7c3aed");
    px(-5 + tilt, headY - 4.6, 10, 2, "#8b5cf6");
    px(-2.6 + tilt, headY - 4.2, 4.6, 1, "#c4b5fd");
    px(-5.4, headY - 1.1, 10.8, 1.3, "#5b21b6");
    px(-0.5 + tilt, headY - 5.6, 1.2, 1.3, "#5b21b6");
  } else if (acc === "coffee_hat") {
    px(-5.6, headY - 1.8, 11.2, 1.1, "#334155");
    px(-2.6, headY - 6.2, 5.2, 4.6, "#fff7ed");
    px(-2.2, headY - 5.6, 4.4, 1.1, "#6f4225");
    px(-2.6, headY - 2.6, 5.2, 1, "#e2e8f0");
    px(2.5, headY - 5.2, 1.4, 2.6, "#fff7ed");
    px(2.7, headY - 4.7, 0.7, 1.6, "#334155");
    const stOff = (time * 0.008) % 3.4;
    px(
      -0.8 + Math.sin(time * 0.01) * 0.6,
      headY - 7.4 - stOff,
      1.3,
      1.3,
      "rgba(255,255,255,0.85)",
    );
  } else if (acc === "wizard_hat") {
    px(-7.4, headY - 1.4, 14.8, 2, "#1e1b4b");
    px(-5.6, headY - 2.5, 11.2, 1.4, "#f5b942");
    px(-4.6, headY - 5.2, 9.2, 3, "#312e81");
    px(-3.2, headY - 7.6, 6.4, 2.8, "#312e81");
    px(-1.8, headY - 9.6, 4.2, 2.4, "#1e1b4b");
    px(0.8, headY - 10.6, 2.6, 1.6, "#312e81");
    px(-2.4, headY - 4.6, 1.3, 1.3, "#fde047");
    px(1.5, headY - 6.4, 1.2, 1.2, "#fef08a");
    if (Math.floor(time / 400) % 2 === 0) {
      px(-0.6, headY - 8.2, 1.1, 1.1, "#fde047");
    }
  } else if (acc === "crown") {
    px(-4.8, headY - 3.2, 9.6, 2.2, "#eab308");
    px(-4.8, headY - 5.4, 2.1, 2.6, "#facc15");
    px(-1.2, headY - 6.2, 2.4, 3.4, "#fef08a");
    px(2.7, headY - 5.4, 2.1, 2.6, "#facc15");
    px(-4.8, headY - 1.8, 9.6, 1, "#ca8a04");
    px(-0.8, headY - 3.6, 1.6, 1.6, "#ef4444");
    px(-3.6, headY - 3.3, 1.1, 1.1, "#38bdf8");
    px(2.5, headY - 3.3, 1.1, 1.1, "#38bdf8");
  } else if (acc === "halo") {
    const hBob = Math.sin(time * 0.006) * 0.9;
    px(-5.2, headY - 6.8 + hBob, 10.4, 2.4, "rgba(253, 224, 71, 0.32)");
    px(-4.4, headY - 6.4 + hBob, 8.8, 1.6, "#facc15");
    px(-3.2, headY - 6.2 + hBob, 6.4, 1, "#fffbeb");
    px(-2.4, headY - 5.7 + hBob, 4.8, 0.7, "rgba(30, 27, 41, 0.45)");
  } else if (acc === "bandaid") {
    // Cute pixel bandage stuck neatly on cheek
    if (dir === "down") {
      px(1.6, headY + 5.7, 3.1, 1.5, "#e8b482");
      px(2.6, headY + 5.9, 1.1, 1.1, "#fef3c7");
    } else if (dir === "left") {
      px(-4.4, headY + 5.7, 2.8, 1.5, "#e8b482");
      px(-3.5, headY + 5.9, 1, 1.1, "#fef3c7");
    } else if (dir === "right") {
      px(1.6, headY + 5.7, 2.8, 1.5, "#e8b482");
      px(2.5, headY + 5.9, 1, 1.1, "#fef3c7");
    }
  } else if (acc === "blush_stickers") {
    // Tiny golden pixel star stickers sparkling on cheeks
    const col = Math.floor(time / 350) % 2 === 0 ? "#facc15" : "#fef08a";
    if (dir === "down") {
      px(-4.4, headY + 5.5, 1.8, 1.8, col);
      px(-3.9, headY + 5.1, 0.8, 2.6, col);
      px(2.6, headY + 5.5, 1.8, 1.8, col);
      px(3.1, headY + 5.1, 0.8, 2.6, col);
    } else if (dir === "left") {
      px(-4.4, headY + 5.5, 1.8, 1.8, col);
      px(-3.9, headY + 5.1, 0.8, 2.6, col);
    } else if (dir === "right") {
      px(2.6, headY + 5.5, 1.8, 1.8, col);
      px(3.1, headY + 5.1, 0.8, 2.6, col);
    }
  } else if (acc === "headband") {
    // Crimson focus headband tied around forehead with fluttering tails
    const fl = Math.sin(time * 0.01) * 0.8;
    px(-5.5, headY + 1.1, 11, 1.6, "#dc2626");
    px(-4, headY + 1.3, 8, 0.7, "#f87171");
    if (dir === "up") {
      px(-1.3, headY + 0.9, 2.6, 2, "#991b1b");
      px(-3 + fl * 0.5, headY + 2.6, 1.6, 3.2, "#dc2626");
      px(1.4 + fl * 0.5, headY + 2.6, 1.6, 3.6, "#b91c1c");
    } else if (dir === "left") {
      px(4.8, headY + 1.1, 2.4, 1.5, "#b91c1c");
      px(6.6, headY + 1.8 + fl, 2.2, 1.4, "#dc2626");
    } else if (dir === "right") {
      px(-7.2, headY + 1.1, 2.4, 1.5, "#b91c1c");
      px(-8.8, headY + 1.8 + fl, 2.2, 1.4, "#dc2626");
    }
  } else if (acc === "bucket_hat") {
    // Relaxed cream-sage canvas bucket hat with sloped brim
    px(-5.2, headY - 3.6, 10.4, 3.2, "#8fa888");
    px(-4.6, headY - 4.2, 9.2, 1.2, "#a8bf9f");
    px(-5.4, headY - 1.2, 10.8, 1, "#f5efe6");
    px(-7.4, headY - 0.3, 14.8, 1.9, "#748f6e");
    px(-6.8, headY + 0.8, 13.6, 0.9, "#5e7659");
  } else if (acc === "monocle") {
    // Polished golden single eyepiece with delicate pixel chain
    if (dir === "down") {
      px(0.6, headY + 3.2, 3.6, 3.4, "#f5b942");
      px(1.3, headY + 3.9, 2.2, 2, "rgba(186, 230, 253, 0.5)");
      px(1.5, headY + 4, 0.8, 0.8, "#ffffff");
      // Hanging gold chain
      px(4.2, headY + 5.6, 0.8, 1.6, "#f5b942");
      px(4.6, headY + 7, 0.8, 1.6, "#eab308");
    } else if (dir === "right") {
      px(1.6, headY + 3.2, 3.4, 3.2, "#f5b942");
      px(2.2, headY + 3.8, 2.1, 2, "rgba(186, 230, 253, 0.5)");
      px(1.4, headY + 6, 0.8, 2.2, "#f5b942");
    } else if (dir === "left") {
      px(-5, headY + 3.2, 3.4, 3.2, "#f5b942");
      px(-4.3, headY + 3.8, 2.1, 2, "rgba(186, 230, 253, 0.5)");
      px(-2.2, headY + 6, 0.8, 2.2, "#f5b942");
    }
  } else if (acc === "glasses_3d") {
    // Classic white frames with red left & cyan right lenses
    if (dir === "down") {
      px(-4.8, headY + 3.2, 9.6, 3.3, "#f8fafc");
      px(-4.1, headY + 3.8, 3.3, 2.1, "#ef4444");
      px(0.8, headY + 3.8, 3.3, 2.1, "#06b6d4");
      px(-0.8, headY + 5, 1.6, 1.5, "rgba(0,0,0,0)");
    } else if (dir === "left") {
      px(-5.2, headY + 3.2, 4, 3.2, "#f8fafc");
      px(-4.6, headY + 3.8, 2.8, 2, "#ef4444");
      px(-1.2, headY + 4, 3.6, 1.1, "#f8fafc");
    } else if (dir === "right") {
      px(1.2, headY + 3.2, 4, 3.2, "#f8fafc");
      px(1.8, headY + 3.8, 2.8, 2, "#06b6d4");
      px(-2.4, headY + 4, 3.6, 1.1, "#f8fafc");
    }
  } else if (acc === "pixel_shades") {
    // Bold stepped blocky 8-bit black shades with white specular pixels
    if (dir === "down") {
      px(-5.2, headY + 3.2, 10.4, 1.3, "#090b10");
      px(-4.6, headY + 4.3, 3.8, 1.8, "#090b10");
      px(0.8, headY + 4.3, 3.8, 1.8, "#090b10");
      px(-3.6, headY + 5.7, 2.2, 0.9, "#090b10");
      px(1.4, headY + 5.7, 2.2, 0.9, "#090b10");
      // Stepped white specular pixels
      px(-3.9, headY + 3.8, 1.1, 1.1, "#ffffff");
      px(-2.8, headY + 4.8, 1.1, 1.1, "#ffffff");
      px(1.5, headY + 3.8, 1.1, 1.1, "#ffffff");
      px(2.6, headY + 4.8, 1.1, 1.1, "#ffffff");
    } else if (dir === "left") {
      px(-5.4, headY + 3.2, 4.4, 2.8, "#090b10");
      px(-4.6, headY + 3.8, 1.1, 1.1, "#ffffff");
      px(-1, headY + 3.7, 3.4, 1.1, "#090b10");
    } else if (dir === "right") {
      px(1, headY + 3.2, 4.4, 2.8, "#090b10");
      px(3.5, headY + 3.8, 1.1, 1.1, "#ffffff");
      px(-2.4, headY + 3.7, 3.4, 1.1, "#090b10");
    }
  } else if (acc === "chef_hat") {
    // Tall pleated puffy white pixel chef toque
    px(-5.4, headY - 2.6, 10.8, 2.6, "#e2e8f0");
    px(-6.4, headY - 6.6, 12.8, 4.4, "#ffffff");
    px(-5.2, headY - 8.2, 10.4, 2.4, "#ffffff");
    px(-3.2, headY - 9, 6.4, 1.4, "#f8fafc");
    // Subtle vertical pleat lines
    px(-2.8, headY - 6.4, 0.9, 3.4, "#cbd5e1");
    px(0, headY - 7.2, 0.9, 4.2, "#cbd5e1");
    px(2.4, headY - 6.4, 0.9, 3.4, "#cbd5e1");
  } else if (acc === "bunny_ears") {
    // Tall white rabbit ears with pink inner pixels & gentle sway
    const sway = Math.sin(time * 0.007) * 0.7;
    px(-4.8, headY - 2, 9.6, 1, "#e2e8f0");
    // Left ear (upright)
    px(-4.5 + sway * 0.4, headY - 9.2, 2.8, 7.6, "#f8fafc");
    px(-3.8 + sway * 0.4, headY - 8.2, 1.4, 5.4, "#fda4af");
    // Right ear (playfully tipped)
    px(1.7 - sway * 0.4, headY - 8.8, 2.8, 7.2, "#f8fafc");
    px(2.4 - sway * 0.4, headY - 7.8, 1.4, 5, "#fda4af");
    px(3.2 - sway * 0.6, headY - 9.2, 2.1, 2, "#f8fafc");
  } else if (acc === "cowboy_hat") {
    // Warm saddle-leather wide-brim hat accented with gold band
    px(-8.2, headY - 1.3, 16.4, 1.8, "#6f3f1d");
    px(-8.4, headY - 2.1, 2.2, 1.2, "#92582c");
    px(6.2, headY - 2.1, 2.2, 1.2, "#92582c");
    px(-5.2, headY - 4.8, 10.4, 3.6, "#92582c");
    px(-4.2, headY - 5.6, 3.2, 1.4, "#a66838");
    px(1, headY - 5.6, 3.2, 1.4, "#a66838");
    px(-5.2, headY - 2.2, 10.4, 1.1, "#f5b942"); // Gold band
  } else if (acc === "shiba_ears") {
    // Fluffy golden-tan Shiba Inu dog ears with cream inner fur
    px(-5.8, headY - 4.8, 3.6, 3.4, "#d98a3c");
    px(-5, headY - 5.8, 2, 1.4, "#b96b24");
    px(-4.8, headY - 4, 1.8, 2, "#fef3c7");
    px(2.2, headY - 4.8, 3.6, 3.4, "#d98a3c");
    px(3, headY - 5.8, 2, 1.4, "#b96b24");
    px(3, headY - 4, 1.8, 2, "#fef3c7");
  } else if (acc === "grad_cap") {
    // Flat academic mortarboard cap with dangling golden tassel
    const sw = Math.sin(time * 0.008) * 0.6;
    px(-5, headY - 2.4, 10, 2.2, "#1e2430");
    px(-7.4, headY - 4.2, 14.8, 2, "#0f172a");
    px(-5.6, headY - 4.8, 11.2, 1.1, "#334155");
    px(-0.8, headY - 4.5, 1.6, 1, "#facc15"); // Center button
    // Dangling tassel
    px(4.8, headY - 3.6, 1.1, 3.2, "#facc15");
    px(4.6 + sw, headY - 0.8, 1.5, 2.4, "#eab308");
  } else if (acc === "santa_hat") {
    // Crimson winter hat with fluffy white trim & hanging pom-pom
    const side = dir === "left" ? 1 : -1;
    px(-6.2, headY - 1.6, 12.4, 2.3, "#f8fafc");
    px(-5.4, headY - 4.6, 10.8, 3.2, "#dc2626");
    px(-3.6, headY - 6.8, 7.6, 2.6, "#dc2626");
    px(side * -1 - 1.4, headY - 7.8, 5, 2.2, "#b91c1c");
    // Drooping tip + pom-pom
    px(side < 0 ? 3.2 : -6.4, headY - 5.8, 3.2, 2.6, "#dc2626");
    px(side < 0 ? 4.8 : -7.6, headY - 4.2, 2.8, 2.8, "#ffffff");
  } else if (acc === "frog_hood") {
    // Cute bright green frog hat with twin white pixel eyes on top
    px(-6, headY - 3.2, 12, 3.4, "#22c55e");
    px(-4.8, headY - 4, 9.6, 1.6, "#4ade80");
    // Twin raised frog eye domes
    px(-4.8, headY - 6.4, 3.4, 3, "#22c55e");
    px(1.4, headY - 6.4, 3.4, 3, "#22c55e");
    if (dir !== "up") {
      px(-4.2, headY - 5.8, 2.2, 2, "#ffffff");
      px(2, headY - 5.8, 2.2, 2, "#ffffff");
      px(-3.4, headY - 5.2, 1.1, 1.1, "#0f172a");
      px(2.4, headY - 5.2, 1.1, 1.1, "#0f172a");
      px(-5.2, headY - 2, 1.4, 1, "#fda4af");
      px(3.8, headY - 2, 1.4, 1, "#fda4af");
    }
  } else if (acc === "top_hat") {
    // Tall sleek charcoal gentleman top hat with crimson ribbon band
    px(-7.4, headY - 1.3, 14.8, 1.8, "#1e2430");
    px(-4.8, headY - 8.2, 9.6, 7.2, "#1e2430");
    px(-3.6, headY - 7.8, 2, 6, "#334155"); // Silk sheen
    px(-4.8, headY - 2.8, 9.6, 1.6, "#dc2626"); // Crimson band
  } else if (acc === "duck_hat") {
    // Tiny yellow pixel rubber duck perched atop the head
    const flip = dir === "left" ? -1 : 1;
    px(-3.2, headY - 4.4, 6.4, 3, "#facc15"); // Duck body
    px(-2.2, headY - 3.8, 4.4, 1.6, "#eab308"); // Wing shading
    px(flip > 0 ? 0 : -3.4, headY - 7.2, 3.4, 3.2, "#facc15"); // Duck head
    // Orange bill
    px(flip > 0 ? 3.2 : -5, headY - 5.9, 1.8, 1.3, "#f97316");
    if (dir !== "up") {
      px(flip > 0 ? 1.8 : -2.6, headY - 6.3, 0.9, 0.9, "#0f172a");
    }
  } else if (acc === "pirate_hat") {
    // Dark curved Captain Tricorne with gold trim & white pixel emblem
    px(-7.6, headY - 2.6, 15.2, 2.8, "#1e1b24");
    px(-5.8, headY - 5.4, 11.6, 3.2, "#1e1b24");
    px(-4.2, headY - 6.4, 8.4, 1.4, "#2d2938");
    // Gold edging
    px(-7.6, headY - 3, 15.2, 0.9, "#f5b942");
    px(-4.2, headY - 6.4, 8.4, 0.8, "#f5b942");
    if (dir !== "up") {
      // White pixel skull emblem
      px(-1.3, headY - 4.8, 2.6, 2, "#f8fafc");
      px(-0.8, headY - 4.2, 0.6, 0.6, "#1e1b24");
      px(0.2, headY - 4.2, 0.6, 0.6, "#1e1b24");
    }
  } else if (acc === "viking_helm") {
    // Iron dome helmet fitted with twin curved ivory horns
    px(-5.6, headY - 4.2, 11.2, 4.4, "#94a3b8");
    px(-4.4, headY - 5.4, 8.8, 1.8, "#cbd5e1");
    px(-6, headY - 0.6, 12, 1.5, "#64748b");
    px(-0.8, headY - 5.2, 1.6, 5.8, "#64748b");
    // Curved ivory horns
    px(-7.8, headY - 3.4, 2.4, 2, "#f8f4e3");
    px(-9, headY - 5.8, 2.2, 3, "#f8f4e3");
    px(-8.2, headY - 7.4, 1.8, 2, "#e2dac2");
    px(5.4, headY - 3.4, 2.4, 2, "#f8f4e3");
    px(6.8, headY - 5.8, 2.2, 3, "#f8f4e3");
    px(6.4, headY - 7.4, 1.8, 2, "#e2dac2");
  } else if (acc === "vr_headset") {
    // Sleek charcoal VR visor with animated glowing cyan light bar
    const scan = Math.sin(time * 0.008) * 2.2;
    px(-5.8, headY + 3.1, 11.6, 2.6, "#334155");
    if (dir === "down") {
      px(-5.4, headY + 2.6, 10.8, 4.2, "#1e293b");
      px(-4.6, headY + 3.2, 9.2, 3, "#0f172a");
      px(-4.2, headY + 4.2, 8.4, 1.1, "#0891b2");
      px(-1.4 + scan, headY + 4, 2.8, 1.4, "#67e8f9");
    } else if (dir === "left") {
      px(-6.4, headY + 2.6, 4.8, 4.2, "#1e293b");
      px(-6.2, headY + 4, 2.2, 1.4, "#22d3ee");
    } else if (dir === "right") {
      px(1.6, headY + 2.6, 4.8, 4.2, "#1e293b");
      px(4, headY + 4, 2.2, 1.4, "#22d3ee");
    }
  } else if (acc === "devil_horns") {
    // Curved crimson pixel horns with bright highlight tips
    px(-5.4, headY - 4.4, 2.4, 2.6, "#b91c1c");
    px(-6.2, headY - 6.4, 2.2, 2.4, "#dc2626");
    px(-5.2, headY - 7.4, 1.6, 1.4, "#fb7185");
    px(3, headY - 4.4, 2.4, 2.6, "#b91c1c");
    px(4, headY - 6.4, 2.2, 2.4, "#dc2626");
    px(3.6, headY - 7.4, 1.6, 1.4, "#fb7185");
  } else if (acc === "astro_helmet") {
    // Translucent glass bubble dome with sky-blue reflective visor arc & gold collar
    px(-6.8, headY - 2.6, 13.6, 12, "rgba(186, 230, 253, 0.22)");
    px(-5.6, headY - 3.6, 11.2, 1.4, "rgba(224, 242, 254, 0.62)");
    px(-7.2, headY - 1.8, 1.2, 10.6, "rgba(224, 242, 254, 0.56)");
    px(6, headY - 1.8, 1.2, 10.6, "rgba(224, 242, 254, 0.56)");
    // Specular glass curved arc highlight
    px(-4.8, headY - 1.8, 3.6, 1.2, "rgba(255, 255, 255, 0.72)");
    px(-5.4, headY - 0.6, 1.4, 2.8, "rgba(186, 230, 253, 0.65)");
    // Gold collar seal
    px(-5.8, headY + 8.6, 11.6, 1.5, "#f5b942");
  } else if (acc === "orbit_planet") {
    // Front half of smooth elliptical planetary orbit around avatar head
    const ang = time * 0.0032;
    if (Math.sin(ang) >= 0) {
      const ox = Math.cos(ang) * 9.5;
      const oy = headY + 1.8 + Math.sin(ang) * 3.4;
      px(ox - 3.1, oy - 0.4, 6.2, 1.1, "#fde047");
      px(ox - 1.7, oy - 1.7, 3.4, 3.4, "#38bdf8");
      px(ox - 1, oy - 1.1, 1.3, 1.1, "#e0f2fe");
      px(ox - 2.4, oy + 0.2, 4.8, 0.9, "#facc15");
    }
  } else if (acc === "opera_mask") {
    // Porcelain-white masquerade half-mask covering right half of face with gold trim
    if (dir === "down") {
      px(0, headY + 2, 5.1, 5.2, "#f8fafc");
      px(0, headY + 2, 0.8, 5.2, "#f5b942");
      px(0.8, headY + 2, 4.2, 0.8, "#f5b942");
      px(1.3, headY + 4, 1.9, 1.7, "#1e293b"); // Eye cutout
    } else if (dir === "right") {
      px(0.8, headY + 2, 4.3, 5.2, "#f8fafc");
      px(0.8, headY + 2, 0.9, 5.2, "#f5b942");
      px(2.1, headY + 4, 1.8, 1.7, "#1e293b");
    }
  } else if (acc === "steampunk_goggles") {
    // Forehead-strapped brass goggles with emerald-green asymmetrical lenses
    px(-5.6, headY + 0.4, 11.2, 1.4, "#633219");
    if (dir === "down") {
      px(-4.4, headY - 0.6, 3.8, 3.2, "#d97706");
      px(0.7, headY - 0.8, 4.1, 3.5, "#f5b942");
      px(-3.6, headY + 0.1, 2.2, 1.8, "#10b981");
      px(1.5, headY, 2.5, 2, "#34d399");
      px(-3.3, headY + 0.3, 0.8, 0.7, "#d1fae5");
      px(1.8, headY + 0.2, 0.9, 0.8, "#ffffff");
    } else if (dir === "left") {
      px(-5.4, headY - 0.6, 3.8, 3.2, "#d97706");
      px(-4.6, headY + 0.1, 2.2, 1.8, "#10b981");
    } else if (dir === "right") {
      px(1.6, headY - 0.6, 3.8, 3.2, "#f5b942");
      px(2.4, headY + 0.1, 2.2, 1.8, "#34d399");
    }
  } else if (acc === "laurel_wreath") {
    // Sculpted golden olive-leaf crown wrapping cleanly around head in all 4 directions
    px(-5.8, headY - 1.2, 11.6, 1.4, "#ca8a04");
    px(-6.2, headY - 2.6, 2.2, 2.2, "#facc15");
    px(4, headY - 2.6, 2.2, 2.2, "#facc15");
    px(-3.8, headY - 2.8, 2, 1.8, "#fde047");
    px(1.8, headY - 2.8, 2, 1.8, "#fde047");
    px(-1.2, headY - 2.1, 2.4, 1.3, "#f5b942");
  } else if (acc === "floating_candles") {
    // Front half of 3 orbiting miniature white wax candles with 2-frame flickering flames
    for (let i = 0; i < 3; i++) {
      const ang = time * 0.0022 + (i * Math.PI * 2) / 3;
      if (Math.sin(ang) >= 0) {
        const cx = Math.cos(ang) * 8.4;
        const cy = headY - 4.2 + Math.sin(ang) * 2.4;
        const flick = Math.floor(time / 110 + i) % 2 === 0;
        px(cx - 1, cy, 2, 3.4, "#ffffff");
        px(cx - 1, cy + 2.4, 2, 1, "#cbd5e1");
        px(cx - 0.7, cy - 1.8, 1.4, 1.8, flick ? "#facc15" : "#f97316");
        px(cx - 0.35, cy - 1.2, 0.7, 0.9, "#fef9c3");
      }
    }
  } else if (acc === "storm_cloud") {
    // Puffy dark-slate pixel cloud bobbing overhead with falling raindrops & periodic lightning flash
    const cBob = Math.sin(time * 0.005) * 1.5;
    const cy = headY - 8.2 + cBob;
    const flashOn = time % 2800 < 90;
    px(-6.6, cy + 1.2, 13.2, 3.4, "#475569");
    px(-4.8, cy - 0.6, 9.6, 2.6, "#64748b");
    px(-2.2, cy - 1.4, 4.8, 1.6, "#94a3b8");
    // Underside lighting up bright yellow during 90ms lightning flash
    px(-5.8, cy + 3.6, 11.6, 1.2, flashOn ? "#fde047" : "#334155");
    if (flashOn) {
      // Crisp tiny lightning bolt pixel below cloud
      px(-0.6, cy + 4.8, 1.6, 1.8, "#fde047");
      px(-1.4, cy + 6.4, 1.6, 1.6, "#fef08a");
      px(-0.6, cy + 7.8, 1.2, 1.4, "#ffffff");
    }
    // 3 staggered 1x2 sky-blue raindrops falling 10px below cloud
    for (let r = 0; r < 3; r++) {
      const dropOff = ((time * 0.014 + r * 3.4) % 9.5);
      px(-3.6 + r * 3.4, cy + 4.8 + dropOff, 0.9, 1.8, "#38bdf8");
    }
  }
}

export { drawWingLayer, drawAccessoryBack, drawAccessory };
