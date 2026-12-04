import { escapeHtml } from "../shared/utils.js";
import { getZoneName } from "./context.js";
import { DESK_DIRS, snap20 } from "./build-mode.js";

export function initInputAndChat(ctx) {
  const { OfficeWorld, dom, renderer, state, actions, showToast } = ctx;

  function isTextInputFocused() {
    const el = document.activeElement;
    return Boolean(el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA"));
  }

  function isModalOrTyping() {
    return (
      !dom.studioBackdrop.classList.contains("hidden") ||
      dom.shopBackdrop.classList.contains("open") ||
      dom.bankBackdrop.classList.contains("open") ||
      state.buildMode ||
      isTextInputFocused()
    );
  }

  window.addEventListener("keydown", (e) => {
    if (dom.bankBackdrop.classList.contains("open")) {
      if (e.key === "Escape") actions.closeBankModal();
      return;
    }
    if (dom.shopBackdrop.classList.contains("open")) {
      if (e.key === "Escape") actions.closeShopModal();
      return;
    }
    if (!dom.studioBackdrop.classList.contains("hidden")) return;

    if (state.buildMode) {
      if (isTextInputFocused()) {
        if (e.key === "Escape") document.activeElement.blur();
        return;
      }
      if (e.key === "Escape") {
        if (state.selectedItem) {
          state.selectedItem = null;
          actions.renderBuildInspector();
          actions.syncBuildOverlay();
        } else {
          actions.setBuildMode(false);
        }
        return;
      }
      const k = e.key.toLowerCase();
      if (k === "r") {
        e.preventDefault();
        if (state.selectedItem && state.selectedItem.kind === "desk") {
          actions.rotateSelectedDesk();
        } else if (state.buildTool === "add_desk") {
          const idx = DESK_DIRS.indexOf(state.buildOpts.deskDir);
          state.buildOpts.deskDir = DESK_DIRS[(idx + 1) % DESK_DIRS.length];
          if (state.buildHoverGhost && state.buildHoverGhost.kind === "desk") {
            state.buildHoverGhost.sitDir = state.buildOpts.deskDir;
          }
          actions.renderBuildSubOptions();
          actions.syncBuildOverlay();
        }
        return;
      }
      if ((e.key === "Delete" || e.key === "Backspace") && state.selectedItem) {
        e.preventDefault();
        actions.deleteSelectedItem();
        return;
      }
      return;
    }

    if (e.key === "Escape") {
      dom.planePicker.classList.remove("open");
      if (typeof actions.closeSocialPopovers === "function") actions.closeSocialPopovers();
      if (typeof actions.closeMobileMenu === "function") actions.closeMobileMenu();
      if (typeof actions.closeAdminPinPopover === "function") actions.closeAdminPinPopover();
      setChatOpen(false);
      if (document.activeElement === dom.chatInput) dom.chatInput.blur();
      return;
    }

    if (e.key === "Enter" && !isTextInputFocused()) {
      e.preventDefault();
      setChatOpen(true);
      dom.chatInput.focus();
      return;
    }

    if (isTextInputFocused()) return;

    const k = e.key.toLowerCase();
    if (k === "w" || e.key === "ArrowUp") { state.keys.up = true; e.preventDefault(); }
    if (k === "s" || e.key === "ArrowDown") { state.keys.down = true; e.preventDefault(); }
    if (k === "a" || e.key === "ArrowLeft") { state.keys.left = true; e.preventDefault(); }
    if (k === "d" || e.key === "ArrowRight") { state.keys.right = true; e.preventDefault(); }
  });

  window.addEventListener("keyup", (e) => {
    const k = e.key.toLowerCase();
    if (k === "w" || e.key === "ArrowUp") state.keys.up = false;
    if (k === "s" || e.key === "ArrowDown") state.keys.down = false;
    if (k === "a" || e.key === "ArrowLeft") state.keys.left = false;
    if (k === "d" || e.key === "ArrowRight") state.keys.right = false;
  });

  window.addEventListener("blur", () => {
    state.keys.up = state.keys.down = state.keys.left = state.keys.right = false;
    resetJoystick();
  });

  // ---- Mobile Keyboard VisualViewport Anchoring & Collapsible Chat ----
  function syncKeyboardInset() {
    if (!window.visualViewport) {
      document.documentElement.style.setProperty("--kb-offset", "0px");
      return;
    }
    const vv = window.visualViewport;
    const kb = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop));
    document.documentElement.style.setProperty("--kb-offset", `${kb}px`);
  }

  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", syncKeyboardInset);
    window.visualViewport.addEventListener("scroll", syncKeyboardInset);
    syncKeyboardInset();
  }

  function setChatOpen(open) {
    const next = Boolean(open);
    state.chatOpen = next;
    document.body.classList.toggle("chat-open", next);
    if (dom.chatToggleBtn) {
      dom.chatToggleBtn.setAttribute("aria-expanded", next ? "true" : "false");
    }
    if (next) {
      dom.planePicker.classList.remove("open");
      if (typeof actions.closeSocialPopovers === "function") actions.closeSocialPopovers();
      if (typeof actions.closeMobileMenu === "function") actions.closeMobileMenu();
      resetJoystick();
      setTimeout(() => {
        if (dom.chatInput) dom.chatInput.focus();
        syncKeyboardInset();
      }, 20);
    } else if (document.activeElement === dom.chatInput) {
      dom.chatInput.blur();
    }
  }

  if (dom.chatToggleBtn) {
    dom.chatToggleBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (!state.hasJoined) return;
      setChatOpen(true);
    });
  }

  if (dom.chatCloseBtn) {
    dom.chatCloseBtn.addEventListener("click", () => setChatOpen(false));
  }

  // ---- Smooth 360° Analog Virtual Joystick ----
  let joystickPointerId = null;

  function resetJoystick() {
    joystickPointerId = null;
    state.joystickVec = { x: 0, y: 0 };
    if (dom.joystickBase) dom.joystickBase.classList.remove("active");
    if (dom.joystickKnob) dom.joystickKnob.style.transform = "translate3d(0, 0, 0)";
  }

  function updateJoystickFromPoint(clientX, clientY) {
    if (!dom.joystickBase || !dom.joystickKnob) return;
    const rect = dom.joystickBase.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const maxR = Math.max(24, rect.width * 0.36);
    const dist = Math.hypot(dx, dy);
    const clampedDist = Math.min(dist, maxR);
    const nx = dist > 0.001 ? dx / dist : 0;
    const ny = dist > 0.001 ? dy / dist : 0;

    dom.joystickKnob.style.transform = `translate3d(${(nx * clampedDist).toFixed(1)}px, ${(ny * clampedDist).toFixed(1)}px, 0)`;

    const ratio = clampedDist / maxR;
    const deadzone = 0.14;
    if (ratio < deadzone) {
      state.joystickVec = { x: 0, y: 0 };
      return;
    }
    const strength = Math.min(1, (ratio - deadzone) / (1 - deadzone));
    state.joystickVec = { x: nx * strength, y: ny * strength };
  }

  if (dom.joystickBase) {
    dom.joystickBase.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      if (joystickPointerId !== null) return;
      joystickPointerId = e.pointerId;
      try {
        dom.joystickBase.setPointerCapture(e.pointerId);
      } catch {}
      dom.joystickBase.classList.add("active");
      updateJoystickFromPoint(e.clientX, e.clientY);
    });
    dom.joystickBase.addEventListener("pointermove", (e) => {
      if (e.pointerId !== joystickPointerId) return;
      e.preventDefault();
      updateJoystickFromPoint(e.clientX, e.clientY);
    });
    dom.joystickBase.addEventListener("pointerup", (e) => {
      if (e.pointerId !== joystickPointerId) return;
      resetJoystick();
    });
    dom.joystickBase.addEventListener("pointercancel", (e) => {
      if (e.pointerId !== joystickPointerId) return;
      resetJoystick();
    });
  }

  // ---- Canvas Pointer Interaction (Build Mode Drag/Pan/Pinch-Zoom OR A* Tap-to-Walk) ----
  const buildPointers = new Map();
  let pinchState = null;
  let panState = null;

  function getTwoPointers() {
    const pts = [...buildPointers.values()];
    return pts.length >= 2 ? [pts[0], pts[1]] : null;
  }

  dom.canvas.addEventListener("pointerdown", async (e) => {
    if (
      !state.hasJoined ||
      !state.isSynced ||
      !dom.studioBackdrop.classList.contains("hidden") ||
      dom.shopBackdrop.classList.contains("open") ||
      dom.bankBackdrop.classList.contains("open")
    ) {
      return;
    }
    if (e.button !== 0 && e.pointerType === "mouse") return;
    dom.planePicker.classList.remove("open");
    if (typeof actions.closeSocialPopovers === "function") actions.closeSocialPopovers();
    if (typeof actions.closeMobileMenu === "function") actions.closeMobileMenu();
    if (typeof actions.closeAdminPinPopover === "function") actions.closeAdminPinPopover();
    if (state.chatOpen) {
      setChatOpen(false);
      return;
    }
    if (document.activeElement === dom.chatInput) dom.chatInput.blur();

    if (state.buildMode) {
      buildPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (buildPointers.size >= 2) {
        // Begin 2-finger pinch-to-zoom + pan
        state.dragState = null;
        state.buildHoverGhost = null;
        panState = null;
        document.body.classList.remove("dragging-item");
        actions.syncBuildOverlay();
        const [p1, p2] = getTwoPointers();
        pinchState = {
          startDist: Math.max(10, Math.hypot(p2.x - p1.x, p2.y - p1.y)),
          startZoom: state.buildCamera.zoom,
          lastMidX: (p1.x + p2.x) / 2,
          lastMidY: (p1.y + p2.y) / 2,
        };
        try {
          dom.canvas.setPointerCapture(e.pointerId);
        } catch {}
        return;
      }

      const worldPt = renderer.screenToWorld(e.clientX, e.clientY);
      if (state.buildTool === "select") {
        const hit = OfficeWorld.hitTestLayout(worldPt.x, worldPt.y);
        if (hit) {
          state.selectedItem = { kind: hit.kind, id: hit.id };
          state.dragState = {
            kind: hit.kind,
            id: hit.id,
            offsetX: worldPt.x - hit.item.x,
            offsetY: worldPt.y - hit.item.y,
            startX: hit.item.x,
            startY: hit.item.y,
            curX: hit.item.x,
            curY: hit.item.y,
            moved: false,
            meta: { ...hit.item },
          };
          document.body.classList.add("dragging-item");
          try {
            dom.canvas.setPointerCapture(e.pointerId);
          } catch {}
          actions.renderBuildInspector();
          actions.syncBuildOverlay();
        } else {
          // One-finger pan on empty floor (or tap to deselect if not dragged)
          panState = {
            pointerId: e.pointerId,
            startClientX: e.clientX,
            startClientY: e.clientY,
            lastClientX: e.clientX,
            lastClientY: e.clientY,
            moved: false,
          };
          try {
            dom.canvas.setPointerCapture(e.pointerId);
          } catch {}
        }
        return;
      }

      if (
        worldPt.x < 24 ||
        worldPt.x > OfficeWorld.WORLD_W - 24 ||
        worldPt.y < 92 ||
        worldPt.y > OfficeWorld.WORLD_H - 24
      ) {
        return;
      }

      const ghost = actions.computePlacementGhost(worldPt);
      if (!ghost) {
        if (state.buildTool === "add_furniture") {
          showToast("Unlock furniture in the Pixel Shop first to place it here.");
        }
        return;
      }
      if (ghost.kind === "desk") {
        const res = await actions.sendLayoutAction({
          action: "add_desk",
          x: ghost.x,
          y: ghost.y,
          sitDir: ghost.sitDir,
          label: "",
        });
        if (res && res.item) {
          state.selectedItem = { kind: "desk", id: res.item.id };
          actions.renderBuildInspector();
          actions.syncBuildOverlay();
        }
      } else if (ghost.kind === "plant") {
        const res = await actions.sendLayoutAction({
          action: "add_decor",
          kind: "plant",
          variant: ghost.variant,
          x: ghost.x,
          y: ghost.y,
        });
        if (res && res.item) {
          state.selectedItem = { kind: "plant", id: res.item.id };
          actions.renderBuildInspector();
          actions.syncBuildOverlay();
        }
      } else if (ghost.kind === "rug") {
        const res = await actions.sendLayoutAction({
          action: "add_decor",
          kind: "rug",
          variant: ghost.variant,
          x: ghost.x,
          y: ghost.y,
          w: ghost.w,
          h: ghost.h,
        });
        if (res && res.item) {
          state.selectedItem = { kind: "rug", id: res.item.id };
          actions.renderBuildInspector();
          actions.syncBuildOverlay();
        }
      } else if (ghost.kind === "note") {
        const res = await actions.sendLayoutAction({
          action: "add_note",
          text: (state.buildOpts.noteText || "TEAM POD").trim() || "TEAM POD",
          style: ghost.style,
          x: ghost.x,
          y: ghost.y,
        });
        if (res && res.item) {
          state.selectedItem = { kind: "note", id: res.item.id };
          actions.renderBuildInspector();
          actions.syncBuildOverlay();
        }
      } else if (ghost.kind === "furniture") {
        const res = await actions.sendLayoutAction({
          action: "add_decor",
          kind: "furniture",
          variant: ghost.variant,
          x: ghost.x,
          y: ghost.y,
        });
        if (res && res.item) {
          state.selectedItem = { kind: "furniture", id: res.item.id };
          actions.renderBuildInspector();
          actions.syncBuildOverlay();
        }
      }
      return;
    }

    const worldPt = renderer.screenToWorld(e.clientX, e.clientY);
    if (
      worldPt.x < 24 ||
      worldPt.x > OfficeWorld.WORLD_W - 24 ||
      worldPt.y < 92 ||
      worldPt.y > OfficeWorld.WORLD_H - 24
    ) {
      return;
    }

    if (state.localPlayer.state === "working") {
      state.ignoreDeskId = state.localPlayer.deskId;
      state.ignoreDeskUntil = performance.now() + 600;
      state.localPlayer.deskId = -1;
      state.localPlayer.state = "walk";
    }

    const path = OfficeWorld.computePath(state.localPlayer.x, state.localPlayer.y, worldPt.x, worldPt.y);
    if (path.length > 0) {
      state.walkPath = path;
      const dest = path[path.length - 1];
      renderer.setClickRipple(dest.x, dest.y);
    }
  });

  dom.canvas.addEventListener("pointermove", (e) => {
    if (!state.buildMode) return;
    if (buildPointers.has(e.pointerId)) {
      buildPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    if (buildPointers.size >= 2 && pinchState) {
      const [p1, p2] = getTwoPointers();
      const curDist = Math.max(10, Math.hypot(p2.x - p1.x, p2.y - p1.y));
      const midX = (p1.x + p2.x) / 2;
      const midY = (p1.y + p2.y) / 2;
      const prevW = renderer.screenToWorld(pinchState.lastMidX, pinchState.lastMidY);
      const curW = renderer.screenToWorld(midX, midY);
      state.buildCamera.zoom = pinchState.startZoom * (curDist / pinchState.startDist);
      state.buildCamera.x -= curW.x - prevW.x;
      state.buildCamera.y -= curW.y - prevW.y;
      pinchState.lastMidX = midX;
      pinchState.lastMidY = midY;
      actions.clampBuildCamera();
      return;
    }

    if (panState && panState.pointerId === e.pointerId) {
      if (!panState.moved && Math.hypot(e.clientX - panState.startClientX, e.clientY - panState.startClientY) > 6) {
        panState.moved = true;
      }
      if (panState.moved) {
        const prevW = renderer.screenToWorld(panState.lastClientX, panState.lastClientY);
        const curW = renderer.screenToWorld(e.clientX, e.clientY);
        state.buildCamera.x -= curW.x - prevW.x;
        state.buildCamera.y -= curW.y - prevW.y;
        panState.lastClientX = e.clientX;
        panState.lastClientY = e.clientY;
        actions.clampBuildCamera();
      }
      return;
    }

    const worldPt = renderer.screenToWorld(e.clientX, e.clientY);
    if (state.dragState) {
      const sx = snap20(worldPt.x - state.dragState.offsetX);
      const sy = snap20(worldPt.y - state.dragState.offsetY);
      if (sx !== state.dragState.curX || sy !== state.dragState.curY) {
        state.dragState.curX = sx;
        state.dragState.curY = sy;
        state.dragState.moved = sx !== state.dragState.startX || sy !== state.dragState.startY;
      }
      state.buildHoverGhost = {
        kind: state.dragState.kind,
        x: state.dragState.curX,
        y: state.dragState.curY,
        w: state.dragState.meta.w,
        h: state.dragState.meta.h,
        sitDir: state.dragState.meta.sitDir,
        variant: state.dragState.meta.variant,
        text: state.dragState.meta.text,
        style: state.dragState.meta.style,
      };
      actions.syncBuildOverlay();
      return;
    }
    if (state.buildTool !== "select") {
      state.buildHoverGhost = actions.computePlacementGhost(worldPt);
      actions.syncBuildOverlay();
    }
  });

  async function finishBuildPointer(e) {
    if (e && e.pointerId !== undefined) {
      buildPointers.delete(e.pointerId);
    }
    if (buildPointers.size < 2) {
      pinchState = null;
    }

    if (panState && e && panState.pointerId === e.pointerId) {
      const wasMoved = panState.moved;
      panState = null;
      try {
        dom.canvas.releasePointerCapture(e.pointerId);
      } catch {}
      if (!wasMoved && state.buildMode && state.buildTool === "select") {
        state.selectedItem = null;
        actions.renderBuildInspector();
        actions.syncBuildOverlay();
      }
      return;
    }

    if (!state.dragState) return;
    const d = state.dragState;
    state.dragState = null;
    state.buildHoverGhost = null;
    document.body.classList.remove("dragging-item");
    try {
      if (e && e.pointerId !== undefined) dom.canvas.releasePointerCapture(e.pointerId);
    } catch {}
    actions.syncBuildOverlay();

    if (!d.moved) return;
    if (d.kind === "desk") {
      await actions.sendLayoutAction({ action: "update_desk", id: d.id, x: d.curX, y: d.curY });
    } else if (d.kind === "plant" || d.kind === "rug" || d.kind === "furniture") {
      await actions.sendLayoutAction({ action: "move_decor", id: d.id, x: d.curX, y: d.curY });
    } else if (d.kind === "note") {
      await actions.sendLayoutAction({ action: "move_note", id: d.id, x: d.curX, y: d.curY });
    }
  }

  dom.canvas.addEventListener("pointerup", finishBuildPointer);
  dom.canvas.addEventListener("pointercancel", finishBuildPointer);
  dom.canvas.addEventListener(
    "wheel",
    (e) => {
      if (!state.buildMode) return;
      e.preventDefault();
      actions.setBuildZoom(state.buildCamera.zoom + (e.deltaY < 0 ? 0.2 : -0.2));
    },
    { passive: false },
  );
  dom.canvas.addEventListener("pointerleave", () => {
    if (state.buildMode && !state.dragState && state.buildHoverGhost) {
      state.buildHoverGhost = null;
      actions.syncBuildOverlay();
    }
  });

  // Chat & Quick Action Bar
  dom.chatBar.addEventListener("submit", (e) => {
    e.preventDefault();
    const text = dom.chatInput.value.trim();
    if (text && state.hasJoined) {
      actions.sendWs({ type: "chat", text });
      dom.chatInput.value = "";
    }
    setChatOpen(false);
    dom.chatInput.blur();
  });

  function populatePlaneTargets() {
    dom.targetList.innerHTML = "";
    const others = (state.worldState && state.worldState.players ? state.worldState.players : []).filter(
      (p) => p.id !== state.localPlayer.id,
    );

    for (const p of others) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "target-item";
      btn.innerHTML =
        `<span class="target-left">` +
        `<span class="target-swatch" style="background:${p.shirtColor || "#38bdf8"}"></span>` +
        `<span>${escapeHtml(p.name)}</span>` +
        `</span>` +
        `<span class="target-zone">${escapeHtml(getZoneName(p.x, p.y))}</span>`;
      btn.addEventListener("click", () => {
        actions.sendWs({ type: "throw_plane", targetId: p.id });
        dom.planePicker.classList.remove("open");
        showToast(`✈️ Launched paper airplane at ${p.name}!`);
      });
      dom.targetList.appendChild(btn);
    }

    if (others.length === 0) {
      const hint = document.createElement("div");
      hint.style.cssText = "font-size:12px;color:#94a3b8;padding:4px 2px 8px;";
      hint.textContent = "No other coworkers online yet — practice tossing one at mqtt Broker!";
      dom.targetList.appendChild(hint);

      const mochiBtn = document.createElement("button");
      mochiBtn.type = "button";
      mochiBtn.className = "target-item";
      mochiBtn.innerHTML =
        `<span class="target-left">` +
        `<span class="target-swatch" style="background:#f59e0b"></span>` +
        `<span>mqtt Broker (Office Cat)</span>` +
        `</span>` +
        `<span class="target-zone">Practice Toss</span>`;
      mochiBtn.addEventListener("click", () => {
        actions.sendWs({ type: "throw_plane", targetId: "mochi" });
        dom.planePicker.classList.remove("open");
        showToast("Tossed a paper airplane toward mqtt Broker!");
      });
      dom.targetList.appendChild(mochiBtn);
    }
  }

  dom.pickerCloseBtn.addEventListener("click", () => dom.planePicker.classList.remove("open"));

  dom.actionBar.addEventListener("click", (e) => {
    const btn = e.target.closest(".act-btn");
    if (!btn || !state.hasJoined) return;
    const action = btn.dataset.action;

    if (action === "wave" || action === "heart" || action === "coffee") {
      actions.sendWs({ type: "emote", emote: action });
      if (action === "coffee") showToast("Craving coffee!");
    } else if (action === "pet_cat") {
      actions.sendWs({ type: "pet_cat" });
      showToast("Calling mqtt Broker over for pets!");
    } else if (action === "throw_plane") {
      if (typeof actions.closeSocialPopovers === "function") actions.closeSocialPopovers();
      const open = dom.planePicker.classList.toggle("open");
      if (open) populatePlaneTargets();
    } else if (action === "treat_coffee") {
      actions.openCoffeeTreatPicker();
    } else if (action === "meal_rally") {
      actions.openMealBellPopover();
    }
  });

  Object.assign(actions, {
    isModalOrTyping,
    populatePlaneTargets,
    setChatOpen,
    resetJoystick,
  });
}
