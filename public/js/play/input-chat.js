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
      if (document.activeElement === dom.chatInput) dom.chatInput.blur();
      return;
    }

    if (e.key === "Enter" && !isTextInputFocused()) {
      e.preventDefault();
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
    state.dpadKeys.up = state.dpadKeys.down = state.dpadKeys.left = state.dpadKeys.right = false;
  });

  // Responsive Touch D-Pad
  const dpadBtns = Array.from(dom.dpadEl.querySelectorAll(".dpad-btn"));

  function clearDpad() {
    state.dpadKeys.up = state.dpadKeys.down = state.dpadKeys.left = state.dpadKeys.right = false;
    dpadBtns.forEach((b) => b.classList.remove("pressed"));
  }

  function updateDpadFromPoint(clientX, clientY) {
    const rect = dom.dpadEl.getBoundingClientRect();
    const dx = clientX - (rect.left + rect.width / 2);
    const dy = clientY - (rect.top + rect.height / 2);
    clearDpad();
    if (Math.hypot(dx, dy) < 12) return;
    const dead = 14;
    if (dy < -dead) state.dpadKeys.up = true;
    if (dy > dead) state.dpadKeys.down = true;
    if (dx < -dead) state.dpadKeys.left = true;
    if (dx > dead) state.dpadKeys.right = true;
    dpadBtns.forEach((b) => {
      if (state.dpadKeys[b.dataset.dir]) b.classList.add("pressed");
    });
  }

  dom.dpadEl.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    dom.dpadEl.setPointerCapture(e.pointerId);
    updateDpadFromPoint(e.clientX, e.clientY);
  });
  dom.dpadEl.addEventListener("pointermove", (e) => {
    if (e.buttons === 0 && e.pointerType === "mouse") return;
    e.preventDefault();
    updateDpadFromPoint(e.clientX, e.clientY);
  });
  dom.dpadEl.addEventListener("pointerup", clearDpad);
  dom.dpadEl.addEventListener("pointercancel", clearDpad);

  // Canvas pointer interaction (Build Mode Drag & Place OR A* Click-to-Walk)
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
    if (document.activeElement === dom.chatInput) dom.chatInput.blur();

    const worldPt = renderer.screenToWorld(e.clientX, e.clientY);
    if (
      worldPt.x < 24 ||
      worldPt.x > OfficeWorld.WORLD_W - 24 ||
      worldPt.y < 92 ||
      worldPt.y > OfficeWorld.WORLD_H - 24
    ) {
      return;
    }

    if (state.buildMode) {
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
        } else {
          state.selectedItem = null;
          state.dragState = null;
        }
        actions.renderBuildInspector();
        actions.syncBuildOverlay();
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

  async function finishBuildDrag(e) {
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

  dom.canvas.addEventListener("pointerup", finishBuildDrag);
  dom.canvas.addEventListener("pointercancel", finishBuildDrag);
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
  });
}
