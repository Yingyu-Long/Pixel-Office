import { shadeColor } from "../physics.js";
import { drawStyledParticle } from "../particles.js";
import { getOutfitPalette } from "./palettes.js";
import { drawOutfit } from "./outfits.js";
import { drawWingLayer, drawAccessoryBack, drawAccessory } from "./accessories.js";

// ---- Pure Procedural 16-Bit Pixel Avatar Renderer ----
// Draws centered around foot anchor (cx, cy) at pixel unit scale `s` (default 2 = crisp 2px blocks)
function drawAvatarSprite(ctx, avatar, cx, cy, opts = {}) {
  const s = opts.scale || 2;
  const dir = opts.dir || avatar.dir || "down";
  const state = opts.state || avatar.state || "idle";
  const time = opts.time || 0;
  const emote = opts.emote || null;
  const isMoving = state === "walk";
  const isWorking = state === "working";
  const isCoffee = state === "drinking_coffee";
  const isWaving = emote === "wave";

  const skin = avatar.skinColor || "#f4c7a1";
  const skinDark = shadeColor(skin, 0.86);
  const shirt = avatar.shirtColor || "#3b7dd8";
  const shirtDark = shadeColor(shirt, 0.78);
  const shirtLight = shadeColor(shirt, 1.15);
  const hair = avatar.hairColor || "#2b1d14";
  const hairDark = shadeColor(hair, 0.74);
  const hairLight = shadeColor(hair, 1.22);
  const outfitStyle = avatar.outfitStyle || "tee";
  const outline = "#1b1615";
  const pal = getOutfitPalette(
    outfitStyle,
    shirt,
    shirtDark,
    shirtLight,
    skin,
  );

  // Animation offsets
  const walkPhase = isMoving ? Math.sin(time * 0.015) : 0;
  const bob = isMoving
    ? Math.abs(Math.sin(time * 0.015)) * -1.4
    : isWorking
      ? Math.sin(time * 0.022) * 0.35
      : Math.sin(time * 0.004) * 0.4;

  const px = (gx, gy, gw, gh, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(
      Math.round(cx + gx * s),
      Math.round(cy + (gy + bob) * s),
      Math.round(gw * s),
      Math.round(gh * s),
    );
  };

  // Soft elliptical ground shadow (doesn't bob)
  if (!opts.noShadow) {
    ctx.fillStyle = "rgba(20, 14, 12, 0.26)";
    ctx.beginPath();
    ctx.ellipse(
      Math.round(cx),
      Math.round(cy + 1 * s),
      6.5 * s,
      2.7 * s,
      0,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }

  const leftLegOff = isMoving ? Math.round(walkPhase * 1.6) : 0;
  const rightLegOff = isMoving ? Math.round(-walkPhase * 1.6) : 0;

  // 1. Legs & Shoes (shortened/tucked if sitting at desk)
  if (!isWorking) {
    if (dir === "left" || dir === "right") {
      px(-2 + leftLegOff, -4, 4, 3, pal.pantsDark);
      px(-2 + leftLegOff, -1, 4, 1.5, pal.shoe);
      px(-2 + rightLegOff, -4, 4, 3, pal.pants);
      px(-2 + rightLegOff, -1, 4, 1.5, pal.shoe);
    } else {
      px(-4, -4 + Math.min(0, leftLegOff), 3.5, 3, pal.pants);
      px(-4, -1 + Math.min(0, leftLegOff), 3.5, 1.5, pal.shoe);
      px(0.5, -4 + Math.min(0, rightLegOff), 3.5, 3, pal.pantsDark);
      px(0.5, -1 + Math.min(0, rightLegOff), 3.5, 1.5, pal.shoe);
    }
  } else {
    // Seated knees
    px(-4, -3, 3.5, 2.5, pal.pants);
    px(0.5, -3, 3.5, 2.5, pal.pantsDark);
  }

  // 2. Back hair layer for long styles (ponytail / bob / curly behind torso when facing down)
  const hairStyle = avatar.hairStyle || "short";
  if (dir === "down") {
    if (hairStyle === "bob") {
      px(-6, -15, 12, 8, hairDark);
    } else if (hairStyle === "ponytail") {
      const sway = Math.round(Math.sin(time * 0.008) * 0.6);
      px(4 + sway, -15, 3, 6, hairDark);
    } else if (hairStyle === "curly") {
      px(-7, -18, 14, 9, hairDark);
    }
  }

  // 3. Torso / Procedural Outfit Style (37 designs) + Wing Layer
  const torsoY = isWorking ? -9 : -10;
  const acc = avatar.accessory || "none";
  if (dir !== "up") {
    drawWingLayer(px, acc, dir, torsoY, isMoving, time);
  }
  drawOutfit(
    px,
    outfitStyle,
    dir,
    torsoY,
    shirt,
    shirtDark,
    shirtLight,
    time,
  );
  if (dir === "up") {
    drawWingLayer(px, acc, dir, torsoY, isMoving, time);
  }

  // 4. Arms (idle, walking swing, rapid typing, waving, or holding coffee)
  const typeL = isWorking ? (Math.floor(time / 95) % 2 === 0 ? -1 : 0) : 0;
  const typeR = isWorking ? (Math.floor(time / 95) % 2 === 1 ? -1 : 0) : 0;

  if (dir === "down" || dir === "up") {
    // Left arm
    if (isWorking) {
      px(-6.5, torsoY + 1, 2, 4, pal.armDark);
      if (pal.sleeveStripe)
        px(-6.1, torsoY + 1.2, 0.7, 3.4, pal.sleeveStripe);
      px(-5.5, torsoY + 4 + typeL, 2.2, 2, pal.handCol);
    } else {
      const armSwingL = isMoving ? Math.round(-walkPhase * 1.2) : 0;
      px(-6.5, torsoY + 0.5 + armSwingL, 2, 4.5, pal.armDark);
      if (pal.sleeveStripe)
        px(-6.1, torsoY + 0.8 + armSwingL, 0.7, 3.6, pal.sleeveStripe);
      if (pal.cuffCol)
        px(-6.5, torsoY + 3.6 + armSwingL, 2, 0.9, pal.cuffCol);
      px(-6.5, torsoY + 4.5 + armSwingL, 2, 1.5, pal.handCol);
    }

    // Right arm
    if (isWaving) {
      const waveOff = Math.sin(time * 0.025) * 1.4;
      px(4.5, torsoY - 3, 2, 4.5, pal.armCol);
      px(4.5 + waveOff * 0.5, torsoY - 5, 2.2, 2.2, pal.handCol);
    } else if (isCoffee && dir === "down") {
      const sip = Math.sin(time * 0.006) > 0.45 ? -1.5 : 0;
      px(4.5, torsoY + 0.5, 2, 4, pal.armCol);
      px(3.5, torsoY + 2 + sip, 2.5, 2, pal.handCol);
      px(4.2, torsoY + 0.8 + sip, 3, 3, "#fff7ed");
      px(4.7, torsoY + 1.1 + sip, 2, 0.9, "#6f4225");
      px(7.0, torsoY + 1.5 + sip, 1, 1.6, "#fff7ed");
    } else if (isWorking) {
      px(4.5, torsoY + 1, 2, 4, pal.armCol);
      if (pal.sleeveStripe) px(5.3, torsoY + 1.2, 0.7, 3.4, pal.sleeveStripe);
      px(3.3, torsoY + 4 + typeR, 2.2, 2, pal.handCol);
    } else {
      const armSwingR = isMoving ? Math.round(walkPhase * 1.2) : 0;
      px(4.5, torsoY + 0.5 + armSwingR, 2, 4.5, pal.armCol);
      if (pal.sleeveStripe)
        px(5.3, torsoY + 0.8 + armSwingR, 0.7, 3.6, pal.sleeveStripe);
      if (pal.cuffCol) px(4.5, torsoY + 3.6 + armSwingR, 2, 0.9, pal.cuffCol);
      px(4.5, torsoY + 4.5 + armSwingR, 2, 1.5, pal.handCol);
    }
  } else {
    // Side arm
    const swing = isMoving ? Math.round(walkPhase * 1.5) : 0;
    const ax = dir === "right" ? -1 + swing : -1 - swing;
    if (isWaving) {
      const waveOff = Math.sin(time * 0.025) * 1.4;
      px(dir === "right" ? 2 : -4, torsoY - 3, 2, 4, pal.armLight);
      px(
        (dir === "right" ? 2.5 : -4.5) + waveOff * 0.4,
        torsoY - 5,
        2,
        2,
        pal.handCol,
      );
    } else if (isCoffee) {
      const fx = dir === "right" ? 3 : -6;
      px(fx, torsoY + 1, 3, 2, pal.handCol);
      px(dir === "right" ? 4.8 : -7.6, torsoY - 0.2, 3, 3, "#fff7ed");
      px(dir === "right" ? 5.2 : -7.2, torsoY + 0.2, 2, 0.9, "#6f4225");
    } else if (isWorking) {
      const fx = dir === "right" ? 2.6 : -5.1;
      px(fx, torsoY + 1.2, 2.5, 3.2, pal.armLight);
      px(
        dir === "right" ? 4.2 : -6.2,
        torsoY + 3.2 + typeL,
        2,
        1.8,
        pal.handCol,
      );
    } else {
      px(ax, torsoY + 1, 2.5, 4, pal.armLight);
      if (pal.sleeveStripe)
        px(ax + 0.9, torsoY + 1.2, 0.7, 3.4, pal.sleeveStripe);
      if (pal.cuffCol) px(ax, torsoY + 3.8, 2.5, 0.8, pal.cuffCol);
      px(ax, torsoY + 4.5, 2.5, 1.5, pal.handCol);
    }
  }

  // 5. Head (+ back accessory layer for 3D orbital effects)
  const headY = torsoY - 9;
  drawAccessoryBack(px, acc, dir, headY, time);

  px(-5, headY, 10, 9, skin);
  px(-5, headY + 7.8, 10, 1.2, skinDark); // chin shading

  // 6. Facial features (eyes & cozy pixel blush)
  const blink = Math.floor(time / 160) % 28 === 0;
  if (dir === "down") {
    if (blink) {
      px(-3.2, headY + 4.8, 2, 0.8, outline);
      px(1.2, headY + 4.8, 2, 0.8, outline);
    } else {
      px(-3, headY + 4, 1.6, 2.1, outline);
      px(1.4, headY + 4, 1.6, 2.1, outline);
      px(-3, headY + 4, 0.7, 0.7, "#ffffff");
      px(1.4, headY + 4, 0.7, 0.7, "#ffffff");
    }
    px(-4.4, headY + 6, 1.5, 1, "rgba(235, 120, 120, 0.42)");
    px(2.9, headY + 6, 1.5, 1, "rgba(235, 120, 120, 0.42)");
  } else if (dir === "left") {
    if (blink) {
      px(-4, headY + 4.8, 1.8, 0.8, outline);
    } else {
      px(-3.8, headY + 4, 1.5, 2.1, outline);
      px(-3.8, headY + 4, 0.6, 0.6, "#ffffff");
    }
    px(-4.5, headY + 6, 1.3, 1, "rgba(235, 120, 120, 0.42)");
  } else if (dir === "right") {
    if (blink) {
      px(2.2, headY + 4.8, 1.8, 0.8, outline);
    } else {
      px(2.3, headY + 4, 1.5, 2.1, outline);
      px(2.9, headY + 4, 0.6, 0.6, "#ffffff");
    }
    px(3.2, headY + 6, 1.3, 1, "rgba(235, 120, 120, 0.42)");
  }

  // 7. Hair Styles (5 distinct silhouettes)
  if (hairStyle === "short") {
    px(-5.5, headY - 1.5, 11, 4, hair);
    px(-4, headY - 1, 6, 1.2, hairLight);
    if (dir === "up") {
      px(-5.5, headY + 1, 11, 7, hair);
      px(-5.5, headY + 6, 11, 2, hairDark);
    } else if (dir === "down") {
      px(-5.5, headY + 1.5, 2, 2.5, hair);
      px(3.5, headY + 1.5, 2, 2.5, hair);
      px(-2, headY + 1.5, 3, 1.4, hair);
    } else if (dir === "left") {
      px(-1, headY + 1, 6.5, 5.5, hair);
      px(2, headY + 5, 3.5, 2, hairDark);
    } else {
      px(-5.5, headY + 1, 6.5, 5.5, hair);
      px(-5.5, headY + 5, 3.5, 2, hairDark);
    }
  } else if (hairStyle === "spiky") {
    px(-5.5, headY - 1.5, 11, 3.8, hair);
    px(-5, headY - 3.5, 2.5, 2.5, hair);
    px(-1.5, headY - 4.3, 3, 3.2, hair);
    px(2.5, headY - 3.3, 2.5, 2.3, hair);
    px(-1, headY - 3.2, 2, 1.2, hairLight);
    if (dir === "up") {
      px(-5.5, headY + 1, 11, 7, hair);
      px(-5.5, headY + 6, 11, 2, hairDark);
    } else if (dir === "down") {
      px(-5.5, headY + 1.5, 1.8, 3, hair);
      px(3.7, headY + 1.5, 1.8, 3, hair);
      px(-2.5, headY + 1.8, 2, 1.5, hair);
      px(1, headY + 1.8, 2, 1.2, hair);
    } else if (dir === "left") {
      px(0, headY + 1, 5.5, 6, hair);
      px(4.5, headY - 1, 2.2, 2.5, hairDark);
    } else {
      px(-5.5, headY + 1, 5.5, 6, hair);
      px(-6.7, headY - 1, 2.2, 2.5, hairDark);
    }
  } else if (hairStyle === "bob") {
    px(-6, headY - 1.5, 12, 4.2, hair);
    px(-4, headY - 1, 7, 1.2, hairLight);
    if (dir === "up") {
      px(-6, headY + 1.5, 12, 8.5, hair);
      px(-6, headY + 8, 12, 2, hairDark);
    } else if (dir === "down") {
      px(-6, headY + 1.5, 2.3, 8, hair);
      px(3.7, headY + 1.5, 2.3, 8, hair);
      px(-3.5, headY + 1.5, 7, 1.4, hair);
    } else if (dir === "left") {
      px(-1.5, headY + 1.5, 7.5, 8, hair);
      px(1, headY + 7.5, 5, 2, hairDark);
    } else {
      px(-6, headY + 1.5, 7.5, 8, hair);
      px(-6, headY + 7.5, 5, 2, hairDark);
    }
  } else if (hairStyle === "ponytail") {
    const sway = Math.round(Math.sin(time * 0.01) * 0.7);
    px(-5.5, headY - 1.5, 11, 4, hair);
    px(-3.5, headY - 1, 6, 1.2, hairLight);
    if (dir === "up") {
      px(-5.5, headY + 1, 11, 7, hair);
      px(-1.5, headY + 2, 3, 1.3, "#f26d7d");
      px(-2 + sway * 0.5, headY + 3.2, 4, 6.5, hairDark);
      px(-1.2 + sway * 0.5, headY + 3.5, 2.4, 5, hair);
    } else if (dir === "down") {
      px(-5.5, headY + 1.5, 2, 3, hair);
      px(3.5, headY + 1.5, 2, 3, hair);
      px(4.5, headY - 0.5, 2.5, 2, "#f26d7d");
    } else if (dir === "left") {
      px(-0.5, headY + 1, 6, 6, hair);
      px(5, headY + 0.5, 1.5, 2, "#f26d7d");
      px(6, headY + 1.2 + sway * 0.3, 3, 6.5, hair);
    } else {
      px(-5.5, headY + 1, 6, 6, hair);
      px(-6.5, headY + 0.5, 1.5, 2, "#f26d7d");
      px(-9, headY + 1.2 + sway * 0.3, 3, 6.5, hair);
    }
  } else if (hairStyle === "curly") {
    px(-6.5, headY - 2.5, 13, 5, hair);
    px(-5, headY - 3.5, 10, 2, hair);
    px(-4, headY - 2.5, 3, 1.5, hairLight);
    px(1, headY - 2, 3, 1.5, hairLight);
    if (dir === "up") {
      px(-6.8, headY + 1, 13.6, 8, hair);
      px(-5.5, headY + 7, 11, 2, hairDark);
    } else if (dir === "down") {
      px(-6.8, headY + 1, 2.6, 6.5, hair);
      px(4.2, headY + 1, 2.6, 6.5, hair);
    } else if (dir === "left") {
      px(-1, headY + 1, 7.8, 7, hair);
    } else {
      px(-6.8, headY + 1, 7.8, 7, hair);
    }
  }

  // 8. Front Accessory Layer (34 distinct designs)
  drawAccessory(px, acc, dir, headY, time);
}

// Standalone avatar preview helper for Avatar Studio & Pixel Shop modals
function drawAvatarPreview(ctx, avatar, time, dir = "down") {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, w, h);

  // Cozy studio pedestal backdrop
  const grad = ctx.createRadialGradient(
    w / 2,
    h * 0.56,
    10,
    w / 2,
    h * 0.56,
    w * 0.48,
  );
  grad.addColorStop(0, "#2a3448");
  grad.addColorStop(1, "#111622");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Pixel tile floor circle
  ctx.fillStyle = "#c89b6e";
  ctx.beginPath();
  ctx.ellipse(w / 2, h * 0.78, w * 0.32, h * 0.1, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#8b6240";
  ctx.lineWidth = 3;
  ctx.stroke();

  // Animated walking trail preview behind avatar (supports all 11 paid walking trails!)
  const trail = avatar && avatar.trail ? avatar.trail : "none";
  if (trail !== "none") {
    const palettes = {
      sparkles: {
        kind: "sparkle",
        cols: ["#fef08a", "#38bdf8", "#ffffff", "#f5b942"],
        size: 5,
      },
      hearts: { kind: "heart", cols: ["#fb7185", "#fda4af"], size: 6 },
      rainbow: {
        kind: "sparkle",
        cols: [
          "#f87171",
          "#fb923c",
          "#facc15",
          "#4ade80",
          "#38bdf8",
          "#c084fc",
        ],
        size: 7,
      },
      bubbles: {
        kind: "bubble",
        cols: ["#bae6fd", "#67e8f9", "#e0f2fe"],
        size: 5,
      },
      leaves: {
        kind: "leaf",
        cols: ["#f59e0b", "#ea580c", "#b45309", "#facc15"],
        size: 6,
      },
      pawprints: { kind: "paw", cols: ["#eb8934", "#d97706"], size: 5 },
      petals: {
        kind: "petal",
        cols: ["#fbcfe8", "#f9a8d4", "#f472b6"],
        size: 5,
      },
      snow: { kind: "snow", cols: ["#ffffff", "#e0f2fe"], size: 5 },
      notes: {
        kind: "note",
        cols: ["#38bdf8", "#f472b6", "#a78bfa", "#4ade80"],
        size: 5,
      },
      glitch: { kind: "glitch", cols: ["#22d3ee", "#f472b6"], size: 6 },
      flames: {
        kind: "flame",
        cols: ["#facc15", "#fb923c", "#ef4444"],
        size: 7,
      },
    };
    const cfg = palettes[trail];
    if (cfg) {
      for (let i = 0; i < 6; i++) {
        const phase = (time * 0.0018 + i * 0.17) % 1;
        const isGround = trail === "pawprints";
        const tx =
          w / 2 -
          18 -
          phase * 42 +
          (isGround ? 0 : Math.sin(time * 0.005 + i) * 6);
        const ty = isGround
          ? h * 0.77 + (i % 2 === 0 ? -4 : 4)
          : h * 0.73 - i * 4 - phase * 26;
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - phase);
        drawStyledParticle(
          ctx,
          cfg.kind,
          tx,
          ty,
          cfg.size,
          cfg.cols[i % cfg.cols.length],
          phase,
        );
        ctx.restore();
      }
    }
  }

  const scale = Math.max(3, Math.floor(Math.min(w, h) / 30));
  drawAvatarSprite(ctx, avatar, w / 2, h * 0.77, {
    scale,
    dir,
    state: "walk",
    time,
  });
}

export { drawAvatarSprite, drawAvatarPreview };
