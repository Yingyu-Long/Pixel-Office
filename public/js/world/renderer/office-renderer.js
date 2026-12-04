import {
  getWorldW,
  WORLD_H,
  DESKS,
  WINDOWS,
  FURNITURE_SPECS,
  LAYOUT_EXTRAS,
} from "../config.js";
import { lerp, getDaylightInfo } from "../physics.js";
import { drawAvatarSprite } from "../avatar/sprite.js";
import { drawFurnitureItem } from "../furniture/index.js";
import { particleMethods } from "../particles.js";
import { staticMapMethods } from "./static-map.js";
import { propMethods } from "./props.js";
import { npcMethods } from "./npcs.js";
import { overlayMethods } from "./overlays.js";

// Main Procedural 60fps Office Renderer Class
export class OfficeRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.ctx.imageSmoothingEnabled = false;

    // Offscreen static map canvas (rendered once & auto-resized if Rooftop Terrace unlocks)
    this.staticCanvas = document.createElement("canvas");
    this.staticCanvas.width = getWorldW();
    this.staticCanvas.height = WORLD_H;
    this.staticCtx = this.staticCanvas.getContext("2d");
    this.staticCtx.imageSmoothingEnabled = false;

    this.buildStaticMap();

    // Smooth interpolation caches for remote players & NPCs
    this.interpPlayers = new Map();
    this.interpNpcs = new Map();
    this.particles = [];
    this.clickRipple = null;
    this.elevatorOpenRatio = 0;
    this.whiteboardProgress = 0;
    this.lastTickTime = performance.now();
    this.lastAmbientSpawn = 0;
    this.lastTrailSpawn = 0;
    this.lastFeatherSpawn = 0;
    this.rainbowIdx = 0;
    this.buildOverlay = null;

    // Pre-generate deterministic twinkling stars for night windows
    this.stars = [];
    for (let i = 0; i < 42; i++) {
      const win = WINDOWS[i % WINDOWS.length];
      this.stars.push({
        x: win.x + 8 + ((i * 53) % (win.w - 16)),
        y: 22 + ((i * 29) % 30),
        phase: i * 1.17,
      });
    }
  }

  setBuildOverlay(cfg) {
    this.buildOverlay = cfg && cfg.active ? cfg : null;
  }

  // ---- Main 60fps Render Entry Point ----
  // camera: { mode: 'full' | 'follow', x, y, zoom }
  render(worldState, options = {}) {
    const now = performance.now();
    const dt = Math.min(0.1, (now - this.lastTickTime) / 1000);
    this.lastTickTime = now;

    const ctx = this.ctx;
    const cw = this.canvas.width;
    const ch = this.canvas.height;
    ctx.imageSmoothingEnabled = false;

    const worldW = getWorldW();
    if (this.staticCanvas.width !== worldW) {
      this.staticCanvas.width = worldW;
      this.staticCtx.imageSmoothingEnabled = false;
      this.buildStaticMap();
    }

    // Dark outer frame
    ctx.fillStyle = "#0e1118";
    ctx.fillRect(0, 0, cw, ch);

    // Compute responsive transform (either full 1600/2080x900 fit or Follow-Me zoomed camera)
    const fitScale = Math.min(cw / worldW, ch / WORLD_H);
    let scale = fitScale;
    let offsetX = (cw - worldW * scale) / 2;
    let offsetY = (ch - WORLD_H * scale) / 2;

    const cam = options.camera;
    if (
      cam &&
      (cam.mode === "follow" || cam.mode === "build") &&
      Number.isFinite(cam.x) &&
      Number.isFinite(cam.y)
    ) {
      const desiredZoom = Math.max(1, cam.zoom || (cam.mode === "build" ? 1 : 1.9));
      if (desiredZoom > 1.001) {
        scale = fitScale * desiredZoom;
        const viewW = cw / scale;
        const viewH = ch / scale;
        const halfW = viewW / 2;
        const halfH = viewH / 2;

        const clampedX =
          viewW >= worldW
            ? worldW / 2
            : Math.max(halfW, Math.min(worldW - halfW, cam.x));
        const clampedY =
          viewH >= WORLD_H
            ? WORLD_H / 2
            : Math.max(halfH, Math.min(WORLD_H - halfH, cam.y));
        offsetX = cw / 2 - clampedX * scale;
        offsetY = ch / 2 - clampedY * scale;
      }
    }

    // Store last transform for accurate click-to-walk screen->world projection
    this.lastTransform = { scale, offsetX, offsetY };
    this.lastViewHalf = {
      x: Math.min(worldW / 2, cw / (2 * scale)),
      y: Math.min(WORLD_H / 2, ch / (2 * scale)),
    };

    ctx.save();
    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);
    ctx.beginPath();
    ctx.rect(0, 0, worldW, WORLD_H);
    ctx.clip();

    const state = worldState || {
      players: [],
      npcs: [],
      planes: [],
      elevatorOpen: false,
      meetingActive: false,
    };
    const localPlayer = options.localPlayer || null;
    const localId = localPlayer ? localPlayer.id : null;
    const daylight = getDaylightInfo(new Date());

    // 1. Blit pre-rendered static map
    ctx.drawImage(this.staticCanvas, 0, 0);

    // 2. Dynamic architectural elements & Floor-layer Decor (Editable Rugs + Department Signs)
    this.drawWindows(ctx, now, daylight);
    this.drawElevator(ctx, dt, !!state.elevatorOpen, now);
    this.drawEspressoMachine(ctx, now);
    this.drawWhiteboard(ctx, dt, !!state.meetingActive, now);
    for (const item of LAYOUT_EXTRAS.decor) {
      if (item && item.kind === "rug") this.drawDynamicRug(ctx, item);
    }

    // 3. Smoothly interpolate remote players & merge local predicted player
    const renderPlayers = [];
    const seenIds = new Set();
    const occupiedDesks = new Set();

    if (localPlayer) {
      seenIds.add(localPlayer.id);
      renderPlayers.push(localPlayer);
      if (localPlayer.state === "working" && localPlayer.deskId >= 0) {
        occupiedDesks.add(localPlayer.deskId);
      }
    }

    for (const rp of state.players || []) {
      if (rp.id === localId) {
        // Attach server-confirmed chat/emote onto local rendered player
        if (localPlayer) {
          localPlayer.chat = rp.chat;
          localPlayer.emote = rp.emote;
        }
        continue;
      }
      seenIds.add(rp.id);
      let ip = this.interpPlayers.get(rp.id);
      if (!ip) {
        ip = { ...rp };
        this.interpPlayers.set(rp.id, ip);
      } else {
        const factor = Math.min(1, dt * 15);
        ip.x = lerp(ip.x, rp.x, factor);
        ip.y = lerp(ip.y, rp.y, factor);
        ip.dir = rp.dir;
        ip.state = rp.state;
        ip.deskId = rp.deskId;
        ip.name = rp.name;
        ip.hairStyle = rp.hairStyle;
        ip.hairColor = rp.hairColor;
        ip.shirtColor = rp.shirtColor;
        ip.skinColor = rp.skinColor;
        ip.outfitStyle = rp.outfitStyle || "tee";
        ip.accessory = rp.accessory || "none";
        ip.trail = rp.trail || "none";
        ip.chat = rp.chat;
        ip.emote = rp.emote;
      }
      renderPlayers.push(ip);
      if (ip.state === "working" && ip.deskId >= 0) {
        occupiedDesks.add(ip.deskId);
      }
    }

    // Prune disconnected players from interpolation map
    for (const id of this.interpPlayers.keys()) {
      if (!seenIds.has(id)) this.interpPlayers.delete(id);
    }

    // Smoothly interpolate NPCs
    const renderNpcs = [];
    for (const rn of state.npcs || []) {
      let inp = this.interpNpcs.get(rn.id);
      if (!inp) {
        inp = { ...rn };
        this.interpNpcs.set(rn.id, inp);
      } else {
        const factor = Math.min(1, dt * 14);
        inp.x = lerp(inp.x, rn.x, factor);
        inp.y = lerp(inp.y, rn.y, factor);
        if (rn.z != null) inp.z = lerp(inp.z || rn.z, rn.z, factor);
        inp.dir = rn.dir;
        inp.state = rn.state;
        inp.angle = rn.angle;
        inp.carryingCoffee = rn.carryingCoffee;
      }
      renderNpcs.push(inp);
    }

    // Floor-layer Custom Shop Furniture (rugs, zen garden, arcane sigil, interactive LED dance floor) + Signs
    const floorWalkers = renderPlayers.concat(
      renderNpcs.filter((n) => n && n.type !== "drone"),
    );
    for (const item of LAYOUT_EXTRAS.decor) {
      if (item && item.kind === "furniture") {
        const spec = FURNITURE_SPECS[item.variant];
        if (spec && spec.layer === "floor") {
          drawFurnitureItem(ctx, item, now, floorWalkers);
        }
      }
    }
    for (const note of LAYOUT_EXTRAS.notes) {
      if (note) this.drawNotePlaque(ctx, note);
    }

    // Draw Ping-Pong & Arcade animations
    this.drawArcadeAndPingPong(ctx, renderPlayers, now);

    // Lightweight walking trail particle emissions (~13Hz while walking)
    if (now - this.lastTrailSpawn > 75) {
      this.lastTrailSpawn = now;
      for (const p of renderPlayers) {
        if (p.state === "walk" && p.trail && p.trail !== "none") {
          this.spawnTrailParticle(p.x, p.y, p.trail);
        }
      }
    }

    // Angel Wings slow-falling white pixel feather drop every ~900ms while walking
    if (now - this.lastFeatherSpawn > 900) {
      this.lastFeatherSpawn = now;
      for (const p of renderPlayers) {
        if (
          p.state === "walk" &&
          p.accessory === "angel_wings" &&
          this.particles.length < 260
        ) {
          this.particles.push({
            kind: "feather",
            x: p.x + (Math.random() - 0.5) * 14,
            y: p.y - 16,
            vx: (Math.random() - 0.5) * 8,
            vy: 14,
            gravity: 0,
            size: 5,
            color: "#ffffff",
            life: 0,
            maxLife: 1.35,
          });
        }
      }
    }

    // Ambient periodic particle emissions (espresso steam, coffee drinker hearts, Mochi purr hearts)
    if (now - this.lastAmbientSpawn > 340) {
      this.lastAmbientSpawn = now;
      this.spawnSteam(1235, 96);
      this.spawnSteam(1260, 96);
      for (const p of renderPlayers) {
        if (p.state === "drinking_coffee") {
          this.spawnSteam(p.x + 10, p.y - 26);
          if (Math.random() < 0.45) this.spawnHeart(p.x, p.y - 38);
        } else if (p.state === "working" && Math.random() < 0.25) {
          this.spawnSparkle(p.x, p.y - 24, "#74c0fc");
        }
      }
      for (const n of renderNpcs) {
        if (n.type === "cat" && n.state === "purr") {
          this.spawnHeart(n.x, n.y - 20);
        } else if (n.type === "roomba" && Math.random() < 0.35) {
          this.spawnSparkle(n.x, n.y + 4, "#5eead4");
        } else if (n.type === "drone" && n.carryingCoffee) {
          this.spawnSteam(n.x, n.y - (n.z || 28) + 8);
        }
      }
    }

    // 4. Floor-level NPC (Roomba) & Chairs
    for (const d of DESKS) {
      this.drawChair(ctx, d);
    }
    for (const n of renderNpcs) {
      if (n.type === "roomba") this.drawRoomba(ctx, n, now);
    }

    // 5. Depth-Sorted 2.5D Layer (Desks + Editable Plants + Players + Mochi)
    const drawables = [];
    for (const d of DESKS) {
      const sortY =
        d.sitDir === "down"
          ? d.y + 20
          : d.sitDir === "up"
            ? d.y + d.h - 4
            : d.y + d.h / 2;
      drawables.push({
        sortY,
        draw: () => this.drawDesk(ctx, d, occupiedDesks.has(d.id), now),
      });
    }
    for (const item of LAYOUT_EXTRAS.decor) {
      if (item && item.kind === "plant") {
        drawables.push({
          sortY: item.y + 8,
          draw: () =>
            this.drawPlant(ctx, item.x, item.y, item.variant || "tall"),
        });
      } else if (item && item.kind === "furniture") {
        const spec = FURNITURE_SPECS[item.variant];
        if (spec && spec.layer !== "floor") {
          const fh = item.h || spec.h;
          const sortY =
            item.variant === "indoor_sakura_tree"
              ? item.y + fh - 10
              : item.y + fh / 2;
          drawables.push({
            sortY,
            draw: () => drawFurnitureItem(ctx, item, now),
          });
        }
      }
    }
    for (const p of renderPlayers) {
      drawables.push({
        sortY: p.y,
        draw: () =>
          drawAvatarSprite(ctx, p, p.x, p.y, {
            scale: 2,
            dir: p.dir,
            state: p.state,
            emote: p.emote ? p.emote.type : null,
            time: now,
          }),
      });
    }
    for (const n of renderNpcs) {
      if (n.type === "cat") {
        drawables.push({
          sortY: n.y,
          draw: () => this.drawMochi(ctx, n, now),
        });
      }
    }

    drawables.sort((a, b) => a.sortY - b.sortY);
    for (let i = 0; i < drawables.length; i++) {
      drawables[i].draw();
    }

    // 6. Translucent Glass Meeting Room Partition Walls
    this.drawGlassWalls(ctx, !!state.meetingActive);

    // 7. Airborne Entities (Coffee Drone & Paper Airplanes)
    for (const n of renderNpcs) {
      if (n.type === "drone") this.drawCoffeeDrone(ctx, n, now);
    }
    this.drawPaperAirplanes(ctx, state.planes);

    // 8. World Particles (Steam, Hearts, Trails, Confetti, Click Ripple)
    this.updateAndDrawParticles(ctx, dt);

    // 9. Dynamic Time-of-Day Ambient Lighting Overlay
    this.drawLightingOverlay(ctx, daylight, occupiedDesks, now);

    // 10. Crisp Desk Nameplates (drawn after lighting for sharp legibility on /play and /tv)
    for (const d of DESKS) {
      if (d.label) this.drawDeskNameplate(ctx, d);
    }

    // 11. Build Mode Architectural Grid, Selection & Placement Ghost
    if (this.buildOverlay && this.buildOverlay.active) {
      this.drawBuildOverlay(ctx, now);
    }

    // 12. Crisp Floating Name Badges, Emotes & Speech Bubbles (drawn on top)
    for (const p of renderPlayers) {
      this.drawPlayerOverlays(ctx, p, p.id === localId, now);
    }

    ctx.restore();
  }

  // Convert canvas mouse/touch client coordinates -> logical 1600x900 world coordinates
  screenToWorld(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const dprX = this.canvas.width / rect.width;
    const dprY = this.canvas.height / rect.height;
    const cx = (clientX - rect.left) * dprX;
    const cy = (clientY - rect.top) * dprY;
    const tf = this.lastTransform || { scale: 1, offsetX: 0, offsetY: 0 };
    return {
      x: (cx - tf.offsetX) / tf.scale,
      y: (cy - tf.offsetY) / tf.scale,
    };
  }
}

Object.assign(
  OfficeRenderer.prototype,
  staticMapMethods,
  propMethods,
  npcMethods,
  overlayMethods,
  particleMethods,
);
