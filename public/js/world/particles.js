// Shared 16-bit particle glyph renderer & OfficeRenderer particle system methods.
// Shared 16-bit particle glyph renderer (used by both live OfficeRenderer & Shop Try-On Preview)
function drawStyledParticle(ctx, kind, x, y, size, color, lifeRatio = 0) {
  const px = Math.round(x);
  const py = Math.round(y);
  if (kind === "heart") {
    ctx.fillStyle = color;
    ctx.fillRect(px - 3, py - 2, 3, 3);
    ctx.fillRect(px + 1, py - 2, 3, 3);
    ctx.fillRect(px - 2, py, 5, 3);
    ctx.fillRect(px - 1, py + 2, 3, 2);
  } else if (kind === "bubble") {
    const r = Math.max(3, Math.round(size));
    ctx.fillStyle = "rgba(186, 230, 253, 0.25)";
    ctx.fillRect(px - r + 1, py - r + 1, r * 2 - 2, r * 2 - 2);
    ctx.fillStyle = color;
    ctx.fillRect(px - r + 1, py - r, r * 2 - 2, 1);
    ctx.fillRect(px - r + 1, py + r - 1, r * 2 - 2, 1);
    ctx.fillRect(px - r, py - r + 1, 1, r * 2 - 2);
    ctx.fillRect(px + r - 1, py - r + 1, 1, r * 2 - 2);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(px - r + 2, py - r + 2, 2, 2);
  } else if (kind === "leaf") {
    ctx.fillStyle = color;
    ctx.fillRect(px - 3, py - 1, 6, 3);
    ctx.fillRect(px - 2, py - 2, 4, 5);
    ctx.fillStyle = "#78350f";
    ctx.fillRect(px - 4, py, 2, 1);
  } else if (kind === "paw") {
    ctx.fillStyle = color;
    ctx.fillRect(px - 2, py, 4, 3);
    ctx.fillRect(px - 3, py - 3, 2, 2);
    ctx.fillRect(px - 1, py - 4, 2, 2);
    ctx.fillRect(px + 1, py - 3, 2, 2);
  } else if (kind === "petal") {
    ctx.fillStyle = color;
    ctx.fillRect(px - 2, py - 1, 5, 3);
    ctx.fillRect(px - 1, py - 2, 3, 2);
    ctx.fillStyle = "#fff1f2";
    ctx.fillRect(px - 1, py - 1, 2, 1);
  } else if (kind === "snow") {
    ctx.fillStyle = color;
    ctx.fillRect(px - 3, py, 7, 1);
    ctx.fillRect(px, py - 3, 1, 7);
    ctx.fillStyle = "#bae6fd";
    ctx.fillRect(px - 1, py - 1, 3, 3);
  } else if (kind === "note") {
    ctx.fillStyle = color;
    ctx.fillRect(px - 2, py + 1, 3, 3);
    ctx.fillRect(px, py - 4, 1, 6);
    ctx.fillRect(px + 1, py - 4, 3, 2);
  } else if (kind === "glitch") {
    const w = Math.max(8, Math.round(size * 2.6));
    ctx.fillStyle = color;
    ctx.fillRect(px - Math.round(w / 2), py, w, 2);
    ctx.fillStyle = color === "#22d3ee" ? "#f472b6" : "#22d3ee";
    ctx.fillRect(px - Math.round(w / 2) + 3, py + 2, Math.max(4, w - 4), 1);
  } else if (kind === "flame") {
    const fc =
      lifeRatio < 0.25
        ? "#fef9c3"
        : lifeRatio < 0.55
          ? "#facc15"
          : lifeRatio < 0.8
            ? "#fb923c"
            : "#ef4444";
    const sz = Math.max(2, Math.round(size * (1.15 - lifeRatio * 0.55)));
    ctx.fillStyle = fc;
    ctx.fillRect(px - Math.round(sz / 2), py - Math.round(sz / 2), sz, sz);
    if (lifeRatio < 0.45) {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(px - 1, py - 1, 2, 2);
    }
  } else if (kind === "steam") {
    ctx.fillStyle = color;
    const sz = Math.round(size * (0.7 + lifeRatio * 0.8));
    ctx.fillRect(Math.round(px - sz / 2), Math.round(py - sz / 2), sz, sz);
  } else if (kind === "feather") {
    ctx.fillStyle = color;
    ctx.fillRect(px - 2, py, 5, 2);
    ctx.fillStyle = "#dbeafe";
    ctx.fillRect(px - 1, py + 1, 3, 1);
  } else {
    ctx.fillStyle = color;
    ctx.fillRect(px, py, size, size);
  }
}

