export function initNetwork(ctx) {
  const {
    OfficeWorld,
    dom,
    renderer,
    state,
    actions,
    showToast,
    showAuthError,
    updateCoinsUI,
    updateEconomyAndCompanyUI,
    applyEconomySnapshot,
    applyCompanySnapshot,
    setStoredToken,
  } = ctx;

  function sendWs(payload) {
    if (state.ws && state.ws.readyState === WebSocket.OPEN) {
      state.ws.send(JSON.stringify(payload));
    }
  }

  function sendJoinPayload(silentRejoin = false) {
    if (!state.sessionToken) return;
    sendWs({
      type: "join",
      token: state.sessionToken,
      silentRejoin,
    });
  }

  function connectWs() {
    if (state.reconnectTimer) {
      clearTimeout(state.reconnectTimer);
      state.reconnectTimer = null;
    }
    const proto = location.protocol === "https:" ? "wss:" : "ws:";
    const ws = new WebSocket(`${proto}//${location.host}`);
    state.ws = ws;

    ws.addEventListener("open", () => {
      state.reconnectDelay = 1000;
      dom.connDot.classList.remove("reconnecting");
      if (state.wantsJoin && state.sessionToken) {
        sendJoinPayload(state.isSynced);
      }
    });

    ws.addEventListener("message", (ev) => {
      let msg;
      try {
        msg = JSON.parse(ev.data);
      } catch {
        return;
      }

      if (msg.type === "init") {
        if (typeof msg.terraceUnlocked === "boolean") {
          state.companyState.terraceUnlocked = msg.terraceUnlocked;
          if (typeof OfficeWorld.setTerraceUnlocked === "function") {
            OfficeWorld.setTerraceUnlocked(msg.terraceUnlocked);
          }
        }
        if (msg.company) applyCompanySnapshot(msg.company);
        if (msg.economy) applyEconomySnapshot(msg.economy);
        if (msg.layout && typeof OfficeWorld.applyLayout === "function") {
          OfficeWorld.applyLayout(msg.layout);
        }
        if (msg.officeName) dom.modalOfficeTitle.textContent = `🏢 ${msg.officeName}`;
        if (msg.state) {
          state.worldState = msg.state;
          dom.onlineBadge.textContent = `${msg.state.onlineCount || 0} Online`;
        }
        if (msg.activeMealRally && typeof actions.handleMealRallyEvent === "function") {
          actions.handleMealRallyEvent(msg.activeMealRally, true);
        }
      } else if (msg.type === "db_reloaded") {
        if (typeof msg.terraceUnlocked === "boolean") {
          state.companyState.terraceUnlocked = msg.terraceUnlocked;
          if (typeof OfficeWorld.setTerraceUnlocked === "function") {
            OfficeWorld.setTerraceUnlocked(msg.terraceUnlocked);
          }
        }
        if (msg.company) applyCompanySnapshot(msg.company);
        if (msg.economy) applyEconomySnapshot(msg.economy);
        if (msg.layout && typeof OfficeWorld.applyLayout === "function") {
          OfficeWorld.applyLayout(msg.layout);
        }
        if (msg.officeName) dom.modalOfficeTitle.textContent = `🏢 ${msg.officeName}`;
        if (msg.state) {
          state.worldState = msg.state;
          dom.onlineBadge.textContent = `${msg.state.onlineCount || 0} Online`;
        }
        state.isSynced = false;
        if (state.wantsJoin && state.sessionToken) {
          sendJoinPayload(true);
          showToast("Office database updated — re-syncing your spot...");
        }
      } else if (msg.type === "welcome") {
        state.localPlayer.id = msg.id;
        state.localPlayer.username = msg.username || msg.id;
        if (typeof msg.terraceUnlocked === "boolean") {
          state.companyState.terraceUnlocked = msg.terraceUnlocked;
          if (typeof OfficeWorld.setTerraceUnlocked === "function") {
            OfficeWorld.setTerraceUnlocked(msg.terraceUnlocked);
          }
        }
        if (msg.company) applyCompanySnapshot(msg.company);
        if (msg.economy) applyEconomySnapshot(msg.economy);
        if (msg.layout && typeof OfficeWorld.applyLayout === "function") {
          OfficeWorld.applyLayout(msg.layout);
        }
        if (typeof msg.coins === "number" || typeof msg.unlimitedMode === "boolean") {
          updateCoinsUI(msg.coins, typeof msg.unlimitedMode === "boolean" ? msg.unlimitedMode : undefined);
          if (state.currentAccount && typeof msg.coins === "number") state.currentAccount.coins = msg.coins;
        }
        if (Array.isArray(msg.inventory) && state.currentAccount) {
          state.currentAccount.inventory = msg.inventory;
        }
        const firstSync = !state.isSynced;
        if (firstSync && msg.player) {
          Object.assign(state.localPlayer, msg.player);
          state.localPlayer.deskId = Number.isInteger(msg.player.deskId) ? msg.player.deskId : -1;
          state.camX = state.localPlayer.x;
          state.camY = state.localPlayer.y;
        }
        state.hasJoined = true;
        state.isSynced = true;
        updateEconomyAndCompanyUI();
        if (msg.activeMealRally && typeof actions.handleMealRallyEvent === "function") {
          actions.handleMealRallyEvent(msg.activeMealRally, true);
        }
        if (firstSync) {
          showToast(
            msg.resumed
              ? `Welcome back, ${state.localPlayer.name}! Resumed where you left off.`
              : `Welcome to ${msg.officeName || "the office"}, ${state.localPlayer.name}!`,
          );
        }
      } else if (msg.type === "economy_update") {
        if (msg.economy) applyEconomySnapshot(msg.economy);
        if (dom.bankBackdrop.classList.contains("open") && typeof actions.renderBankModal === "function") {
          actions.renderBankModal();
        }
        if (dom.shopBackdrop.classList.contains("open")) {
          actions.loadShopCatalog();
        }
        if (dom.mealBellPopover.classList.contains("open") && typeof actions.refreshMealPopoverCost === "function") {
          actions.refreshMealPopoverCost();
        }
        if (dom.coffeeTreatPicker.classList.contains("open") && typeof actions.populateTreatTargets === "function") {
          actions.populateTreatTargets();
        }
      } else if (msg.type === "company_update") {
        if (msg.company) applyCompanySnapshot(msg.company);
        if (dom.bankBackdrop.classList.contains("open") && typeof actions.renderBankModal === "function") {
          actions.renderBankModal();
        }
        if (dom.shopBackdrop.classList.contains("open")) {
          actions.loadShopCatalog();
        }
        if (state.buildMode && state.buildTool === "add_furniture") {
          actions.renderBuildSubOptions();
        }
      } else if (msg.type === "terrace_unlocked") {
        state.companyState.terraceUnlocked = true;
        if (typeof OfficeWorld.setTerraceUnlocked === "function") {
          OfficeWorld.setTerraceUnlocked(true);
        }
        if (msg.company) applyCompanySnapshot(msg.company);
        if (msg.economy) applyEconomySnapshot(msg.economy);
        if (msg.layout && typeof OfficeWorld.applyLayout === "function") {
          OfficeWorld.applyLayout(msg.layout);
        }
        renderer.spawnConfetti(1584, 260);
        renderer.spawnConfetti(1584, 670);
        showToast("East Rooftop Garden Terrace unlocked! Walk through the east glass doors to explore.");
        if (dom.bankBackdrop.classList.contains("open") && typeof actions.renderBankModal === "function") {
          actions.renderBankModal();
        }
      } else if (msg.type === "force_logout") {
        actions.setBuildMode(false);
        actions.closeShopModal();
        if (typeof actions.closeMobileMenu === "function") actions.closeMobileMenu();
        if (typeof actions.closeAdminPinPopover === "function") actions.closeAdminPinPopover();
        if (typeof actions.setChatOpen === "function") actions.setChatOpen(false);
        if (typeof actions.closeBankModal === "function") actions.closeBankModal();
        if (typeof actions.closeSocialPopovers === "function") actions.closeSocialPopovers();
        if (typeof actions.hideMealRallyBanner === "function") actions.hideMealRallyBanner();
        state.sessionToken = "";
        setStoredToken("");
        state.currentAccount = null;
        state.unlimitedMode = false;
        updateCoinsUI(0, false);
        state.wantsJoin = false;
        state.hasJoined = false;
        state.isSynced = false;
        state.walkPath = [];
        dom.coinsPill.classList.remove("show");
        if (dom.bankPill) dom.bankPill.classList.remove("show");
        actions.setModalMode("auth");
        actions.switchAuthTab("login");
        const reason = msg.reason || "Your account was removed by an office admin.";
        showAuthError(reason);
        showToast(reason);
      } else if (msg.type === "account_update") {
        const prevUnlim = state.unlimitedMode;
        if (typeof msg.coins === "number" || typeof msg.unlimitedMode === "boolean") {
          const prevCoins = state.currentAccount ? state.currentAccount.coins : null;
          updateCoinsUI(
            typeof msg.coins === "number" ? msg.coins : undefined,
            typeof msg.unlimitedMode === "boolean" ? msg.unlimitedMode : undefined,
          );
          if (typeof msg.coins === "number") {
            if (state.currentAccount) state.currentAccount.coins = msg.coins;
            state.shopState.coins = msg.coins;
            if (prevCoins !== null && msg.coins > prevCoins && !dom.shopBackdrop.classList.contains("open")) {
              showToast(`+${msg.coins - prevCoins} coins earned`);
            }
          }
          if (typeof msg.unlimitedMode === "boolean" && msg.unlimitedMode !== prevUnlim) {
            showToast(
              msg.unlimitedMode
                ? "Admin Unlimited Mode enabled for your account."
                : "Admin Unlimited Mode disabled.",
            );
            if (dom.bankBackdrop.classList.contains("open") && typeof actions.renderBankModal === "function") {
              actions.renderBankModal();
            }
            if (dom.mealBellPopover.classList.contains("open") && typeof actions.refreshMealPopoverCost === "function") {
              actions.refreshMealPopoverCost();
            }
            if (dom.coffeeTreatPicker.classList.contains("open") && typeof actions.populateTreatTargets === "function") {
              actions.populateTreatTargets();
            }
          }
        }
        if (Array.isArray(msg.inventory) && state.currentAccount) {
          state.currentAccount.inventory = msg.inventory;
        }
        if (msg.avatar) {
          if (state.currentAccount) state.currentAccount.avatar = { ...msg.avatar };
          Object.assign(state.localPlayer, msg.avatar);
        }
        if (dom.shopBackdrop.classList.contains("open")) {
          actions.loadShopCatalog();
        } else if (!dom.studioBackdrop.classList.contains("hidden") && state.currentModalMode === "editOnly") {
          actions.renderStudioControls();
        }
        if (state.buildMode && state.buildTool === "add_furniture") {
          actions.renderBuildSubOptions();
        }
      } else if (msg.type === "layout_update") {
        if (msg.layout && typeof OfficeWorld.applyLayout === "function") {
          OfficeWorld.applyLayout(msg.layout);
        }
        if (state.localPlayer.state === "working" && state.localPlayer.deskId >= 0) {
          const desk = OfficeWorld.DESKS.find((d) => d.id === state.localPlayer.deskId);
          if (!desk || Math.hypot(state.localPlayer.x - desk.chairX, state.localPlayer.y - desk.chairY) > 20) {
            state.localPlayer.deskId = -1;
            state.localPlayer.state = "idle";
          }
        }
        if (state.buildMode) {
          actions.renderBuildInspector();
          actions.syncBuildOverlay();
        }
        if (msg.summary && msg.actorName !== state.localPlayer.name) {
          showToast(msg.summary);
        }
      } else if (msg.type === "auth_error") {
        state.wantsJoin = false;
        state.hasJoined = false;
        state.isSynced = false;
        if (msg.code === "DB_UNINITIALIZED") {
          actions.setModalMode("uninit");
        } else {
          state.sessionToken = "";
          setStoredToken("");
          state.currentAccount = null;
          actions.setModalMode("auth");
          actions.switchAuthTab("login");
          showAuthError(msg.error || "Please log in to continue.");
        }
      } else if (msg.type === "session_taken") {
        state.wantsJoin = false;
        state.hasJoined = false;
        state.isSynced = false;
        state.walkPath = [];
        if (state.currentAccount) {
          actions.populateWelcomeBack();
          actions.setModalMode("welcomeBack");
        } else {
          actions.setModalMode("auth");
        }
        showAuthError(msg.message || "Your account connected on another device.");
      } else if (msg.type === "state") {
        state.worldState = msg;
        dom.onlineBadge.textContent = `${msg.onlineCount || 0} Online`;
        if (typeof msg.terraceUnlocked === "boolean" && msg.terraceUnlocked !== state.companyState.terraceUnlocked) {
          state.companyState.terraceUnlocked = msg.terraceUnlocked;
          updateEconomyAndCompanyUI();
        }
        if (typeof msg.companyCoins === "number" && msg.companyCoins !== state.companyState.companyCoins) {
          state.companyState.companyCoins = msg.companyCoins;
          updateEconomyAndCompanyUI();
        }
        if (
          msg.economy &&
          (msg.economy.multiplier !== state.economy.multiplier || msg.economy.totalCoins !== state.economy.totalCoins)
        ) {
          applyEconomySnapshot(msg.economy);
        }
        if (dom.planePicker.classList.contains("open")) {
          actions.populatePlaneTargets();
        }
        if (dom.coffeeTreatPicker.classList.contains("open") && typeof actions.populateTreatTargets === "function") {
          actions.populateTreatTargets();
        }
      } else if (msg.type === "event" && msg.event) {
        const e = msg.event;
        if (e.kind === "plane_impact" && Number.isFinite(e.x)) {
          renderer.spawnConfetti(e.x, e.y);
        } else if (e.kind === "coffee_delivery" && Number.isFinite(e.x)) {
          renderer.spawnSparkle(e.x, e.y - 10, "#f59e0b");
          if (e.isTreat) {
            renderer.spawnConfetti(e.x, e.y - 12);
            if (e.text) showToast(e.text);
          }
        } else if (e.kind === "meal_rally" && typeof actions.handleMealRallyEvent === "function") {
          actions.handleMealRallyEvent(e, false);
        } else if (e.kind === "meal_rally_update" && typeof actions.handleMealRallyUpdate === "function") {
          actions.handleMealRallyUpdate(e);
        }
      }
    });

    ws.addEventListener("close", () => {
      dom.connDot.classList.add("reconnecting");
      state.reconnectTimer = setTimeout(connectWs, state.reconnectDelay);
      state.reconnectDelay = Math.min(8000, Math.round(state.reconnectDelay * 1.5));
    });

    ws.addEventListener("error", () => {
      try {
        ws.close();
      } catch {}
    });
  }

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && (!state.ws || state.ws.readyState === WebSocket.CLOSED || state.ws.readyState === WebSocket.CLOSING)) {
      connectWs();
    }
  });
  window.addEventListener("online", () => {
    if (!state.ws || state.ws.readyState !== WebSocket.OPEN) connectWs();
  });
  setInterval(() => {
    if (state.ws && state.ws.readyState === WebSocket.OPEN) {
      sendWs({ type: "ping" });
    }
  }, 20000);

  Object.assign(actions, {
    sendWs,
    sendJoinPayload,
    connectWs,
  });
}
