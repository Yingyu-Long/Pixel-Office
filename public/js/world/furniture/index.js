import { FURNITURE_SPECS } from "../config.js";
import { drawStaticFurniture } from "./static.js";
import { drawAnimatedFurniture } from "./animated.js";

// Pure procedural 16-bit custom furniture & animated showpiece renderer (34 designs).
export function drawFurnitureItem(ctx, item, time = 0, floorWalkers = []) {
  if (!item || !item.variant) return;
  const spec = FURNITURE_SPECS[item.variant];
  if (!spec) return;
  const x = Math.round(item.x || 0);
  const y = Math.round(item.y || 0);
  const w = Math.round(item.w || spec.w);
  const h = Math.round(item.h || spec.h);
  const cx = Math.round(x + w / 2);
  const cy = Math.round(y + h / 2);
  const v = item.variant;

  const r = (rx, ry, rw, rh, col) => {
    ctx.fillStyle = col;
    ctx.fillRect(Math.round(rx), Math.round(ry), Math.round(rw), Math.round(rh));
  };

  const shadowRect = (sx, sy, sw, sh, alpha = 0.22) => {
    ctx.fillStyle = `rgba(18, 14, 12, ${alpha})`;
    ctx.fillRect(Math.round(sx + 3), Math.round(sy + 4), Math.round(sw), Math.round(sh));
  };

  const shadowEllipse = (ex, ey, rx, ry, alpha = 0.24) => {
    ctx.fillStyle = `rgba(18, 14, 12, ${alpha})`;
    ctx.beginPath();
    ctx.ellipse(Math.round(ex), Math.round(ey), rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  };

  if (!drawStaticFurniture(ctx, v, x, y, w, h, cx, cy, r, shadowRect, shadowEllipse)) {
    drawAnimatedFurniture(ctx, v, x, y, w, h, cx, cy, time, floorWalkers, r, shadowRect, shadowEllipse);
  }
}

// Standalone animated furniture preview helper for Pixel Shop try-on stage
function drawFurniturePreview(ctx, variant, time = 0) {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, w, h);

  // Cozy studio pedestal backdrop matching drawAvatarPreview
  const grad = ctx.createRadialGradient(
    w / 2,
    h * 0.56,
    10,
    w / 2,
    h * 0.56,
    w * 0.52,
  );
  grad.addColorStop(0, "#2a3448");
  grad.addColorStop(1, "#111622");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Warm oak preview floor circle
  ctx.fillStyle = "#c89b6e";
  ctx.beginPath();
  ctx.ellipse(w / 2, h * 0.78, w * 0.38, h * 0.11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#8b6240";
  ctx.lineWidth = 3;
  ctx.stroke();

  const spec = FURNITURE_SPECS[variant];
  if (!spec) return;

  // Account for 2.5D vertical headroom on tall pieces so nothing clips at top
  const topHeadroomMap = {
    sakura_bonsai: 16,
    golden_monstera: 18,
    bamboo_screen: 30,
    glass_partition: 28,
    bookshelf_grand: 36,
    trophy_cabinet: 32,
    cat_tree: 14,
    espresso_cart: 22,
    grandfather_clock: 10,
    coral_aquarium: 14,
    hologram_table: 24,
    indoor_sakura_tree: 16,
  };
  const headroom = topHeadroomMap[variant] || 6;
  const visualW = spec.w + (variant === "persian_rug" ? 14 : 6);
  const visualH = spec.h + headroom;
  const scale = Math.min((w - 28) / visualW, (h - 32) / visualH, 2.2);

  ctx.save();
  const drawX = (w - spec.w * scale) / 2;
  const drawY = (h - visualH * scale) / 2 + headroom * scale;
  ctx.translate(Math.round(drawX), Math.round(drawY));
  ctx.scale(scale, scale);
  drawFurnitureItem(
    ctx,
    { kind: "furniture", variant, x: 0, y: 0, w: spec.w, h: spec.h },
    time,
    [],
  );
  ctx.restore();
}

export { drawFurniturePreview };
