import { escapeHtml } from "../shared/utils.js";

export const DESK_DIRS = ["down", "right", "up", "left"];

const PLANT_VARIANTS = [
  { id: "tall", label: "Tall Ficus" },
  { id: "round", label: "Monstera" },
  { id: "cactus", label: "Cactus" },
];
const RUG_VARIANTS = [
  { id: "sage", label: "Sage" },
  { id: "terracotta", label: "Terracotta" },
  { id: "teal", label: "Teal" },
  { id: "indigo", label: "Indigo" },
];
const NOTE_STYLES = [
  { id: "dark", label: "Dark" },
  { id: "amber", label: "Amber" },
  { id: "cyan", label: "Cyan" },
];

const ROTATE_SVG =
  '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/></svg>';
const TRASH_SVG =
  '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/></svg>';
const LOCK_SVG_SM =
  '<svg class="icon" style="width:11px;height:11px" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';

export function snap20(v) {
  return Math.round(v / 20) * 20;
}

export function initBuildMode(ctx) {
  const {
    OfficeWorld,
    dom,
    renderer,
    state,
    actions,
    showToast,
    getOwnedShopIds,
    getCompanyOwnedShopIds,
  } = ctx;

  function findSelectedObject() {
    if (!state.selectedItem) return null;
    if (state.selectedItem.kind === "desk") {
      return OfficeWorld.DESKS.find((d) => d.id === state.selectedItem.id) || null;
    }
    if (
      state.selectedItem.kind === "plant" ||
      state.selectedItem.kind === "rug" ||
      state.selectedItem.kind === "furniture"
    ) {
      return (
        OfficeWorld.LAYOUT_EXTRAS.decor.find(
          (d) => d.id === state.selectedItem.id && d.kind === state.selectedItem.kind,
        ) || null
      );
    }
    if (state.selectedItem.kind === "note") {
      return OfficeWorld.LAYOUT_EXTRAS.notes.find((n) => n.id === state.selectedItem.id) || null;
    }
    return null;
  }

  function syncBuildOverlay() {
    if (!state.buildMode) {
      renderer.setBuildOverlay(null);
      return;
    }
    renderer.setBuildOverlay({
      active: true,
      selected: state.selectedItem,
      hoverGhost: state.buildHoverGhost,
    });
  }

  async function sendLayoutAction(payload) {
    if (!state.sessionToken) return null;
    try {
      const res = await fetch("/api/layout/action", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${state.sessionToken}`,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Could not update office layout.");
        return null;
      }
      if (data.layout && typeof OfficeWorld.applyLayout === "function") {
        OfficeWorld.applyLayout(data.layout);
      }
      renderBuildInspector();
      syncBuildOverlay();
      return data;
    } catch {
      showToast("Network error updating office layout.");
      return null;
    }
  }

  function renderBuildSubOptions() {
    dom.buildSubOptions.innerHTML = "";
    if (!state.buildMode || state.buildTool === "select") {
      dom.buildSubOptions.classList.remove("show");
      return;
    }
    dom.buildSubOptions.classList.add("show");

    if (state.buildTool === "add_desk") {
      const lbl = document.createElement("span");
      lbl.className = "build-tag";
      lbl.textContent = "Desk Facing (R)";
      dom.buildSubOptions.appendChild(lbl);
      for (const dir of DESK_DIRS) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "build-pill" + (state.buildOpts.deskDir === dir ? " active" : "");
        b.textContent = dir.charAt(0).toUpperCase() + dir.slice(1);
        b.addEventListener("click", () => {
          state.buildOpts.deskDir = dir;
          if (state.buildHoverGhost && state.buildHoverGhost.kind === "desk") {
            state.buildHoverGhost.sitDir = dir;
          }
          renderBuildSubOptions();
          syncBuildOverlay();
        });
        dom.buildSubOptions.appendChild(b);
      }
    } else if (state.buildTool === "add_plant") {
      const lbl = document.createElement("span");
      lbl.className = "build-tag";
      lbl.textContent = "Plant Style";
      dom.buildSubOptions.appendChild(lbl);
      for (const pv of PLANT_VARIANTS) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "build-pill" + (state.buildOpts.plantVariant === pv.id ? " active" : "");
        b.textContent = pv.label;
        b.addEventListener("click", () => {
          state.buildOpts.plantVariant = pv.id;
          renderBuildSubOptions();
        });
        dom.buildSubOptions.appendChild(b);
      }
    } else if (state.buildTool === "add_rug") {
      const lbl = document.createElement("span");
      lbl.className = "build-tag";
      lbl.textContent = "Rug Color";
      dom.buildSubOptions.appendChild(lbl);
      for (const rv of RUG_VARIANTS) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "build-pill" + (state.buildOpts.rugVariant === rv.id ? " active" : "");
        b.textContent = rv.label;
        b.addEventListener("click", () => {
          state.buildOpts.rugVariant = rv.id;
          renderBuildSubOptions();
        });
        dom.buildSubOptions.appendChild(b);
      }
      const div = document.createElement("span");
      div.className = "build-divider";
      dom.buildSubOptions.appendChild(div);
      const szBtn = document.createElement("button");
      szBtn.type = "button";
      szBtn.className = "build-pill" + (state.buildOpts.rugWide ? " active" : "");
      szBtn.textContent = state.buildOpts.rugWide ? "Wide (240x180)" : "Compact (120x100)";
      szBtn.addEventListener("click", () => {
        state.buildOpts.rugWide = !state.buildOpts.rugWide;
        renderBuildSubOptions();
      });
      dom.buildSubOptions.appendChild(szBtn);
    } else if (state.buildTool === "add_note") {
      const lbl = document.createElement("span");
      lbl.className = "build-tag";
      lbl.textContent = "Sign Text";
      dom.buildSubOptions.appendChild(lbl);
      const inp = document.createElement("input");
      inp.type = "text";
      inp.maxLength = 24;
      inp.className = "build-input";
      inp.placeholder = "e.g. BACKEND TEAM";
      inp.value = state.buildOpts.noteText;
      inp.addEventListener("input", () => {
        state.buildOpts.noteText = inp.value;
      });
      dom.buildSubOptions.appendChild(inp);
      for (const st of NOTE_STYLES) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "build-pill" + (state.buildOpts.noteStyle === st.id ? " active" : "");
        b.textContent = st.label;
        b.addEventListener("click", () => {
          state.buildOpts.noteStyle = st.id;
          renderBuildSubOptions();
        });
        dom.buildSubOptions.appendChild(b);
      }
    } else if (state.buildTool === "add_furniture") {
      const specsMap = OfficeWorld.FURNITURE_SPECS || {};
      const ownedIds = getOwnedShopIds();
      const companyOwnedIds = getCompanyOwnedShopIds();
      const priceByItemId = new Map();
      if (Array.isArray(state.shopState.items)) {
        for (const it of state.shopState.items) {
          if (it && it.id) priceByItemId.set(it.id, it.effectivePrice ?? it.price);
        }
      }
      if (priceByItemId.size === 0 && state.sessionToken) {
        actions.loadShopCatalog().then(() => {
          if (state.buildMode && state.buildTool === "add_furniture") renderBuildSubOptions();
        });
      }

      const entries = Object.entries(specsMap).map(([variant, spec]) => ({
        variant,
        spec,
        owned: ownedIds.has(spec.itemId) || companyOwnedIds.has(spec.itemId),
        companyOwned: companyOwnedIds.has(spec.itemId),
        price: priceByItemId.get(spec.itemId) || null,
      }));
      const unlocked = entries.filter((e) => e.owned);
      const locked = entries.filter((e) => !e.owned);

      const curEntry = unlocked.find((e) => e.variant === state.buildOpts.furnitureVariant);
      if (!curEntry) {
        state.buildOpts.furnitureVariant = unlocked.length > 0 ? unlocked[0].variant : null;
      }

      const wrap = document.createElement("div");
      wrap.className = "furn-picker-wrap";

      const head = document.createElement("div");
      head.className = "furn-picker-head";
      const tag = document.createElement("span");
      tag.className = "build-tag";
      tag.textContent = `Shop Decor (${unlocked.length}/${entries.length} Unlocked)`;
      head.appendChild(tag);

      const openShopBtn = document.createElement("button");
      openShopBtn.type = "button";
      openShopBtn.className = "build-pill";
      openShopBtn.textContent = "Open Furniture Shop";
      openShopBtn.addEventListener("click", () => actions.openShopModal("furniture"));
      head.appendChild(openShopBtn);
      wrap.appendChild(head);

      const grid = document.createElement("div");
      grid.className = "furn-picker-grid";

      for (const entry of [...unlocked, ...locked]) {
        const b = document.createElement("button");
        b.type = "button";
        if (entry.owned) {
          b.className = "build-pill" + (state.buildOpts.furnitureVariant === entry.variant ? " active" : "");
          b.innerHTML =
            `<span>${escapeHtml(entry.spec.name)}</span>` +
            (entry.companyOwned ? `<span class="company-pill" style="padding:1px 4px;font-size:8px;">Office</span>` : "") +
            (entry.spec.animated ? `<span class="build-pill-anim">Anim</span>` : "");
          b.addEventListener("click", () => {
            state.buildOpts.furnitureVariant = entry.variant;
            renderBuildSubOptions();
            syncBuildOverlay();
          });
        } else {
          b.className = "build-pill locked";
          b.title = `Buy ${entry.spec.name} in the Pixel Shop (or Company Piggy Bank) to place it`;
          b.innerHTML =
            `${LOCK_SVG_SM}<span>${escapeHtml(entry.spec.name)}</span>` +
            (entry.spec.animated ? `<span class="build-pill-anim">Anim</span>` : "") +
            (entry.price ? `<span class="build-pill-price">${entry.price}</span>` : "");
          b.addEventListener("click", () => {
            actions.openShopModal("furniture", {
              itemType: "furniture",
              value: entry.variant,
              name: entry.spec.name,
            });
          });
        }
        grid.appendChild(b);
      }

      wrap.appendChild(grid);
      dom.buildSubOptions.appendChild(wrap);
    }
  }

  function renderBuildInspector() {
    dom.buildInspector.innerHTML = "";
    if (!state.buildMode || !state.selectedItem) {
      dom.buildInspector.classList.remove("show");
      return;
    }
    const obj = findSelectedObject();
    if (!obj) {
      state.selectedItem = null;
      dom.buildInspector.classList.remove("show");
      syncBuildOverlay();
      return;
    }

    dom.buildInspector.classList.add("show");

    if (state.selectedItem.kind === "desk") {
      const tag = document.createElement("span");
      tag.className = "build-tag";
      tag.textContent = `Desk #${obj.id + 1}`;
      dom.buildInspector.appendChild(tag);

      const inp = document.createElement("input");
      inp.type = "text";
      inp.maxLength = 18;
      inp.className = "build-input";
      inp.placeholder = "Teammate nameplate...";
      inp.value = obj.label || "";
      dom.buildInspector.appendChild(inp);

      const saveBtn = document.createElement("button");
      saveBtn.type = "button";
      saveBtn.className = "build-tool-btn active";
      saveBtn.textContent = "Save Name";
      const commitName = () => sendLayoutAction({ action: "update_desk", id: obj.id, label: inp.value.trim() });
      saveBtn.addEventListener("click", commitName);
      inp.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter") {
          ev.preventDefault();
          commitName();
          inp.blur();
        }
      });
      dom.buildInspector.appendChild(saveBtn);

      const rotBtn = document.createElement("button");
      rotBtn.type = "button";
      rotBtn.className = "build-tool-btn";
      rotBtn.innerHTML = `${ROTATE_SVG}Rotate (R)`;
      rotBtn.addEventListener("click", () => rotateSelectedDesk());
      dom.buildInspector.appendChild(rotBtn);

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "build-tool-btn danger";
      delBtn.innerHTML = `${TRASH_SVG}Delete`;
      delBtn.addEventListener("click", () => deleteSelectedItem());
      dom.buildInspector.appendChild(delBtn);
    } else if (state.selectedItem.kind === "plant") {
      const curVar = PLANT_VARIANTS.find((v) => v.id === obj.variant) || PLANT_VARIANTS[0];
      const tag = document.createElement("span");
      tag.className = "build-tag";
      tag.textContent = `Plant: ${curVar.label}`;
      dom.buildInspector.appendChild(tag);

      const cycBtn = document.createElement("button");
      cycBtn.type = "button";
      cycBtn.className = "build-tool-btn";
      cycBtn.innerHTML = `${ROTATE_SVG}Cycle Style`;
      cycBtn.addEventListener("click", () => {
        const idx = PLANT_VARIANTS.findIndex((v) => v.id === obj.variant);
        const nextVar = PLANT_VARIANTS[(idx + 1) % PLANT_VARIANTS.length].id;
        sendLayoutAction({ action: "move_decor", id: obj.id, variant: nextVar });
      });
      dom.buildInspector.appendChild(cycBtn);

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "build-tool-btn danger";
      delBtn.innerHTML = `${TRASH_SVG}Delete`;
      delBtn.addEventListener("click", () => deleteSelectedItem());
      dom.buildInspector.appendChild(delBtn);
    } else if (state.selectedItem.kind === "rug") {
      const isWide = obj.w >= 180;
      const tag = document.createElement("span");
      tag.className = "build-tag";
      tag.textContent = `Rug: ${obj.variant}`;
      dom.buildInspector.appendChild(tag);

      const szBtn = document.createElement("button");
      szBtn.type = "button";
      szBtn.className = "build-tool-btn";
      szBtn.textContent = isWide ? "Switch to Compact" : "Switch to Wide";
      szBtn.addEventListener("click", () => {
        const nextW = isWide ? 120 : 240;
        const nextH = isWide ? 100 : 180;
        sendLayoutAction({ action: "move_decor", id: obj.id, w: nextW, h: nextH });
      });
      dom.buildInspector.appendChild(szBtn);

      const colBtn = document.createElement("button");
      colBtn.type = "button";
      colBtn.className = "build-tool-btn";
      colBtn.innerHTML = `${ROTATE_SVG}Color`;
      colBtn.addEventListener("click", () => {
        const idx = RUG_VARIANTS.findIndex((v) => v.id === obj.variant);
        const nextCol = RUG_VARIANTS[(idx + 1) % RUG_VARIANTS.length].id;
        sendLayoutAction({ action: "move_decor", id: obj.id, variant: nextCol });
      });
      dom.buildInspector.appendChild(colBtn);

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "build-tool-btn danger";
      delBtn.innerHTML = `${TRASH_SVG}Delete`;
      delBtn.addEventListener("click", () => deleteSelectedItem());
      dom.buildInspector.appendChild(delBtn);
    } else if (state.selectedItem.kind === "note") {
      const tag = document.createElement("span");
      tag.className = "build-tag";
      tag.textContent = "Team Sign";
      dom.buildInspector.appendChild(tag);

      const inp = document.createElement("input");
      inp.type = "text";
      inp.maxLength = 24;
      inp.className = "build-input";
      inp.value = obj.text || "";
      dom.buildInspector.appendChild(inp);

      const saveBtn = document.createElement("button");
      saveBtn.type = "button";
      saveBtn.className = "build-tool-btn active";
      saveBtn.textContent = "Save Label";
      const commitSign = () =>
        sendLayoutAction({ action: "update_note", id: obj.id, text: inp.value.trim() || "TEAM ZONE" });
      saveBtn.addEventListener("click", commitSign);
      inp.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter") {
          ev.preventDefault();
          commitSign();
          inp.blur();
        }
      });
      dom.buildInspector.appendChild(saveBtn);

      const styleBtn = document.createElement("button");
      styleBtn.type = "button";
      styleBtn.className = "build-tool-btn";
      styleBtn.innerHTML = `${ROTATE_SVG}Style`;
      styleBtn.addEventListener("click", () => {
        const idx = NOTE_STYLES.findIndex((s) => s.id === obj.style);
        const nextStyle = NOTE_STYLES[(idx + 1) % NOTE_STYLES.length].id;
        sendLayoutAction({ action: "update_note", id: obj.id, style: nextStyle });
      });
      dom.buildInspector.appendChild(styleBtn);

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "build-tool-btn danger";
      delBtn.innerHTML = `${TRASH_SVG}Delete`;
      delBtn.addEventListener("click", () => deleteSelectedItem());
      dom.buildInspector.appendChild(delBtn);
    } else if (state.selectedItem.kind === "furniture") {
      const spec = (OfficeWorld.FURNITURE_SPECS && OfficeWorld.FURNITURE_SPECS[obj.variant]) || null;
      const tag = document.createElement("span");
      tag.className = "build-tag";
      tag.textContent = spec ? spec.name : obj.variant;
      dom.buildInspector.appendChild(tag);

      if (obj.companyOwned) {
        const compTag = document.createElement("span");
        compTag.className = "company-pill";
        compTag.textContent = "Company Decor";
        dom.buildInspector.appendChild(compTag);
      }

      if (spec && spec.animated) {
        const animTag = document.createElement("span");
        animTag.className = "anim-pill";
        animTag.innerHTML = '<span class="anim-dot"></span>Animated';
        dom.buildInspector.appendChild(animTag);
      }

      if (obj.placedBy) {
        const byEl = document.createElement("span");
        byEl.className = "hint-text";
        byEl.textContent = `Placed by @${obj.placedBy}`;
        dom.buildInspector.appendChild(byEl);
      }

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "build-tool-btn danger";
      delBtn.innerHTML = `${TRASH_SVG}Delete`;
      delBtn.addEventListener("click", () => deleteSelectedItem());
      dom.buildInspector.appendChild(delBtn);
    }
  }

  async function rotateSelectedDesk() {
    if (!state.selectedItem || state.selectedItem.kind !== "desk") return;
    const obj = findSelectedObject();
    if (!obj) return;
    const idx = DESK_DIRS.indexOf(obj.sitDir || "down");
    const nextDir = DESK_DIRS[(idx + 1) % DESK_DIRS.length];
    await sendLayoutAction({ action: "update_desk", id: obj.id, sitDir: nextDir });
  }

  async function deleteSelectedItem() {
    if (!state.selectedItem) return;
    const target = { ...state.selectedItem };
    state.selectedItem = null;
    state.buildHoverGhost = null;
    renderBuildInspector();
    syncBuildOverlay();
    if (target.kind === "desk") {
      await sendLayoutAction({ action: "delete_desk", id: target.id });
    } else if (target.kind === "plant" || target.kind === "rug" || target.kind === "furniture") {
      await sendLayoutAction({ action: "delete_decor", id: target.id });
    } else if (target.kind === "note") {
      await sendLayoutAction({ action: "delete_note", id: target.id });
    }
  }

  function setBuildTool(tool) {
    state.buildTool = tool;
    state.buildHoverGhost = null;
    state.dragState = null;
    if (tool !== "select") state.selectedItem = null;
    document.body.classList.toggle("tool-select", state.buildMode && state.buildTool === "select");
    dom.buildPalette.querySelectorAll(".build-tool-btn[data-tool]").forEach((b) => {
      b.classList.toggle("active", b.dataset.tool === state.buildTool);
    });
    renderBuildSubOptions();
    renderBuildInspector();
    syncBuildOverlay();
  }

  function clampBuildCamera() {
    const worldW = OfficeWorld.WORLD_W;
    const worldH = OfficeWorld.WORLD_H;
    const bc = state.buildCamera;
    bc.zoom = Math.max(1.0, Math.min(3.0, Number.isFinite(bc.zoom) ? bc.zoom : 1.0));
    const cw = dom.canvas.width || window.innerWidth || 1;
    const ch = dom.canvas.height || window.innerHeight || 1;
    const fitScale = Math.min(cw / worldW, ch / worldH);
    const scale = Math.max(0.0001, fitScale * bc.zoom);
    const minX = bc.zoom > 1.001 ? Math.min(worldW / 2, cw / (2 * scale)) : worldW / 2;
    const minY = bc.zoom > 1.001 ? Math.min(worldH / 2, ch / (2 * scale)) : worldH / 2;
    bc.x = Math.max(minX, Math.min(worldW - minX, Number.isFinite(bc.x) ? bc.x : worldW / 2));
    bc.y = Math.max(minY, Math.min(worldH - minY, Number.isFinite(bc.y) ? bc.y : worldH / 2));
    if (dom.buildZoomResetBtn) {
      dom.buildZoomResetBtn.textContent = `${Math.round(bc.zoom * 100)}%`;
    }
  }

  function setBuildZoom(nextZoom) {
    state.buildCamera.zoom = nextZoom;
    clampBuildCamera();
  }

  function resetBuildCamera() {
    state.buildCamera.zoom = 1.0;
    state.buildCamera.x = OfficeWorld.WORLD_W / 2;
    state.buildCamera.y = OfficeWorld.WORLD_H / 2;
    clampBuildCamera();
  }

  function setBuildMode(enabled) {
    const next = Boolean(enabled);
    if (next === state.buildMode) return;
    if (next && (!state.sessionToken || !state.hasJoined)) {
      showToast("Enter the office first to renovate the floorplan.");
      return;
    }
    state.buildMode = next;
    document.body.classList.toggle("build-mode", state.buildMode);
    dom.buildToggleBtn.classList.toggle("build-on", state.buildMode);

    if (state.buildMode) {
      actions.closeShopModal();
      if (typeof actions.closeBankModal === "function") actions.closeBankModal();
      if (typeof actions.closeSocialPopovers === "function") actions.closeSocialPopovers();
      if (typeof actions.closeMobileMenu === "function") actions.closeMobileMenu();
      if (typeof actions.setChatOpen === "function") actions.setChatOpen(false);
      dom.planePicker.classList.remove("open");
      state.walkPath = [];
      state.joystickVec = { x: 0, y: 0 };
      state.prevCameraModeBeforeBuild = state.cameraMode;
      state.cameraMode = "full";
      dom.cameraToggleBtn.textContent = "🗺️ Full Office";
      dom.cameraToggleBtn.classList.remove("active");
      const isCompact = window.innerWidth <= 768 || document.body.classList.contains("is-touch");
      if (isCompact) {
        state.buildCamera = { x: state.localPlayer.x, y: state.localPlayer.y, zoom: 1.85 };
      } else {
        state.buildCamera = { x: OfficeWorld.WORLD_W / 2, y: OfficeWorld.WORLD_H / 2, zoom: 1.0 };
      }
      clampBuildCamera();
      setBuildTool("select");
      showToast(
        isCompact
          ? "Build Mode: drag empty floor or pinch to pan/zoom; tap items to edit."
          : "Build Mode: click items to drag, rename, rotate (R), or place new ones.",
      );
    } else {
      state.selectedItem = null;
      state.buildHoverGhost = null;
      state.dragState = null;
      document.body.classList.remove("tool-select", "dragging-item");
      state.cameraMode = state.prevCameraModeBeforeBuild;
      dom.cameraToggleBtn.textContent = state.cameraMode === "follow" ? "🔍 Follow Me" : "🗺️ Full Office";
      dom.cameraToggleBtn.classList.toggle("active", state.cameraMode === "follow");
      renderBuildSubOptions();
      renderBuildInspector();
      syncBuildOverlay();
    }
  }

  function computePlacementGhost(worldPt) {
    if (state.buildTool === "add_desk") {
      const vertical = state.buildOpts.deskDir === "left" || state.buildOpts.deskDir === "right";
      const w = vertical ? 52 : 124;
      const h = vertical ? 124 : 52;
      return {
        kind: "desk",
        sitDir: state.buildOpts.deskDir,
        x: snap20(worldPt.x - w / 2),
        y: snap20(worldPt.y - h / 2),
        w,
        h,
      };
    }
    if (state.buildTool === "add_plant") {
      return {
        kind: "plant",
        variant: state.buildOpts.plantVariant,
        x: snap20(worldPt.x),
        y: snap20(worldPt.y),
      };
    }
    if (state.buildTool === "add_rug") {
      const w = state.buildOpts.rugWide ? 240 : 120;
      const h = state.buildOpts.rugWide ? 180 : 100;
      return {
        kind: "rug",
        variant: state.buildOpts.rugVariant,
        x: snap20(worldPt.x - w / 2),
        y: snap20(worldPt.y - h / 2),
        w,
        h,
      };
    }
    if (state.buildTool === "add_note") {
      return {
        kind: "note",
        text: state.buildOpts.noteText || "TEAM POD",
        style: state.buildOpts.noteStyle,
        x: snap20(worldPt.x),
        y: snap20(worldPt.y),
      };
    }
    if (state.buildTool === "add_furniture" && state.buildOpts.furnitureVariant) {
      const spec = OfficeWorld.FURNITURE_SPECS && OfficeWorld.FURNITURE_SPECS[state.buildOpts.furnitureVariant];
      const unlocked = spec && (getOwnedShopIds().has(spec.itemId) || getCompanyOwnedShopIds().has(spec.itemId));
      if (!unlocked) return null;
      return {
        kind: "furniture",
        variant: state.buildOpts.furnitureVariant,
        x: snap20(worldPt.x - spec.w / 2),
        y: snap20(worldPt.y - spec.h / 2),
        w: spec.w,
        h: spec.h,
      };
    }
    return null;
  }

  dom.buildToggleBtn.addEventListener("click", () => setBuildMode(!state.buildMode));
  dom.buildDoneBtn.addEventListener("click", () => setBuildMode(false));
  if (dom.buildZoomInBtn) {
    dom.buildZoomInBtn.addEventListener("click", () => setBuildZoom(state.buildCamera.zoom + 0.35));
  }
  if (dom.buildZoomOutBtn) {
    dom.buildZoomOutBtn.addEventListener("click", () => setBuildZoom(state.buildCamera.zoom - 0.35));
  }
  if (dom.buildZoomResetBtn) {
    dom.buildZoomResetBtn.addEventListener("click", () => resetBuildCamera());
  }
  dom.buildPalette.addEventListener("click", (e) => {
    const btn = e.target.closest(".build-tool-btn[data-tool]");
    if (!btn) return;
    setBuildTool(btn.dataset.tool);
  });

  Object.assign(actions, {
    setBuildMode,
    setBuildTool,
    syncBuildOverlay,
    sendLayoutAction,
    renderBuildSubOptions,
    renderBuildInspector,
    rotateSelectedDesk,
    deleteSelectedItem,
    computePlacementGhost,
    clampBuildCamera,
    setBuildZoom,
    resetBuildCamera,
  });
}