const particleMethods = {
  // ---- Particles (Confetti, Steam, Hearts, Sparkles) ----
  spawnConfetti(x, y) {
    const colors = [
      "#ff6b6b",
      "#ffd43b",
      "#51cf66",
      "#339af0",
      "#cc5de8",
      "#ff922b",
      "#20c997",
    ];
    for (let i = 0; i < 24; i++) {
      const ang = (Math.PI * 2 * i) / 24 + (Math.random() - 0.5) * 0.4;
      const speed = 45 + Math.random() * 95;
      this.particles.push({
        kind: "confetti",
        x,
        y,
        vx: Math.cos(ang) * speed,
        vy: Math.sin(ang) * speed - 50,
        gravity: 170,
        size: 4 + (i % 3),
        color: colors[i % colors.length],
        life: 0,
        maxLife: 0.9 + Math.random() * 0.5,
      });
    }
  },

  spawnSparkle(x, y, color = "#ffe066") {
    this.particles.push({
      kind: "sparkle",
      x: x + (Math.random() - 0.5) * 16,
      y: y + (Math.random() - 0.5) * 10,
      vx: (Math.random() - 0.5) * 12,
      vy: -18 - Math.random() * 14,
      gravity: 0,
      size: 4,
      color,
      life: 0,
      maxLife: 0.75,
    });
  },

  spawnSteam(x, y) {
    this.particles.push({
      kind: "steam",
      x: x + (Math.random() - 0.5) * 10,
      y,
      vx: (Math.random() - 0.5) * 8,
      vy: -22 - Math.random() * 10,
      gravity: 0,
      size: 5,
      color: "#ffffff",
      life: 0,
      maxLife: 1.15,
    });
  },

  spawnHeart(x, y) {
    this.particles.push({
      kind: "heart",
      x: x + (Math.random() - 0.5) * 14,
      y,
      vx: (Math.random() - 0.5) * 10,
      vy: -28,
      gravity: 0,
      size: 6,
      color: "#ff6b8b",
      life: 0,
      maxLife: 1.25,
    });
  },

  spawnTrailParticle(x, y, trail) {
    if (this.particles.length > 260) return;
    if (trail === "sparkles") {
      const cols = ["#fef08a", "#38bdf8", "#ffffff", "#f5b942"];
      this.particles.push({
        kind: "sparkle",
        x: x + (Math.random() - 0.5) * 12,
        y: y - 2 + (Math.random() - 0.5) * 6,
        vx: (Math.random() - 0.5) * 14,
        vy: -14 - Math.random() * 14,
        gravity: 0,
        size: Math.random() < 0.5 ? 3 : 4,
        color: cols[Math.floor(Math.random() * cols.length)],
        life: 0,
        maxLife: 0.55,
      });
    } else if (trail === "hearts") {
      this.particles.push({
        kind: "heart",
        x: x + (Math.random() - 0.5) * 10,
        y: y - 4,
        vx: (Math.random() - 0.5) * 10,
        vy: -20 - Math.random() * 10,
        gravity: 0,
        size: 5,
        color: Math.random() < 0.5 ? "#fb7185" : "#fda4af",
        life: 0,
        maxLife: 0.72,
      });
    } else if (trail === "rainbow") {
      const rainbow = [
        "#f87171",
        "#fb923c",
        "#facc15",
        "#4ade80",
        "#38bdf8",
        "#c084fc",
      ];
      const color = rainbow[this.rainbowIdx++ % rainbow.length];
      this.particles.push({
        kind: "sparkle",
        x: x + (Math.random() - 0.5) * 6,
        y: y - 1 + (Math.random() - 0.5) * 4,
        vx: (Math.random() - 0.5) * 6,
        vy: -5,
        gravity: 0,
        size: 5,
        color,
        life: 0,
        maxLife: 0.62,
      });
    } else if (trail === "bubbles") {
      const cols = ["#bae6fd", "#67e8f9", "#e0f2fe"];
      this.particles.push({
        kind: "bubble",
        x: x + (Math.random() - 0.5) * 12,
        y: y - 2,
        vx: (Math.random() - 0.5) * 14,
        vy: -22 - Math.random() * 14,
        gravity: 0,
        size: 3 + (Math.random() < 0.45 ? 1 : 0),
        color: cols[Math.floor(Math.random() * cols.length)],
        life: 0,
        maxLife: 0.85,
      });
    } else if (trail === "leaves") {
      const cols = ["#f59e0b", "#ea580c", "#b45309", "#facc15"];
      this.particles.push({
        kind: "leaf",
        x: x + (Math.random() - 0.5) * 12,
        y: y - 6,
        vx: (Math.random() - 0.5) * 26,
        vy: -12 + Math.random() * 10,
        gravity: 28,
        size: 5,
        color: cols[Math.floor(Math.random() * cols.length)],
        life: 0,
        maxLife: 0.82,
      });
    } else if (trail === "pawprints") {
      // Mochi orange tabby paw prints lingering neatly along floor
      this.particles.push({
        kind: "paw",
        x: x + (Math.random() - 0.5) * 8,
        y: y + 1 + (Math.random() - 0.5) * 4,
        vx: 0,
        vy: 0,
        gravity: 0,
        size: 5,
        color: Math.random() < 0.5 ? "#eb8934" : "#d97706",
        life: 0,
        maxLife: 1.05,
      });
    } else if (trail === "petals") {
      const cols = ["#fbcfe8", "#f9a8d4", "#f472b6"];
      this.particles.push({
        kind: "petal",
        x: x + (Math.random() - 0.5) * 14,
        y: y - 8,
        vx: 10 + (Math.random() - 0.5) * 20,
        vy: -16 + Math.random() * 8,
        gravity: 16,
        size: 5,
        color: cols[Math.floor(Math.random() * cols.length)],
        life: 0,
        maxLife: 0.92,
      });
    } else if (trail === "snow") {
      const cols = ["#ffffff", "#e0f2fe"];
      this.particles.push({
        kind: "snow",
        x: x + (Math.random() - 0.5) * 16,
        y: y - 10 + (Math.random() - 0.5) * 6,
        vx: (Math.random() - 0.5) * 14,
        vy: 10 + Math.random() * 12,
        gravity: 0,
        size: 5,
        color: cols[Math.floor(Math.random() * cols.length)],
        life: 0,
        maxLife: 0.9,
      });
    } else if (trail === "notes") {
      const cols = ["#38bdf8", "#f472b6", "#a78bfa", "#4ade80"];
      this.particles.push({
        kind: "note",
        x: x + (Math.random() - 0.5) * 12,
        y: y - 6,
        vx: (Math.random() - 0.5) * 12,
        vy: -26 - Math.random() * 10,
        gravity: 0,
        size: 5,
        color: cols[Math.floor(Math.random() * cols.length)],
        life: 0,
        maxLife: 0.8,
      });
    } else if (trail === "glitch") {
      this.particles.push({
        kind: "glitch",
        x: x + (Math.random() - 0.5) * 16,
        y: y - 4 + (Math.random() - 0.5) * 10,
        vx: (Math.random() - 0.5) * 32,
        vy: (Math.random() - 0.5) * 8,
        gravity: 0,
        size: 4 + Math.random() * 3,
        color: Math.random() < 0.5 ? "#22d3ee" : "#f472b6",
        life: 0,
        maxLife: 0.36,
      });
    } else if (trail === "flames") {
      this.particles.push({
        kind: "flame",
        x: x + (Math.random() - 0.5) * 10,
        y: y - 1,
        vx: (Math.random() - 0.5) * 20,
        vy: -24 - Math.random() * 18,
        gravity: 0,
        size: 6,
        color: "#facc15",
        life: 0,
        maxLife: 0.48,
      });
    }
  },

  setClickRipple(x, y) {
    this.clickRipple = { x, y, life: 0, maxLife: 0.55 };
  },

  updateAndDrawParticles(ctx, dt) {
    // Click-to-walk ground ripple
    if (this.clickRipple) {
      this.clickRipple.life += dt;
      const p = this.clickRipple.life / this.clickRipple.maxLife;
      if (p >= 1) {
        this.clickRipple = null;
      } else {
        ctx.save();
        ctx.strokeStyle = `rgba(96, 215, 255, ${(1 - p).toFixed(2)})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(
          this.clickRipple.x,
          this.clickRipple.y,
          6 + p * 22,
          3 + p * 10,
          0,
          0,
          Math.PI * 2,
        );
        ctx.stroke();
        ctx.restore();
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life += dt;
      if (pt.life >= pt.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      pt.vy += pt.gravity * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;

      const lifeRatio = pt.life / pt.maxLife;
      const alpha = 1 - lifeRatio;
      ctx.save();
      ctx.globalAlpha = alpha;
      drawStyledParticle(
        ctx,
        pt.kind,
        pt.x,
        pt.y,
        pt.size,
        pt.color,
        lifeRatio,
      );
      ctx.restore();
    }
  }
};

export { drawStyledParticle, particleMethods };
