import { PREVIEW_DIRS, getZoneName } from "./context.js";

export function initAuthStudio(ctx) {
  const {
    OfficeWorld,
    opts,
    dom,
    state,
    actions,
    showToast,
    showAuthError,
    defaultAvatar,
    getOwnedShopIds,
    updateCoinsUI,
    updateEconomyAndCompanyUI,
    setStoredToken,
    setStoredJoystickPref,
  } = ctx;

  // ---- Mobile Overflow HUD Menu (<= 768px) & Joystick Visibility Toggle ----
  function syncJoystickToggleUI() {
    const enabled = Boolean(state.joystickEnabled);
    document.body.classList.toggle("joystick-hidden", !enabled);
    if (dom.toggleJoystickLabel) {
      dom.toggleJoystickLabel.textContent = `On-Screen Joystick: ${enabled ? "On" : "Off"}`;
    }
    if (dom.toggleJoystickBtn) {
      dom.toggleJoystickBtn.classList.toggle("active", enabled);
    }
  }
  syncJoystickToggleUI();

  function setMobileMenuOpen(open) {
    const next = Boolean(open);
    state.mobileMenuOpen = next;
    if (dom.mobileHudMenu) dom.mobileHudMenu.classList.toggle("open", next);
    if (dom.mobileMenuBtn) {
      dom.mobileMenuBtn.classList.toggle("active", next);
      dom.mobileMenuBtn.setAttribute("aria-expanded", next ? "true" : "false");
    }
  }

  function closeMobileMenu() {
    setMobileMenuOpen(false);
  }

  const mobileMq = window.matchMedia ? window.matchMedia("(max-width: 768px)") : null;
  function syncResponsiveTopBar() {
    const isMobile = mobileMq ? mobileMq.matches : window.innerWidth <= 768;
    if (!dom.hudLeftGroup || !dom.hudRightGroup || !dom.mobileMenuStatusSlot || !dom.mobileMenuActionsSlot) return;
    if (isMobile) {
      if (dom.zonePill) dom.mobileMenuStatusSlot.appendChild(dom.zonePill);
      if (dom.hudCpiPill) dom.mobileMenuStatusSlot.appendChild(dom.hudCpiPill);
      for (const btn of [
        dom.buildToggleBtn,
        dom.cameraToggleBtn,
        dom.editAvatarBtn,
        dom.adminModeBtn,
        dom.leaveOfficeBtn,
        dom.logoutBtn,
      ]) {
        if (btn) dom.mobileMenuActionsSlot.appendChild(btn);
      }
    } else {
      closeMobileMenu();
      if (dom.hudCpiPill) dom.hudLeftGroup.appendChild(dom.hudCpiPill);
      if (dom.zonePill) dom.hudLeftGroup.appendChild(dom.zonePill);
      for (const btn of [
        dom.buildToggleBtn,
        dom.cameraToggleBtn,
        dom.editAvatarBtn,
        dom.adminModeBtn,
        dom.leaveOfficeBtn,
        dom.logoutBtn,
      ]) {
        if (btn) dom.hudRightGroup.insertBefore(btn, dom.mobileMenuBtn || null);
      }
    }
  }
  syncResponsiveTopBar();
  if (mobileMq && typeof mobileMq.addEventListener === "function") {
    mobileMq.addEventListener("change", syncResponsiveTopBar);
  } else {
    window.addEventListener("resize", syncResponsiveTopBar);
  }

  if (dom.mobileMenuBtn) {
    dom.mobileMenuBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (!state.mobileMenuOpen) {
        dom.planePicker.classList.remove("open");
        if (typeof actions.closeSocialPopovers === "function") actions.closeSocialPopovers();
      }
      setMobileMenuOpen(!state.mobileMenuOpen);
    });
  }

  if (dom.mobileMenuActionsSlot) {
    dom.mobileMenuActionsSlot.addEventListener("click", (e) => {
      if (e.target.closest(".hud-btn")) {
        closeMobileMenu();
      }
    });
  }

  if (dom.toggleJoystickBtn) {
    dom.toggleJoystickBtn.addEventListener("click", () => {
      state.joystickEnabled = !state.joystickEnabled;
      setStoredJoystickPref(state.joystickEnabled);
      if (!state.joystickEnabled) {
        state.joystickVec = { x: 0, y: 0 };
      }
      syncJoystickToggleUI();
      showToast(state.joystickEnabled ? "On-screen joystick enabled." : "On-screen joystick hidden — tap floor to walk.");
    });
  }

  document.addEventListener("pointerdown", (e) => {
    if (state.mobileMenuOpen) {
      if (
        !(dom.mobileHudMenu && dom.mobileHudMenu.contains(e.target)) &&
        !(dom.mobileMenuBtn && dom.mobileMenuBtn.contains(e.target))
      ) {
        closeMobileMenu();
      }
    }
    if (dom.adminPinPopover && dom.adminPinPopover.classList.contains("open")) {
      if (
        !dom.adminPinPopover.contains(e.target) &&
        !(dom.adminModeBtn && dom.adminModeBtn.contains(e.target))
      ) {
        closeAdminPinPopover();
      }
    }
  });

  // ---- PIN-Protected Admin Unlimited Mode Toggle (/play) ----
  function showAdminPinErr(msg) {
    if (!dom.adminPinErr) return;
    dom.adminPinErr.textContent = msg || "";
    dom.adminPinErr.classList.toggle("show", Boolean(msg));
  }

  function closeAdminPinPopover() {
    if (!dom.adminPinPopover) return;
    dom.adminPinPopover.classList.remove("open");
    showAdminPinErr("");
    if (dom.adminModePinInput) dom.adminModePinInput.value = "";
  }

  async function toggleSelfAdminMode(enabled, pin = "") {
    if (!state.sessionToken) {
      showToast("Log in first to use Admin Mode.");
      return false;
    }
    const headers = {
      "Content-Type": "application/json",
      Authorization: `Bearer ${state.sessionToken}`,
    };
    if (pin) headers["X-Admin-Pin"] = pin;
    try {
      const res = await fetch("/api/admin/toggle-self-unlimited", {
        method: "POST",
        headers,
        body: JSON.stringify({ enabled, adminPin: pin || undefined }),
      });
      const data = await res.json();
      if (!res.ok) {
        showAdminPinErr(data.error || "Invalid Admin PIN.");
        return false;
      }
      const nextUnlim = Boolean(data.unlimitedMode);
      updateCoinsUI(
        typeof data.coins === "number" ? data.coins : state.currentAccount ? state.currentAccount.coins : undefined,
        nextUnlim,
      );
      closeAdminPinPopover();
      if (dom.shopBackdrop.classList.contains("open") && typeof actions.loadShopCatalog === "function") {
        actions.loadShopCatalog();
      }
      if (dom.bankBackdrop.classList.contains("open") && typeof actions.renderBankModal === "function") {
        actions.renderBankModal();
      }
      if (dom.mealBellPopover.classList.contains("open") && typeof actions.refreshMealPopoverCost === "function") {
        actions.refreshMealPopoverCost();
      }
      if (dom.coffeeTreatPicker.classList.contains("open") && typeof actions.populateTreatTargets === "function") {
        actions.populateTreatTargets();
      }
      showToast(
        nextUnlim
          ? "Admin Unlimited Mode enabled — zero-cost testing active."
          : "Admin Unlimited Mode disabled — normal coin rules restored.",
      );
      return true;
    } catch {
      showAdminPinErr("Network error verifying Admin PIN.");
      return false;
    }
  }

  if (dom.adminModeBtn) {
    dom.adminModeBtn.addEventListener("click", async (e) => {
      e.stopPropagation();
      if (!state.sessionToken || !state.currentAccount) {
        showToast("Log in first to toggle Admin Mode.");
        return;
      }
      if (state.unlimitedMode) {
        await toggleSelfAdminMode(false);
        return;
      }
      closeMobileMenu();
      dom.planePicker.classList.remove("open");
      if (typeof actions.closeSocialPopovers === "function") actions.closeSocialPopovers();
      showAdminPinErr("");
      if (dom.adminPinPopover) {
        const open = dom.adminPinPopover.classList.toggle("open");
        if (open && dom.adminModePinInput) {
          setTimeout(() => dom.adminModePinInput.focus(), 30);
        }
      }
    });
  }

  if (dom.adminPinCloseBtn) {
    dom.adminPinCloseBtn.addEventListener("click", closeAdminPinPopover);
  }

  if (dom.adminPinForm) {
    dom.adminPinForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      showAdminPinErr("");
      const pin = dom.adminModePinInput ? dom.adminModePinInput.value.trim() : "";
      if (!pin) {
        showAdminPinErr("Please enter the Admin PIN.");
        return;
      }
      if (dom.adminPinSubmitBtn) dom.adminPinSubmitBtn.disabled = true;
      await toggleSelfAdminMode(true, pin);
      if (dom.adminPinSubmitBtn) dom.adminPinSubmitBtn.disabled = false;
    });
  }

  function setModalMode(mode) {
    state.currentModalMode = mode;
    showAuthError("");
    dom.uninitView.style.display = mode === "uninit" ? "flex" : "none";
    dom.welcomeBackView.style.display = mode === "welcomeBack" ? "flex" : "none";
    dom.authView.style.display = mode === "auth" ? "flex" : "none";
    dom.editOnlyView.style.display = mode === "editOnly" ? "flex" : "none";

    if (mode === "auth") {
      dom.registerStudioSlot.appendChild(dom.avatarStudioNode);
      dom.avatarStudioNode.style.display = "grid";
      dom.modalSubtitle.textContent = "Log in or create a coworker account — synced across all your devices";
    } else if (mode === "editOnly") {
      dom.editStudioSlot.appendChild(dom.avatarStudioNode);
      dom.avatarStudioNode.style.display = "grid";
      dom.modalSubtitle.textContent = "Customize your 16-bit avatar — saved automatically to the office database";
    } else if (mode === "welcomeBack") {
      dom.avatarStudioNode.style.display = "none";
      dom.modalSubtitle.textContent = "Your coworker session is active — click below to jump right back in";
    } else if (mode === "uninit") {
      dom.avatarStudioNode.style.display = "none";
      dom.modalSubtitle.textContent = "Office setup required before coworkers can join";
    }

    dom.studioBackdrop.classList.remove("hidden");
  }

  function switchAuthTab(tab) {
    showAuthError("");
    const isLogin = tab === "login";
    dom.tabLoginBtn.classList.toggle("active", isLogin);
    dom.tabRegisterBtn.classList.toggle("active", !isLogin);
    dom.loginForm.style.display = isLogin ? "flex" : "none";
    dom.registerForm.style.display = isLogin ? "none" : "flex";
    if (!isLogin) renderStudioControls();
  }

  dom.tabLoginBtn.addEventListener("click", () => switchAuthTab("login"));
  dom.tabRegisterBtn.addEventListener("click", () => switchAuthTab("register"));

  function renderStudioControls() {
    dom.nameInput.value = state.avatarDraft.name || "";

    dom.hairStyleRow.innerHTML = "";
    for (const hs of opts.hairStyles) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "chip-btn" + (state.avatarDraft.hairStyle === hs.id ? " selected" : "");
      btn.textContent = hs.label;
      btn.addEventListener("click", () => {
        state.avatarDraft.hairStyle = hs.id;
        renderStudioControls();
      });
      dom.hairStyleRow.appendChild(btn);
    }

    dom.hairColorRow.innerHTML = "";
    for (const hc of opts.hairColors) {
      const sw = document.createElement("button");
      sw.type = "button";
      sw.title = hc.name;
      sw.className = "swatch" + (state.avatarDraft.hairColor === hc.hex ? " selected" : "");
      sw.style.backgroundColor = hc.hex;
      sw.addEventListener("click", () => {
        state.avatarDraft.hairColor = hc.hex;
        renderStudioControls();
      });
      dom.hairColorRow.appendChild(sw);
    }

    const ownedIds = getOwnedShopIds();

    dom.outfitStyleRow.innerHTML = "";
    for (const ofst of opts.outfitStyles) {
      if (!ofst.free && !ownedIds.has(ofst.shopId)) continue;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "chip-btn" + ((state.avatarDraft.outfitStyle || "tee") === ofst.id ? " selected" : "");
      btn.textContent = ofst.label;
      btn.addEventListener("click", () => {
        state.avatarDraft.outfitStyle = ofst.id;
        renderStudioControls();
      });
      dom.outfitStyleRow.appendChild(btn);
    }

    dom.shirtColorRow.innerHTML = "";
    for (const sc of opts.shirtColors) {
      const sw = document.createElement("button");
      sw.type = "button";
      sw.title = sc.name;
      sw.className = "swatch" + (state.avatarDraft.shirtColor === sc.hex ? " selected" : "");
      sw.style.backgroundColor = sc.hex;
      sw.addEventListener("click", () => {
        state.avatarDraft.shirtColor = sc.hex;
        renderStudioControls();
      });
      dom.shirtColorRow.appendChild(sw);
    }

    dom.skinColorRow.innerHTML = "";
    for (const sk of opts.skinColors) {
      const sw = document.createElement("button");
      sw.type = "button";
      sw.title = sk.name;
      sw.className = "swatch" + (state.avatarDraft.skinColor === sk.hex ? " selected" : "");
      sw.style.backgroundColor = sk.hex;
      sw.addEventListener("click", () => {
        state.avatarDraft.skinColor = sk.hex;
        renderStudioControls();
      });
      dom.skinColorRow.appendChild(sw);
    }

    dom.accessoryRow.innerHTML = "";
    for (const ac of opts.accessories) {
      if (!ac.free && !ownedIds.has(ac.shopId)) continue;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "chip-btn" + ((state.avatarDraft.accessory || "none") === ac.id ? " selected" : "");
      btn.textContent = ac.label;
      btn.addEventListener("click", () => {
        state.avatarDraft.accessory = ac.id;
        renderStudioControls();
      });
      dom.accessoryRow.appendChild(btn);
    }

    dom.trailRow.innerHTML = "";
    for (const tr of opts.trails) {
      if (!tr.free && !ownedIds.has(tr.shopId)) continue;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "chip-btn" + ((state.avatarDraft.trail || "none") === tr.id ? " selected" : "");
      btn.textContent = tr.label;
      btn.addEventListener("click", () => {
        state.avatarDraft.trail = tr.id;
        renderStudioControls();
      });
      dom.trailRow.appendChild(btn);
    }
  }

  dom.nameInput.addEventListener("input", () => {
    state.avatarDraft.name = dom.nameInput.value.slice(0, 18);
  });

  dom.regUsername.addEventListener("input", () => {
    if (!dom.nameInput.dataset.touched) {
      const u = dom.regUsername.value.trim();
      state.avatarDraft.name = u ? u.charAt(0).toUpperCase() + u.slice(1, 18) : "";
      dom.nameInput.value = state.avatarDraft.name;
    }
  });

  dom.nameInput.addEventListener("change", () => {
    dom.nameInput.dataset.touched = "1";
  });

  dom.turnLeftBtn.addEventListener("click", () => {
    state.previewDirIdx = (state.previewDirIdx + 1) % PREVIEW_DIRS.length;
  });

  dom.randomBtn.addEventListener("click", () => {
    const keepName = dom.nameInput.value.trim();
    state.avatarDraft = defaultAvatar();
    if (keepName) state.avatarDraft.name = keepName;
    renderStudioControls();
  });

  renderStudioControls();

  function applyLoadedAccount(user, officeName) {
    state.currentAccount = user;
    state.avatarDraft = { ...user.avatar };
    Object.assign(state.localPlayer, user.avatar);
    state.localPlayer.id = user.username;
    state.localPlayer.username = user.username;
    updateCoinsUI(user.coins, Boolean(user.unlimitedMode));
    updateEconomyAndCompanyUI();
    if (officeName) {
      dom.modalOfficeTitle.textContent = `🏢 ${officeName}`;
    }
    if (user.position) {
      state.localPlayer.x = user.position.x;
      state.localPlayer.y = user.position.y;
      state.localPlayer.dir = user.position.dir || "down";
      state.localPlayer.state = user.position.state || "idle";
      state.localPlayer.deskId = Number.isInteger(user.position.deskId) ? user.position.deskId : -1;
      state.camX = state.localPlayer.x;
      state.camY = state.localPlayer.y;
    }
  }

  function populateWelcomeBack() {
    if (!state.currentAccount) return;
    dom.wbDisplayName.textContent = state.currentAccount.avatar.name || state.currentAccount.username;
    dom.wbUsername.textContent = `@${state.currentAccount.username}`;
    dom.wbCoins.textContent = String(state.currentAccount.coins ?? 100);
    if (state.currentAccount.position) {
      const pos = state.currentAccount.position;
      const deskObj =
        pos.state === "working" && pos.deskId >= 0
          ? OfficeWorld.DESKS.find((d) => d.id === pos.deskId)
          : null;
      const place = deskObj
        ? deskObj.label
          ? `${deskObj.label}'s desk`
          : `Desk #${deskObj.id + 1}`
        : getZoneName(pos.x, pos.y);
      dom.wbResumeHint.textContent = `Will resume right at ${place}.`;
      dom.wbEnterBtn.textContent = "Continue in Office →";
    } else {
      dom.wbResumeHint.textContent = "Ready to arrive via the entrance elevator.";
      dom.wbEnterBtn.textContent = "Enter Office →";
    }
  }

  async function bootstrapSession() {
    try {
      const stRes = await fetch("/api/db/status", { cache: "no-store" });
      const st = await stRes.json();
      if (st.officeName) dom.modalOfficeTitle.textContent = `🏢 ${st.officeName}`;
      if (!st.initialized) {
        setModalMode("uninit");
        return;
      }
    } catch {
      // Proceed and let WS/auth show error if offline
    }

    if (state.sessionToken) {
      try {
        const res = await fetch("/api/auth/me", {
          headers: { Authorization: `Bearer ${state.sessionToken}` },
          cache: "no-store",
        });
        if (res.ok) {
          const data = await res.json();
          if (data.layout && typeof OfficeWorld.applyLayout === "function") {
            OfficeWorld.applyLayout(data.layout);
          }
          applyLoadedAccount(data.user, data.officeName);
          populateWelcomeBack();
          setModalMode("welcomeBack");
          return;
        }
      } catch {}
      state.sessionToken = "";
      setStoredToken("");
    }

    setModalMode("auth");
    switchAuthTab("login");
  }

  function enterOfficeWithCurrentSession() {
    if (!state.sessionToken || !state.currentAccount) {
      setModalMode("auth");
      return;
    }
    dom.studioBackdrop.classList.add("hidden");
    state.wantsJoin = true;
    actions.sendJoinPayload(false);
  }

  dom.wbEnterBtn.addEventListener("click", enterOfficeWithCurrentSession);

  dom.wbEditAvatarBtn.addEventListener("click", () => {
    if (!state.currentAccount) return;
    state.editingBeforeEnter = true;
    state.avatarDraft = { ...state.currentAccount.avatar };
    renderStudioControls();
    setModalMode("editOnly");
  });

  function performLogOut(toastMessage = "Logged out.") {
    closeMobileMenu();
    closeAdminPinPopover();
    actions.setBuildMode(false);
    actions.closeShopModal();
    if (typeof actions.closeBankModal === "function") actions.closeBankModal();
    if (typeof actions.closeSocialPopovers === "function") actions.closeSocialPopovers();
    if (typeof actions.setChatOpen === "function") actions.setChatOpen(false);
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
    if (state.ws) {
      try {
        state.ws.close();
      } catch {}
    }
    state.avatarDraft = defaultAvatar();
    dom.loginPassword.value = "";
    dom.regPassword.value = "";
    setModalMode("auth");
    switchAuthTab("login");
    if (toastMessage) showToast(toastMessage);
  }

  dom.wbSwitchBtn.addEventListener("click", () => performLogOut("Switched account — please log in."));
  dom.logoutBtn.addEventListener("click", () => performLogOut("Logged out. Your avatar stays in the office!"));

  dom.loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    showAuthError("");
    const username = dom.loginUsername.value.trim();
    const password = dom.loginPassword.value;
    if (!username || !password) {
      showAuthError("Please enter both username and password.");
      return;
    }
    dom.loginSubmitBtn.disabled = true;
    dom.loginSubmitBtn.textContent = "Logging in…";
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        showAuthError(data.error || "Login failed.");
        return;
      }
      state.sessionToken = data.token;
      setStoredToken(state.sessionToken);
      applyLoadedAccount(data.user, data.officeName);
      enterOfficeWithCurrentSession();
    } catch {
      showAuthError("Network error while logging in.");
    } finally {
      dom.loginSubmitBtn.disabled = false;
      dom.loginSubmitBtn.textContent = "Log In & Enter →";
    }
  });

  dom.registerForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    showAuthError("");
    const username = dom.regUsername.value.trim();
    const password = dom.regPassword.value;
    const avatarPayload = {
      ...state.avatarDraft,
      name: (dom.nameInput.value.trim() || username).slice(0, 18),
    };

    dom.regSubmitBtn.disabled = true;
    dom.regSubmitBtn.textContent = "Creating account…";
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password, avatar: avatarPayload }),
      });
      const data = await res.json();
      if (!res.ok) {
        showAuthError(data.error || "Registration failed.");
        return;
      }
      state.sessionToken = data.token;
      setStoredToken(state.sessionToken);
      applyLoadedAccount(data.user, data.officeName);
      enterOfficeWithCurrentSession();
    } catch {
      showAuthError("Network error while registering.");
    } finally {
      dom.regSubmitBtn.disabled = false;
      dom.regSubmitBtn.textContent = "Create Account & Enter →";
    }
  });

  dom.editAvatarBtn.addEventListener("click", () => {
    if (!state.currentAccount) return;
    state.editingBeforeEnter = !state.hasJoined;
    state.avatarDraft = { ...state.currentAccount.avatar };
    renderStudioControls();
    setModalMode("editOnly");
  });

  dom.cancelEditBtn.addEventListener("click", () => {
    if (state.editingBeforeEnter && !state.hasJoined) {
      populateWelcomeBack();
      setModalMode("welcomeBack");
    } else {
      dom.studioBackdrop.classList.add("hidden");
    }
  });

  dom.saveAvatarBtn.addEventListener("click", async () => {
    if (!state.sessionToken || !state.currentAccount) return;
    const updatedAvatar = {
      ...state.avatarDraft,
      name: (dom.nameInput.value.trim() || state.currentAccount.username).slice(0, 18),
    };
    dom.saveAvatarBtn.disabled = true;
    try {
      if (state.hasJoined && state.ws && state.ws.readyState === WebSocket.OPEN) {
        actions.sendWs({ type: "update_avatar", avatar: updatedAvatar });
        state.currentAccount.avatar = updatedAvatar;
        Object.assign(state.localPlayer, updatedAvatar);
        dom.studioBackdrop.classList.add("hidden");
        showToast("Avatar saved!");
      } else {
        const res = await fetch("/api/auth/avatar", {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${state.sessionToken}`,
          },
          body: JSON.stringify({ avatar: updatedAvatar }),
        });
        const data = await res.json();
        if (!res.ok) {
          showAuthError(data.error || "Failed to update avatar.");
          return;
        }
        applyLoadedAccount(data.user);
        populateWelcomeBack();
        setModalMode("welcomeBack");
        showToast("Avatar saved!");
      }
    } catch {
      showAuthError("Network error saving avatar.");
    } finally {
      dom.saveAvatarBtn.disabled = false;
    }
  });

  dom.cameraToggleBtn.addEventListener("click", () => {
    if (state.buildMode) {
      showToast("Exit Build Mode to switch camera view.");
      return;
    }
    state.cameraMode = state.cameraMode === "follow" ? "full" : "follow";
    dom.cameraToggleBtn.textContent = state.cameraMode === "follow" ? "🔍 Follow Me" : "🗺️ Full Office";
    dom.cameraToggleBtn.classList.toggle("active", state.cameraMode === "follow");
  });

  dom.leaveOfficeBtn.addEventListener("click", () => {
    if (!state.hasJoined && !state.wantsJoin) return;
    closeMobileMenu();
    actions.setBuildMode(false);
    actions.closeShopModal();
    if (typeof actions.closeBankModal === "function") actions.closeBankModal();
    if (typeof actions.closeSocialPopovers === "function") actions.closeSocialPopovers();
    if (typeof actions.setChatOpen === "function") actions.setChatOpen(false);
    actions.sendWs({ type: "leave" });
    state.wantsJoin = false;
    state.hasJoined = false;
    state.isSynced = false;
    state.walkPath = [];
    if (state.currentAccount) {
      populateWelcomeBack();
      setModalMode("welcomeBack");
    } else {
      setModalMode("auth");
    }
    showToast("You clocked out of the office.");
  });

  Object.assign(actions, {
    setModalMode,
    switchAuthTab,
    renderStudioControls,
    populateWelcomeBack,
    bootstrapSession,
    setMobileMenuOpen,
    closeMobileMenu,
    closeAdminPinPopover,
  });
}
