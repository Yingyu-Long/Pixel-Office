import { lerp } from "../physics.js";

// Autonomous office pets/NPCs & paper airplanes.
export const npcMethods = {
  // ---- Autonomous NPC Renderers ----
  // 1. Mochi (Orange Office Cat)
  drawMochi(ctx, npc, time) {
    const cx = Math.round(npc.x);
    const cy = Math.round(npc.y);
    const isNap = npc.state === "nap";
    const isPurr = npc.state === "purr";
    const isRunning = npc.state === "run_to_player";
    const bob = isNap
      ? 0
      : Math.abs(Math.sin(time * (isRunning ? 0.022 : 0.012))) * -2.5;

    // Ground shadow
    ctx.fillStyle = "rgba(20, 14, 10, 0.24)";
    ctx.beginPath();
    ctx.ellipse(cx, cy + 4, isNap ? 14 : 11, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    if (isNap) {
      // Curled-up sleeping orange tabby croissant
      const breathe = Math.sin(time * 0.004) > 0 ? 1 : 0;
      ctx.fillStyle = "#eb8934";
      ctx.fillRect(cx - 12, cy - 6 - breathe, 24, 12 + breathe);
      ctx.fillStyle = "#c4631c"; // Tabby stripes
      ctx.fillRect(cx - 6, cy - 6 - breathe, 3, 6);
      ctx.fillRect(cx, cy - 6 - breathe, 3, 6);
      ctx.fillRect(cx + 6, cy - 5 - breathe, 3, 5);
      // Cute tucked ears & face
      ctx.fillStyle = "#eb8934";
      ctx.fillRect(cx - 10, cy - 9, 4, 4);
      ctx.fillRect(cx - 3, cy - 9, 4, 4);
      ctx.fillStyle = "#ffd6e0";
      ctx.fillRect(cx - 9, cy - 8, 2, 2);
      ctx.fillRect(cx - 2, cy - 8, 2, 2);
      // Closed sleepy eyes
      ctx.fillStyle = "#2b1b12";
      ctx.fillRect(cx - 8, cy - 2, 3, 1);
      ctx.fillRect(cx - 3, cy - 2, 3, 1);
      // White tail tip curled around
      ctx.fillStyle = "#fff3e0";
      ctx.fillRect(cx + 8, cy + 1, 5, 4);

      // Floating pixel Zzz
      const zOff = (time * 0.016) % 18;
      ctx.fillStyle = `rgba(255, 255, 255, ${(1 - zOff / 18).toFixed(2)})`;
      ctx.font = "bold 10px monospace";
      ctx.textAlign = "center";
      ctx.fillText("z", cx + 12, Math.round(cy - 10 - zOff));
    } else {
      const flip = npc.dir === "left" ? -1 : 1;
      const y = Math.round(cy + bob);
      const tailWag = Math.round(Math.sin(time * 0.014) * 3);

      // Wagging Tail
      ctx.fillStyle = "#eb8934";
      ctx.fillRect(cx - flip * 12, y - 10 + tailWag * 0.4, 4, 9);
      ctx.fillStyle = "#fff3e0";
      ctx.fillRect(cx - flip * 12, y - 12 + tailWag * 0.4, 4, 3);

      // Body
      ctx.fillStyle = "#eb8934";
      ctx.fillRect(cx - 9, y - 8, 18, 10);
      ctx.fillStyle = "#c4631c";
      ctx.fillRect(cx - 4, y - 8, 3, 5);
      ctx.fillRect(cx + 2, y - 8, 3, 5);
      // White paws
      const pawStep = Math.sin(time * 0.018) > 0 ? 1 : 0;
      ctx.fillStyle = "#fff3e0";
      ctx.fillRect(cx - 7, y + 1 - pawStep, 4, 3);
      ctx.fillRect(cx + 3, y + 1 + pawStep - 1, 4, 3);

      // Head
      const hx = cx + flip * 6;
      ctx.fillStyle = "#f2994a";
      ctx.fillRect(hx - 6, y - 14, 12, 10);
      // Ears
      ctx.fillRect(hx - 6, y - 18, 4, 4);
      ctx.fillRect(hx + 2, y - 18, 4, 4);
      ctx.fillStyle = "#ffb3c6";
      ctx.fillRect(hx - 5, y - 17, 2, 2);
      ctx.fillRect(hx + 3, y - 17, 2, 2);
      // Eyes & pink nose
      ctx.fillStyle = "#1f1612";
      if (isPurr) {
        ctx.fillRect(hx - 4, y - 10, 3, 1);
        ctx.fillRect(hx + 1, y - 10, 3, 1);
      } else {
        ctx.fillRect(hx - 4, y - 11, 2, 3);
        ctx.fillRect(hx + 2, y - 11, 2, 3);
      }
      ctx.fillStyle = "#ff8fa3";
      ctx.fillRect(hx - 1, y - 8, 2, 2);

      // Excited indicator when running to player
      if (isRunning) {
        ctx.fillStyle = "#ff6b6b";
        ctx.font = "bold 12px monospace";
        ctx.textAlign = "center";
        ctx.fillText("♥!", cx, y - 22);
      }
    }

    // Subtle mqtt Broker tag
    const catLabel = (npc && npc.name) || "mqtt Broker";
    ctx.font = "bold 10px monospace";
    ctx.textAlign = "center";
    const lw = Math.max(46, Math.round(ctx.measureText(catLabel).width + 10));
    ctx.fillStyle = "rgba(20, 16, 14, 0.72)";
    ctx.fillRect(Math.round(cx - lw / 2), cy + 8, lw, 13);
    ctx.fillStyle = "#ffd8a8";
    ctx.fillText(catLabel, cx, cy + 18);
  },

  // 2. Roomba Bot
  drawRoomba(ctx, npc, time) {
    const cx = Math.round(npc.x);
    const cy = Math.round(npc.y);

    // Subtle shadow
    ctx.fillStyle = "rgba(15, 20, 28, 0.28)";
    ctx.beginPath();
    ctx.ellipse(cx + 1, cy + 3, 14, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    // Spinning corner sweeper bristles
    const ang = time * 0.015;
    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const a = ang + (i * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.moveTo(
        cx + Math.cos(npc.angle || 0) * 8,
        cy + Math.sin(npc.angle || 0) * 6,
      );
      ctx.lineTo(
        cx + Math.cos(npc.angle || 0) * 8 + Math.cos(a) * 9,
        cy + Math.sin(npc.angle || 0) * 6 + Math.sin(a) * 7,
      );
      ctx.stroke();
    }

    // Main matte dark-slate chassis
    ctx.fillStyle = "#1e293b";
    ctx.beginPath();
    ctx.ellipse(cx, cy, 13, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    // Inner brushed metal lid
    ctx.fillStyle = "#334155";
    ctx.beginPath();
    ctx.ellipse(cx, cy - 1, 9, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // Teal bumper arc
    ctx.strokeStyle = "#2dd4bf";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(
      cx,
      cy,
      12,
      9,
      0,
      (npc.angle || 0) - 0.9,
      (npc.angle || 0) + 0.9,
    );
    ctx.stroke();

    // Blinking Clean status LED
    ctx.fillStyle = Math.floor(time / 400) % 2 === 0 ? "#4ade80" : "#22c55e";
    ctx.fillRect(cx - 2, cy - 3, 4, 4);
  },

  // 3. Coffee Drone (Airborne above furniture!)
  drawCoffeeDrone(ctx, npc, time) {
    const cx = Math.round(npc.x);
    const cy = Math.round(npc.y);
    const z = npc.z || 28;
    const dy = Math.round(cy - z);

    // Ground shadow directly below drone
    ctx.fillStyle = "rgba(15, 20, 28, 0.22)";
    ctx.beginPath();
    ctx.ellipse(cx, cy + 4, 14, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Carried steaming coffee cup hanging underneath!
    if (npc.carryingCoffee) {
      ctx.fillStyle = "#94a3b8";
      ctx.fillRect(cx - 1, dy + 6, 2, 7);
      ctx.fillStyle = "#fffbeb";
      ctx.fillRect(cx - 5, dy + 12, 10, 10);
      ctx.fillStyle = "#b45309";
      ctx.fillRect(cx - 5, dy + 15, 10, 4);
      ctx.fillStyle = "#451a03";
      ctx.fillRect(cx - 4, dy + 11, 8, 2);
    }

    // Quadcopter arms
    ctx.fillStyle = "#475569";
    ctx.fillRect(cx - 16, dy - 2, 32, 4);
    ctx.fillRect(cx - 12, dy - 6, 24, 10);

    // Sleek white & amber body
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(cx - 9, dy - 6, 18, 11);
    ctx.fillStyle = "#f59e0b";
    ctx.fillRect(cx - 7, dy - 4, 14, 4);
    // Glowing cyan belly sensor
    ctx.fillStyle = "#38bdf8";
    ctx.fillRect(cx - 3, dy + 3, 6, 2);

    // Spinning pixel propellers (4 rotors)
    const bladeW = Math.floor(time / 40) % 2 === 0 ? 12 : 6;
    ctx.fillStyle = "rgba(226, 232, 240, 0.85)";
    ctx.fillRect(cx - 15 - bladeW / 2, dy - 7, bladeW, 2);
    ctx.fillRect(cx + 15 - bladeW / 2, dy - 7, bladeW, 2);
    ctx.fillRect(cx - 13 - bladeW / 2, dy + 2, bladeW, 2);
    ctx.fillRect(cx + 13 - bladeW / 2, dy + 2, bladeW, 2);
  },

  // ---- Paper Airplanes ----
  drawPaperAirplanes(ctx, planes) {
    if (!Array.isArray(planes)) return;
    for (const pl of planes) {
      const t = Math.max(0, Math.min(1, pl.progress || 0));
      const gx = lerp(pl.startX, pl.targetX, t);
      const gy = lerp(pl.startY, pl.targetY, t);
      const arcH = Math.sin(t * Math.PI) * 56;
      const px = gx;
      const py = gy - arcH;

      // Calculate flight tangent angle
      const tPrev = Math.max(0, t - 0.04);
      const prevX = lerp(pl.startX, pl.targetX, tPrev);
      const prevY =
        lerp(pl.startY, pl.targetY, tPrev) - Math.sin(tPrev * Math.PI) * 56;
      const angle = Math.atan2(py - prevY, px - prevX);

      // Dotted slipstream trail
      ctx.fillStyle = "rgba(255, 255, 255, 0.65)";
      for (let k = 1; k <= 5; k++) {
        const kt = Math.max(0, t - k * 0.035);
        const tx = lerp(pl.startX, pl.targetX, kt);
        const ty =
          lerp(pl.startY, pl.targetY, kt) - Math.sin(kt * Math.PI) * 56;
        ctx.fillRect(Math.round(tx - 1), Math.round(ty - 1), 3, 3);
      }

      // Ground shadow
      ctx.fillStyle = "rgba(20, 20, 30, 0.2)";
      ctx.beginPath();
      ctx.ellipse(gx, gy + 16, 8, 3, 0, 0, Math.PI * 2);
      ctx.fill();

      // Crisp folded origami paper dart
      ctx.save();
      ctx.translate(Math.round(px), Math.round(py));
      ctx.rotate(angle);
      // Main upper wing
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.moveTo(13, 0);
      ctx.lineTo(-9, -8);
      ctx.lineTo(-5, 0);
      ctx.closePath();
      ctx.fill();
      // Lower wing
      ctx.fillStyle = "#e2e8f0";
      ctx.beginPath();
      ctx.moveTo(13, 0);
      ctx.lineTo(-9, 8);
      ctx.lineTo(-5, 0);
      ctx.closePath();
      ctx.fill();
      // Center crease fold
      ctx.fillStyle = "#94a3b8";
      ctx.beginPath();
      ctx.moveTo(13, 0);
      ctx.lineTo(-7, 2);
      ctx.lineTo(-5, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }
};
