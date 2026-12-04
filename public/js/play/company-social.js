import { escapeHtml } from "../shared/utils.js";
import { computeInflatedPrice, formatMultiplier, getZoneName } from "./context.js";

function formatCompanyLedgerReason(entry) {
  const actor = entry.actorUsername ? `@${entry.actorUsername}` : "Team";
  if (entry.reason === "deposit") {
    return `${actor} donated to Piggy Bank`;
  }
  if (entry.reason === "admin_piggy_grant") {
    return `${actor} topped up Piggy Bank (Admin)`;
  }
  if (entry.reason === "admin_grant") {
    return `Admin granted treasury coins`;
  }
  if (entry.reason === "company_furniture") {
    const name = entry.metadata && entry.metadata.name ? entry.metadata.name : "Office Decor";
    return `${actor} bought ${name} for office`;
  }
  if (entry.reason === "unlock_terrace") {
    return `${actor} unlocked Rooftop Garden Terrace`;
  }
  return `${actor} · ${String(entry.reason || "update").replace(/_/g, " ")}`;
}

export function initCompanyAndSocial(ctx) {
  const {
    dom,
    state,
    actions,
    showToast,
    updateCoinsUI,
    applyEconomySnapshot,
    applyCompanySnapshot,
  } = ctx;

  // Lightweight metallic service-bell chime for /play (autoplay-safe)
  let clientAudioCtx = null;
  function playClientBell() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!clientAudioCtx) clientAudioCtx = new AC();
      if (clientAudioCtx.state === "suspended") {
        clientAudioCtx.resume().catch(() => {});
      }
      if (clientAudioCtx.state !== "running") return;

      const t = clientAudioCtx.currentTime;
      const partials = [
        { freq: 1318.51, amp: 0.09, decay: 0.9 },
        { freq: 1975.53, amp: 0.055, decay: 0.72 },
        { freq: 3322.44, amp: 0.03, decay: 0.45 },
      ];
      for (const p of partials) {
        const osc = clientAudioCtx.createOscillator();
        const gain = clientAudioCtx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(p.freq, t);
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.linearRampToValueAtTime(p.amp, t + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + p.decay);
        osc.connect(gain);
        gain.connect(clientAudioCtx.destination);
        osc.start(t);
        osc.stop(t + p.decay + 0.04);
      }
    } catch {}
  }

  function renderInflationBanner(el) {
    if (!el) return;
    const econ = state.economy || {
      totalCoins: 0,
      multiplier: 1.0,
      inflationPct: 0,
      tierName: "Stable",
      nextThreshold: 2000,
    };
    const mult = Number.isFinite(econ.multiplier) ? econ.multiplier : 1.0;
    const pct = econ.inflationPct || 0;
    const total = (econ.totalCoins || 0).toLocaleString();
    const nextPart = econ.nextThreshold
      ? `Next tier at ${Number(econ.nextThreshold).toLocaleString()}`
      : "Peak market tier";

    el.className =
      "inflation-banner" +
      (mult >= 1.85 ? " hot" : mult > 1.001 ? " inflated" : "");
    el.innerHTML =
      `<span>Market CPI: <strong>${escapeHtml(formatMultiplier(mult))}</strong> (${pct > 0 ? `+${pct}%` : "0%"} · ${escapeHtml(econ.tierName || "Stable")})</span>` +
      `<span>${escapeHtml(total)} coins in circulation · ${escapeHtml(nextPart)}</span>`;
  }

  function setBankMessage(text, kind) {
    if (!dom.bankStatusMsg) return;
    dom.bankStatusMsg.className = kind || "";
    dom.bankStatusMsg.textContent = text || "";
  }

  function closeSocialPopovers() {
    if (dom.coffeeTreatPicker) dom.coffeeTreatPicker.classList.remove("open");
    if (dom.mealBellPopover) dom.mealBellPopover.classList.remove("open");
  }

  // ---- Company Piggy Bank Modal ----
  function renderBankModal() {
    const comp = state.companyState || {};
    const bankCoins = comp.companyCoins || 0;
    const goal = comp.terraceUnlockCost || 2500;
    const unlocked = Boolean(comp.terraceUnlocked);
    const personalCoins = state.currentAccount ? state.currentAccount.coins : state.shopState.coins;

    if (dom.bankPersonalCoins) {
      dom.bankPersonalCoins.textContent = state.unlimitedMode ? "∞" : String(personalCoins ?? 0);
    }
    if (dom.bankTreasuryVal) dom.bankTreasuryVal.textContent = bankCoins.toLocaleString();
    renderInflationBanner(dom.bankInflationBar);

    const pct = unlocked ? 100 : Math.min(100, Math.round((bankCoins / goal) * 100));
    if (dom.terraceProgFill) dom.terraceProgFill.style.width = `${pct}%`;

    if (unlocked) {
      if (dom.terraceProgLabel) dom.terraceProgLabel.textContent = "Unlocked — East Terrace Open!";
      if (dom.terraceGoalTag) {
        dom.terraceGoalTag.textContent = "Unlocked";
        dom.terraceGoalTag.className = "rarity-pill rarity-starter";
      }
      if (dom.unlockTerraceBtn) {
        dom.unlockTerraceBtn.textContent = "Rooftop Garden Terrace Active";
        dom.unlockTerraceBtn.disabled = true;
      }
    } else {
      if (dom.terraceProgLabel) {
        dom.terraceProgLabel.textContent = `${bankCoins.toLocaleString()} / ${goal.toLocaleString()} coins (${pct}%)`;
      }
      if (dom.terraceGoalTag) {
        dom.terraceGoalTag.textContent = "Fixed Goal";
        dom.terraceGoalTag.className = "rarity-pill rarity-rare";
      }
      if (dom.unlockTerraceBtn) {
        const canUnlock = bankCoins >= goal;
        dom.unlockTerraceBtn.disabled = !canUnlock || state.bankBusy;
        dom.unlockTerraceBtn.textContent = canUnlock
          ? `Unlock Rooftop Terrace (${goal.toLocaleString()})`
          : `Need ${(goal - bankCoins).toLocaleString()} more coins`;
      }
    }

    // Top Contributors
    if (dom.bankContributorsList) {
      dom.bankContributorsList.innerHTML = "";
      const list = Array.isArray(comp.topContributors) ? comp.topContributors : [];
      if (list.length === 0) {
        const empty = document.createElement("div");
        empty.className = "hint-text";
        empty.textContent = "No deposits yet — be the first contributor.";
        dom.bankContributorsList.appendChild(empty);
      } else {
        list.forEach((c, idx) => {
          const row = document.createElement("div");
          row.className = "bank-list-row";
          row.innerHTML =
            `<span><strong>#${idx + 1} ${escapeHtml(c.name || c.username)}</strong> <span style="color:#8b9bb4;">@${escapeHtml(c.username)}</span></span>` +
            `<span class="ledger-amt pos">+${Number(c.totalDonated || 0).toLocaleString()}</span>`;
          dom.bankContributorsList.appendChild(row);
        });
      }
    }

    // Treasury Activity
    if (dom.bankLedgerList) {
      dom.bankLedgerList.innerHTML = "";
      const ledger = Array.isArray(comp.ledger) ? comp.ledger : [];
      if (ledger.length === 0) {
        const empty = document.createElement("div");
        empty.className = "hint-text";
        empty.textContent = "No treasury transactions yet.";
        dom.bankLedgerList.appendChild(empty);
      } else {
        for (const entry of ledger) {
          const row = document.createElement("div");
          row.className = "bank-list-row";
          const sign = entry.delta >= 0 ? "+" : "";
          const cls = entry.delta >= 0 ? "pos" : "neg";
          const when = entry.createdAt ? new Date(entry.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "";
          row.innerHTML =
            `<div>` +
            `<div style="font-weight:700;color:#e2e8f0;">${escapeHtml(formatCompanyLedgerReason(entry))}</div>` +
            `<div style="font-size:10px;color:#8b9bb4;">${escapeHtml(when)} · Bal ${Number(entry.balanceAfter || 0).toLocaleString()}</div>` +
            `</div>` +
            `<span class="ledger-amt ${cls}">${sign}${entry.delta}</span>`;
          dom.bankLedgerList.appendChild(row);
        }
      }
    }
  }

  async function loadCompanyStatus() {
    try {
      const res = await fetch("/api/company/status", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      applyCompanySnapshot(data);
      if (dom.bankBackdrop.classList.contains("open")) {
        renderBankModal();
      }
    } catch {}
  }

  async function openBankModal() {
    if (!state.sessionToken || !state.currentAccount) {
      showToast("Log in first to open the Company Piggy Bank.");
      return;
    }
    dom.planePicker.classList.remove("open");
    if (typeof actions.closeMobileMenu === "function") actions.closeMobileMenu();
    if (typeof actions.setChatOpen === "function") actions.setChatOpen(false);
    closeSocialPopovers();
    actions.closeShopModal();
    actions.setBuildMode(false);
    setBankMessage("", "");
    dom.bankBackdrop.classList.add("open");
    renderBankModal();
    await loadCompanyStatus();
  }

  function closeBankModal() {
    dom.bankBackdrop.classList.remove("open");
  }

  async function submitDeposit(amount) {
    if (state.bankBusy || !state.sessionToken) return;
    const amt = parseInt(amount, 10);
    if (!Number.isInteger(amt) || amt < 10) {
      setBankMessage("Minimum deposit is 10 coins.", "err");
      return;
    }
    state.bankBusy = true;
    setBankMessage("", "");
    try {
      const res = await fetch("/api/company/deposit", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${state.sessionToken}`,
        },
        body: JSON.stringify({ amount: amt }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBankMessage(data.error || "Could not complete deposit.", "err");
        return;
      }
      if (typeof data.coins === "number") {
        if (state.currentAccount) state.currentAccount.coins = data.coins;
        state.shopState.coins = data.coins;
        updateCoinsUI(data.coins);
      }
      if (data.company) applyCompanySnapshot(data.company);
      if (data.economy) applyEconomySnapshot(data.economy);
      dom.bankDepositInput.value = "";
      setBankMessage(
        data.unlimitedMode
          ? `Added ${amt} coins to Company Piggy Bank (Admin Mode — 0 personal coins deducted).`
          : `Deposited ${amt} coins into the Company Piggy Bank.`,
        "ok",
      );
      renderBankModal();
    } catch {
      setBankMessage("Network error while depositing coins.", "err");
    } finally {
      state.bankBusy = false;
    }
  }

  async function unlockTerrace() {
    if (state.bankBusy || !state.sessionToken) return;
    state.bankBusy = true;
    setBankMessage("", "");
    try {
      const res = await fetch("/api/company/unlock-terrace", {
        method: "POST",
        headers: { Authorization: `Bearer ${state.sessionToken}` },
      });
      const data = await res.json();
      if (!res.ok) {
        setBankMessage(data.error || "Could not unlock Rooftop Terrace.", "err");
        return;
      }
      if (data.company) applyCompanySnapshot(data.company);
      if (data.economy) applyEconomySnapshot(data.economy);
      if (data.layout && typeof ctx.OfficeWorld.applyLayout === "function") {
        ctx.OfficeWorld.applyLayout(data.layout);
      }
      setBankMessage("East Rooftop Garden Terrace unlocked! Walk through the east glass doors.", "ok");
      showToast("Rooftop Garden Terrace unlocked! Head east to explore.");
      renderBankModal();
    } catch {
      setBankMessage("Network error unlocking Rooftop Terrace.", "err");
    } finally {
      state.bankBusy = false;
    }
  }

  // ---- Treat Coffee Picker ----
  function populateTreatTargets() {
    if (!dom.treatTargetList) return;
    const mult = (state.economy && state.economy.multiplier) || 1.0;
    const baseCost = 50;
    const cost = computeInflatedPrice(baseCost, mult);
    const inflatedNote = cost > baseCost
      ? `<span class="price-strike">${baseCost}</span> <strong>${cost} coins</strong> (${formatMultiplier(mult)} CPI)`
      : `<strong>${cost} coins</strong>`;

    if (dom.treatInflationMeta) {
      dom.treatInflationMeta.innerHTML = state.unlimitedMode
        ? `<strong>Admin Mode: 0 coins</strong> (normal: ${cost}c) · Recipient still receives +20 caffeine bonus`
        : `Drone delivery costs ${inflatedNote} · Recipient receives +20 caffeine bonus`;
    }

    dom.treatTargetList.innerHTML = "";
    const others = (state.worldState && state.worldState.players ? state.worldState.players : []).filter(
      (p) => p.id !== state.localPlayer.id,
    );

    if (others.length === 0) {
      const empty = document.createElement("div");
      empty.className = "hint-text";
      empty.style.padding = "6px 2px";
      empty.textContent = "No other coworkers are in the office right now.";
      dom.treatTargetList.appendChild(empty);
      return;
    }

    const myCoins = state.currentAccount ? state.currentAccount.coins : 0;
    for (const p of others) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "target-item";
      const canAfford = state.unlimitedMode || myCoins >= cost;
      if (!canAfford) btn.style.opacity = "0.6";
      btn.innerHTML =
        `<span class="target-left">` +
        `<span class="target-swatch" style="background:${p.shirtColor || "#38bdf8"}"></span>` +
        `<span>${escapeHtml(p.name)}</span>` +
        `</span>` +
        `<span class="target-zone">${escapeHtml(getZoneName(p.x, p.y))} · ${state.unlimitedMode ? "Free" : `${cost}c`}</span>`;
      btn.addEventListener("click", async () => {
        if (state.socialBusy || !state.sessionToken) return;
        state.socialBusy = true;
        try {
          const res = await fetch("/api/social/treat-coffee", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${state.sessionToken}`,
            },
            body: JSON.stringify({ targetUsername: p.id }),
          });
          const data = await res.json();
          if (!res.ok) {
            showToast(data.error || "Could not dispatch Coffee Drone.");
            return;
          }
          if (typeof data.coins === "number") {
            if (state.currentAccount) state.currentAccount.coins = data.coins;
            state.shopState.coins = data.coins;
            updateCoinsUI(data.coins);
          }
          if (data.economy) applyEconomySnapshot(data.economy);
          dom.coffeeTreatPicker.classList.remove("open");
          showToast(
            data.unlimitedMode
              ? `Coffee Drone dispatched to ${p.name}! (Admin Free)`
              : `Coffee Drone dispatched to ${p.name}! (-${data.costPaid} coins)`,
          );
        } catch {
          showToast("Network error dispatching Coffee Drone.");
        } finally {
          state.socialBusy = false;
        }
      });
      dom.treatTargetList.appendChild(btn);
    }
  }

  function openCoffeeTreatPicker() {
    dom.planePicker.classList.remove("open");
    dom.mealBellPopover.classList.remove("open");
    const open = dom.coffeeTreatPicker.classList.toggle("open");
    if (open) populateTreatTargets();
  }

  // ---- Meal Bell Popover & Live 20s Join Banner ----
  function refreshMealPopoverCost() {
    const mult = (state.economy && state.economy.multiplier) || 1.0;
    const baseCost = 20;
    const cost = computeInflatedPrice(baseCost, mult);
    if (dom.mealInflationMeta) {
      dom.mealInflationMeta.innerHTML = state.unlimitedMode
        ? `Rings TV bell & 20s popup · <strong>Admin Mode: 0 coins</strong> (normal: ${cost}c)`
        : cost > baseCost
          ? `Rings TV bell & 20s popup · Cost: <span class="price-strike">${baseCost}</span> <strong>${cost} coins</strong> (${formatMultiplier(mult)} CPI)`
          : `Rings TV bell & 20s popup · Cost: <strong>${cost} coins</strong>`;
    }
    if (dom.mealBellSubmitBtn) {
      dom.mealBellSubmitBtn.textContent = state.unlimitedMode ? "Ring Bell (Admin Free)" : `Ring Bell (${cost} coins)`;
    }
  }

  function openMealBellPopover() {
    dom.planePicker.classList.remove("open");
    dom.coffeeTreatPicker.classList.remove("open");
    const open = dom.mealBellPopover.classList.toggle("open");
    if (open) {
      refreshMealPopoverCost();
      dom.mealBellInput.focus();
    }
  }

  let rallyCountdownTimer = null;

  function hideMealRallyBanner() {
    if (rallyCountdownTimer) {
      clearInterval(rallyCountdownTimer);
      rallyCountdownTimer = null;
    }
    state.activeMealRally = null;
    if (dom.mealRallyBanner) dom.mealRallyBanner.classList.remove("show");
  }

  function renderMealRallyBanner() {
    const rally = state.activeMealRally;
    if (!rally || Date.now() >= rally.expiresAt) {
      hideMealRallyBanner();
      return;
    }
    const secLeft = Math.max(0, Math.ceil((rally.expiresAt - Date.now()) / 1000));
    if (dom.rallyBannerOrg) dom.rallyBannerOrg.textContent = rally.organizer || "Coworker";
    if (dom.rallyBannerTimer) dom.rallyBannerTimer.textContent = `${secLeft}s`;
    if (dom.rallyBannerMsg) dom.rallyBannerMsg.textContent = rally.message || "Meal Rally! Who is hungry?";

    const list = Array.isArray(rally.participants) ? rally.participants : [];
    if (dom.rallyBannerCrew) {
      dom.rallyBannerCrew.textContent =
        list.length > 0 ? `Joining (${list.length}): ${list.join(", ")}` : "";
    }

    const myName = state.localPlayer.name || (state.currentAccount && state.currentAccount.avatar.name) || "";
    const alreadyIn = Boolean(myName && list.includes(myName));
    if (dom.rallyJoinBtn) {
      dom.rallyJoinBtn.disabled = alreadyIn || !state.hasJoined;
      dom.rallyJoinBtn.textContent = alreadyIn ? "You're In" : "I'm In";
    }
    if (dom.mealRallyBanner) dom.mealRallyBanner.classList.add("show");
  }

  function handleMealRallyEvent(evt, silent = false) {
    if (!evt || !evt.expiresAt || Date.now() >= evt.expiresAt) {
      hideMealRallyBanner();
      return;
    }
    state.activeMealRally = {
      id: evt.rallyId || evt.id,
      organizer: evt.organizer || "Coworker",
      message: evt.message || "Meal Rally! Who is hungry?",
      expiresAt: evt.expiresAt,
      durationMs: evt.durationMs || 20000,
      participants: Array.isArray(evt.participants) ? [...evt.participants] : [],
    };
    if (!silent) {
      playClientBell();
    }
    renderMealRallyBanner();
    if (rallyCountdownTimer) clearInterval(rallyCountdownTimer);
    rallyCountdownTimer = setInterval(renderMealRallyBanner, 250);
  }

  function handleMealRallyUpdate(evt) {
    if (!evt) return;
    if (!state.activeMealRally || (evt.rallyId && state.activeMealRally.id !== evt.rallyId)) {
      if (evt.expiresAt && Date.now() < evt.expiresAt) {
        handleMealRallyEvent(evt, true);
      }
      return;
    }
    if (Array.isArray(evt.participants)) {
      state.activeMealRally.participants = [...evt.participants];
    }
    renderMealRallyBanner();
  }

  // ---- Wire Events ----
  if (dom.bankPill) dom.bankPill.addEventListener("click", () => openBankModal());
  if (dom.shopBankBadge) dom.shopBankBadge.addEventListener("click", () => openBankModal());
  if (dom.bankCloseBtn) dom.bankCloseBtn.addEventListener("click", closeBankModal);
  if (dom.bankBackdrop) {
    dom.bankBackdrop.addEventListener("click", (e) => {
      if (e.target === dom.bankBackdrop) closeBankModal();
    });
    dom.bankBackdrop.querySelectorAll(".bank-preset").forEach((btn) => {
      btn.addEventListener("click", () => submitDeposit(btn.dataset.amt));
    });
  }
  if (dom.bankDepositForm) {
    dom.bankDepositForm.addEventListener("submit", (e) => {
      e.preventDefault();
      submitDeposit(dom.bankDepositInput.value);
    });
  }
  if (dom.bankOpenShopBtn) {
    dom.bankOpenShopBtn.addEventListener("click", () => {
      closeBankModal();
      actions.openShopModal("furniture");
    });
  }
  if (dom.unlockTerraceBtn) {
    dom.unlockTerraceBtn.addEventListener("click", unlockTerrace);
  }

  if (dom.treatCloseBtn) {
    dom.treatCloseBtn.addEventListener("click", () => dom.coffeeTreatPicker.classList.remove("open"));
  }
  if (dom.mealCloseBtn) {
    dom.mealCloseBtn.addEventListener("click", () => dom.mealBellPopover.classList.remove("open"));
  }
  if (dom.mealBellPopover) {
    dom.mealBellPopover.querySelectorAll(".meal-preset-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        dom.mealBellInput.value = btn.dataset.msg || "";
        dom.mealBellInput.focus();
      });
    });
  }
  if (dom.mealBellForm) {
    dom.mealBellForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (state.socialBusy || !state.sessionToken) return;
      state.socialBusy = true;
      dom.mealBellSubmitBtn.disabled = true;
      try {
        const message = dom.mealBellInput.value.trim();
        const res = await fetch("/api/social/meal-rally", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${state.sessionToken}`,
          },
          body: JSON.stringify({ message }),
        });
        const data = await res.json();
        if (!res.ok) {
          showToast(data.error || "Could not ring the Meal Bell.");
          return;
        }
        if (typeof data.coins === "number") {
          if (state.currentAccount) state.currentAccount.coins = data.coins;
          state.shopState.coins = data.coins;
          updateCoinsUI(data.coins);
        }
        if (data.economy) applyEconomySnapshot(data.economy);
        dom.mealBellInput.value = "";
        dom.mealBellPopover.classList.remove("open");
        showToast(data.unlimitedMode ? "Meal Bell rung! (Admin Free)" : `Meal Bell rung! (-${data.costPaid} coins)`);
      } catch {
        showToast("Network error ringing the Meal Bell.");
      } finally {
        state.socialBusy = false;
        dom.mealBellSubmitBtn.disabled = false;
      }
    });
  }

  if (dom.rallyJoinBtn) {
    dom.rallyJoinBtn.addEventListener("click", async () => {
      if (!state.activeMealRally || !state.sessionToken) return;
      dom.rallyJoinBtn.disabled = true;
      try {
        const res = await fetch("/api/social/meal-rally/join", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${state.sessionToken}`,
          },
          body: JSON.stringify({ rallyId: state.activeMealRally.id }),
        });
        const data = await res.json();
        if (res.ok && data.rally) {
          handleMealRallyUpdate({
            rallyId: data.rally.id,
            participants: data.rally.participants,
            expiresAt: data.rally.expiresAt,
          });
          showToast("You joined the Meal Rally!");
        }
      } catch {
        // Fallback over WS
        actions.sendWs({ type: "join_meal_rally", rallyId: state.activeMealRally.id });
      }
    });
  }

  Object.assign(actions, {
    openBankModal,
    closeBankModal,
    loadCompanyStatus,
    renderBankModal,
    openCoffeeTreatPicker,
    populateTreatTargets,
    openMealBellPopover,
    refreshMealPopoverCost,
    closeSocialPopovers,
    handleMealRallyEvent,
    handleMealRallyUpdate,
    hideMealRallyBanner,
    renderInflationBanner,
    playClientBell,
  });
}
