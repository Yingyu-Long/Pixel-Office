import { createPlayContext, PREVIEW_DIRS, getZoneName } from "./context.js";
import { initAuthStudio } from "./auth-studio.js";
import { initCompanyAndSocial } from "./company-social.js";
import { initShopModal } from "./shop-modal.js";
import { initBuildMode } from "./build-mode.js";
import { initNetwork } from "./network.js";
import { initInputAndChat } from "./input-chat.js";

const ctx = createPlayContext();
initAuthStudio(ctx);
initCompanyAndSocial(ctx);
initShopModal(ctx);
initBuildMode(ctx);
initNetwork(ctx);
initInputAndChat(ctx);

ctx.actions.connectWs();
ctx.actions.bootstrapSession();

const { OfficeWorld, dom, renderer, state, actions } = ctx;

let lastFrameTime = performance.now();
let lastNetSentAt = 0;
let lastZoneLabel = "";

function updateLocalPlayer(dt, now) {
  if (!state.hasJoined || !state.isSynced) return;

  const lp = state.localPlayer;
  const keyX = (state.keys.right ? 1 : 0) - (state.keys.left ? 1 : 0);
  const keyY = (state.keys.down ? 1 : 0) - (state.keys.up ? 1 : 0);
  const joyX = state.joystickVec ? state.joystickVec.x : 0;
  const joyY = state.joystickVec ? state.joystickVec.y : 0;
  const moveX = keyX + joyX;
  const moveY = keyY + joyY;
  const moveMag = Math.hypot(moveX, moveY);
  const speed = 185;
  let moving = false;

  if (!actions.isModalOrTyping() && moveMag > 0.01) {
    state.walkPath = [];
    if (lp.state === "working") {
      state.ignoreDeskId = lp.deskId;
      state.ignoreDeskUntil = now + 550;
      lp.deskId = -1;
    }

    const clampedMag = Math.min(1, moveMag);
    const next = OfficeWorld.resolveMovement(
      lp.x,
      lp.y,
      (moveX / moveMag) * clampedMag * speed * dt,
      (moveY / moveMag) * clampedMag * speed * dt,
    );
    lp.x = next.x;
    lp.y = next.y;
    lp.dir = Math.abs(moveX) >= Math.abs(moveY) ? (moveX > 0 ? "right" : "left") : moveY > 0 ? "down" : "up";
    lp.state = "walk";
    moving = true;
  } else if (state.walkPath.length > 0) {
    const wp = state.walkPath[0];
    const dx = wp.x - lp.x;
    const dy = wp.y - lp.y;
    const dist = Math.hypot(dx, dy);
    const step = speed * dt;

    if (dist <= step + 2) {
      lp.x = wp.x;
      lp.y = wp.y;
      state.walkPath.shift();
    } else {
      const next = OfficeWorld.resolveMovement(lp.x, lp.y, (dx / dist) * step, (dy / dist) * step);
      lp.x = next.x;
      lp.y = next.y;
      lp.dir = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up";
      lp.state = "walk";
      moving = true;
    }
  }

  const activeIgnoreDesk = now < state.ignoreDeskUntil ? state.ignoreDeskId : -1;
  const playersList = state.worldState && state.worldState.players ? state.worldState.players : [];
  const hit = OfficeWorld.detectInteraction(lp.x, lp.y, playersList, lp.id, activeIgnoreDesk);

  if (hit && hit.type === "chair") {
    const nearCenter = Math.hypot(lp.x - hit.x, lp.y - hit.y) < 12;
    if (!moving || (state.walkPath.length === 0 && nearCenter)) {
      lp.x = hit.x;
      lp.y = hit.y;
      lp.dir = hit.dir;
      lp.state = "working";
      lp.deskId = hit.deskId;
      state.walkPath = [];
      moving = false;
    }
  } else if (!moving) {
    if (lp.state === "working") {
      const desk = OfficeWorld.DESKS.find((d) => d.id === lp.deskId);
      if (!desk || Math.hypot(lp.x - desk.chairX, lp.y - desk.chairY) > 20) {
        lp.deskId = -1;
        lp.state = "idle";
      }
    } else if (hit && hit.type === "coffee") {
      lp.state = "drinking_coffee";
      lp.dir = "down";
      lp.deskId = -1;
    } else if (hit && hit.type === "arcade") {
      lp.state = "playing";
      lp.deskId = -1;
    } else {
      lp.state = "idle";
      lp.deskId = -1;
    }
  }

  const camLerp = 1 - Math.exp(-8 * dt);
  state.camX += (lp.x - state.camX) * camLerp;
  state.camY += (lp.y - state.camY) * camLerp;

  const zLabel = getZoneName(lp.x, lp.y);
  if (zLabel !== lastZoneLabel) {
    lastZoneLabel = zLabel;
    dom.zoneBadge.textContent = zLabel;
  }

  if (now - lastNetSentAt >= 50) {
    lastNetSentAt = now;
    actions.sendWs({
      type: "move",
      x: Math.round(lp.x * 10) / 10,
      y: Math.round(lp.y * 10) / 10,
      dir: lp.dir,
      state: lp.state,
      deskId: lp.deskId,
    });
  }
}

function frameLoop(now) {
  const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTime) / 1000));
  lastFrameTime = now;

  updateLocalPlayer(dt, now);

  const zoom = window.innerWidth < 680 ? 2.25 : 1.85;
  const cameraOpt = state.buildMode
    ? {
        mode: "build",
        x: state.buildCamera.x,
        y: state.buildCamera.y,
        zoom: state.buildCamera.zoom,
      }
    : {
        mode: state.cameraMode,
        x: state.camX,
        y: state.camY,
        zoom,
      };
  renderer.render(state.worldState, {
    localPlayer: state.hasJoined && state.isSynced ? state.localPlayer : null,
    camera: cameraOpt,
  });

  if (!dom.studioBackdrop.classList.contains("hidden")) {
    if (state.currentModalMode === "welcomeBack" && state.currentAccount) {
      OfficeWorld.drawAvatarPreview(dom.welcomePreviewCtx, state.currentAccount.avatar, now, "down");
    } else if (dom.avatarStudioNode.style.display !== "none") {
      OfficeWorld.drawAvatarPreview(
        dom.previewCtx,
        state.avatarDraft,
        now,
        PREVIEW_DIRS[state.previewDirIdx],
      );
    }
  }

  if (dom.shopBackdrop.classList.contains("open")) {
    if (
      state.shopPreviewOverride &&
      state.shopPreviewOverride.itemType === "furniture" &&
      typeof OfficeWorld.drawFurniturePreview === "function"
    ) {
      OfficeWorld.drawFurniturePreview(dom.shopPreviewCtx, state.shopPreviewOverride.value, now);
    } else {
      OfficeWorld.drawAvatarPreview(
        dom.shopPreviewCtx,
        actions.getShopPreviewAvatar(),
        now,
        PREVIEW_DIRS[state.shopPreviewDirIdx],
      );
    }
  }

  requestAnimationFrame(frameLoop);
}

requestAnimationFrame(frameLoop);
