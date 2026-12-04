import { escapeHtml } from "../shared/utils.js";
import { PREVIEW_DIRS } from "./context.js";

const COIN_SVG_SM =
  '<svg class="icon" style="width:13px;height:13px" viewBox="0 0 24 24" aria-hidden="true">' +
  '<circle cx="12" cy="12" r="8"/><path d="M12 8v8M9.5 10.5c0-1 1.1-1.5 2.5-1.5s2.5.5 2.5 1.5-1.1 1.5-2.5 1.5-2.5.5-2.5 1.5 1.1 1.5 2.5 1.5 2.5-.5 2.5-1.5"/></svg>';
const CHECK_SVG_SM =
  '<svg class="icon" style="width:13px;height:13px" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';
const BUILD_SVG_SM =
  '<svg class="icon" style="width:13px;height:13px" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>';

const STARTER_ITEMS_BY_TAB = {
  outfit: [
    { id: "free_outfit_tee", itemType: "outfit", value: "tee", name: "Crew Tee", price: 0, free: true, description: "Classic everyday crew-neck office shirt." },
    { id: "free_outfit_hoodie", itemType: "outfit", value: "hoodie", name: "Hoodie", price: 0, free: true, description: "Cozy sweatshirt with drawstrings and front pocket." },
    { id: "free_outfit_shirt", itemType: "outfit", value: "shirt", name: "Office Shirt", price: 0, free: true, description: "Collared button-up shirt with tie and ID badge." },
  ],
  accessory: [
    { id: "free_acc_none", itemType: "accessory", value: "none", name: "None", price: 0, free: true, description: "Clean natural look without headwear or eyewear." },
    { id: "free_acc_glasses", itemType: "accessory", value: "glasses", name: "Glasses", price: 0, free: true, description: "Crisp studio frames for long focus blocks." },
    { id: "free_acc_headphones", itemType: "accessory", value: "headphones", name: "Headphones", price: 0, free: true, description: "Over-ear wireless studio headphones." },
    { id: "free_acc_cat_ears", itemType: "accessory", value: "cat_ears", name: "Cat Ears", price: 0, free: true, description: "Playful pixel cat-ear headband." },
    { id: "free_acc_cap", itemType: "accessory", value: "cap", name: "Cap", price: 0, free: true, description: "Classic casual office cap." },
  ],
  trail: [
    { id: "free_trail_none", itemType: "trail", value: "none", name: "None", price: 0, free: true, description: "Standard quiet footsteps." },
  ],
};

function formatRarityLabel(rarity, isFree) {
  if (isFree) return "Starter";
  if (rarity === "legendary") return "Legendary";
  if (rarity === "epic") return "Epic";
  if (rarity === "rare") return "Rare";
  return "Common";
}

function formatLedgerReason(reason, metadata) {
  if (reason === "starter_bonus") return "Starter Bonus";
  if (reason === "daily_checkin") return "Daily Check-In";
  if (reason === "desk_work") return "Desk Focus Reward";
  if (reason === "shop_purchase") {
    return metadata && metadata.name ? `Purchased ${metadata.name}` : "Shop Purchase";
  }
  if (reason === "admin_free_purchase") {
    return metadata && metadata.name ? `Admin Free Unlock: ${metadata.name}` : "Admin Free Purchase";
  }
  if (reason === "admin_coffee_treat") {
    return metadata && metadata.to ? `Admin Coffee Drone to @${metadata.to}` : "Admin Coffee Treat";
  }
  if (reason === "admin_meal_rally") return "Admin Meal Bell";
  if (reason === "admin_piggy_grant") return "Admin Piggy Bank Top-Up";
  if (reason === "admin_grant") return "Admin Coin Grant";
  if (reason === "piggy_bank_deposit") return "Deposited to Company Piggy Bank";
  if (reason === "coffee_treat_sent") {
    return metadata && metadata.to ? `Coffee Drone sent to @${metadata.to}` : "Coffee Drone Treat Sent";
  }
  if (reason === "coffee_treat_received") {
    return metadata && metadata.from ? `Caffeine bonus from @${metadata.from}` : "Coffee Treat Bonus";
  }
  if (reason === "meal_rally") return "Rang Office Meal Bell";
  if (reason === "tip_sent") return metadata && metadata.to ? `Tip sent to @${metadata.to}` : "Tip Sent";
  if (reason === "tip_received") return metadata && metadata.from ? `Tip from @${metadata.from}` : "Tip Received";
  return String(reason || "Adjustment").replace(/_/g, " ");
}

export function initShopModal(ctx) {
  const {
    dom,
    state,
    actions,
    showToast,
    updateCoinsUI,
    applyEconomySnapshot,
    applyCompanySnapshot,
  } = ctx;

  function getShopPreviewAvatar() {
    const base = state.currentAccount && state.currentAccount.avatar ? { ...state.currentAccount.avatar } : { ...state.localPlayer };
    if (state.shopPreviewOverride) {
      if (state.shopPreviewOverride.itemType === "outfit") base.outfitStyle = state.shopPreviewOverride.value;
      else if (state.shopPreviewOverride.itemType === "accessory") base.accessory = state.shopPreviewOverride.value;
      else if (state.shopPreviewOverride.itemType === "trail") base.trail = state.shopPreviewOverride.value;
    }
    return base;
  }

  function setShopMessage(text, kind) {
    dom.shopStatusMsg.className = kind ? kind : "";
    dom.shopStatusMsg.textContent = text || "";
  }

  function updateCheckinButtonUI() {
    const claimed = Boolean(state.shopState.checkedInToday);
    dom.checkinBtn.disabled = claimed;
    dom.checkinBtn.classList.toggle("claimed", claimed);
    dom.checkinLabel.textContent = claimed
      ? "Checked In Today"
      : `Daily Check-In (+${state.shopState.dailyReward || 145})`;
  }

  function isItemCurrentlyEquipped(item) {
    const av = state.currentAccount && state.currentAccount.avatar ? state.currentAccount.avatar : state.localPlayer;
    if (item.itemType === "outfit") return (av.outfitStyle || "tee") === item.value;
    if (item.itemType === "accessory") return (av.accessory || "none") === item.value;
    if (item.itemType === "trail") return (av.trail || "none") === item.value;
    return false;
  }

  function renderShopContent() {
    if (dom.shopBankVal) dom.shopBankVal.textContent = String(state.companyState.companyCoins || 0);
    updateCoinsUI(state.shopState.coins);
    updateCheckinButtonUI();
    if (typeof actions.renderInflationBanner === "function") {
      actions.renderInflationBanner(dom.shopInflationBar);
    }

    dom.tryOnTag.textContent = state.shopPreviewOverride
      ? state.shopPreviewOverride.itemType === "furniture"
        ? `Preview: ${state.shopPreviewOverride.name}`
        : `Try On: ${state.shopPreviewOverride.name}`
      : "Current Look";
    dom.shopTurnBtn.disabled = Boolean(
      state.shopPreviewOverride && state.shopPreviewOverride.itemType === "furniture",
    );
    dom.shopTurnBtn.style.opacity = dom.shopTurnBtn.disabled ? "0.45" : "";

    dom.shopTabs.querySelectorAll(".shop-tab").forEach((b) => {
      b.classList.toggle("active", b.dataset.tab === state.shopActiveTab);
    });

    const allPaid = Array.isArray(state.shopState.items) ? state.shopState.items : [];
    const outfitCnt = allPaid.filter((i) => i.itemType === "outfit").length;
    const accCnt = allPaid.filter((i) => i.itemType === "accessory").length;
    const trailCnt = allPaid.filter((i) => i.itemType === "trail").length;
    const furnCnt = allPaid.filter((i) => i.itemType === "furniture").length;
    dom.tabCountOutfit.textContent = outfitCnt ? `(${outfitCnt})` : "";
    dom.tabCountAccessory.textContent = accCnt ? `(${accCnt})` : "";
    dom.tabCountTrail.textContent = trailCnt ? `(${trailCnt})` : "";
    dom.tabCountFurniture.textContent = furnCnt ? `(${furnCnt})` : "";

    dom.shopFilterPills.querySelectorAll(".shop-filter-pill").forEach((p) => {
      p.classList.toggle("active", p.dataset.filter === state.shopFilter);
    });

    if (state.shopActiveTab === "ledger") {
      dom.shopFilterBar.style.display = "none";
      dom.shopGrid.style.display = "none";
      dom.ledgerList.style.display = "flex";
      dom.ledgerList.innerHTML = "";
      if (!state.shopState.ledger || state.shopState.ledger.length === 0) {
        const empty = document.createElement("div");
        empty.className = "hint-text";
        empty.style.padding = "16px 4px";
        empty.textContent = "No coin transactions recorded yet.";
        dom.ledgerList.appendChild(empty);
        return;
      }
      for (const entry of state.shopState.ledger) {
        const row = document.createElement("div");
        row.className = "ledger-row";
        const sign = entry.delta >= 0 ? "+" : "";
        const cls = entry.delta >= 0 ? "pos" : "neg";
        const when = entry.createdAt ? new Date(entry.createdAt).toLocaleString() : "";
        row.innerHTML =
          `<div>` +
          `<div class="ledger-reason">${escapeHtml(formatLedgerReason(entry.reason, entry.metadata))}</div>` +
          `<div class="ledger-meta">${escapeHtml(when)}</div>` +
          `</div>` +
          `<div>` +
          `<div class="ledger-amt ${cls}">${sign}${entry.delta}</div>` +
          `<div class="ledger-bal">Bal ${entry.balanceAfter}</div>` +
          `</div>`;
        dom.ledgerList.appendChild(row);
      }
      return;
    }

    dom.shopFilterBar.style.display = "flex";
    dom.ledgerList.style.display = "none";
    dom.shopGrid.style.display = "grid";
    dom.shopGrid.innerHTML = "";

    const starters = (STARTER_ITEMS_BY_TAB[state.shopActiveTab] || []).map((st) => ({
      ...st,
      basePrice: 0,
      effectivePrice: 0,
      rarity: "starter",
      owned: true,
      companyOwned: false,
      equipped: isItemCurrentlyEquipped(st),
    }));
    const paid = allPaid
      .filter((it) => it.itemType === state.shopActiveTab)
      .map((it) => ({
        ...it,
        basePrice: Number.isFinite(it.basePrice) ? it.basePrice : it.price,
        effectivePrice: Number.isFinite(it.effectivePrice) ? it.effectivePrice : it.price,
        equipped: isItemCurrentlyEquipped(it),
      }))
      .sort((a, b) => a.effectivePrice - b.effectivePrice || a.name.localeCompare(b.name));

    const bankBalance = (state.companyState && state.companyState.companyCoins) || 0;
    const isUnlim = Boolean(state.unlimitedMode);
    let combined = [...starters, ...paid];
    if (state.shopFilter === "affordable") {
      combined = paid.filter((it) => {
        if (it.itemType === "furniture") {
          return (!it.owned && (isUnlim || it.effectivePrice <= state.shopState.coins)) || (!it.companyOwned && it.effectivePrice <= bankBalance);
        }
        return !it.owned && (isUnlim || it.effectivePrice <= state.shopState.coins);
      });
    } else if (state.shopFilter === "owned") {
      combined = combined.filter((it) => it.owned || it.companyOwned || it.free);
    }

    const q = state.shopSearch.trim().toLowerCase();
    if (q) {
      combined = combined.filter(
        (it) =>
          it.name.toLowerCase().includes(q) ||
          (it.description || "").toLowerCase().includes(q) ||
          (it.rarity || "").toLowerCase().includes(q) ||
          (it.animated && "animated".includes(q)) ||
          (it.companyOwned && "company".includes(q)),
      );
    }

    if (combined.length === 0) {
      const empty = document.createElement("div");
      empty.className = "hint-text";
      empty.style.cssText = "grid-column:1/-1;padding:24px 8px;text-align:center;";
      empty.textContent = q
        ? `No items matching "${state.shopSearch.trim()}".`
        : state.shopFilter === "affordable"
          ? "No unowned items currently within your coin balance in this category."
          : "No items in this view.";
      dom.shopGrid.appendChild(empty);
      return;
    }

    for (const item of combined) {
      const isPreviewing =
        state.shopPreviewOverride &&
        state.shopPreviewOverride.itemType === item.itemType &&
        state.shopPreviewOverride.value === item.value;
      const rarityKey = item.free ? "starter" : item.rarity || "common";
      const isFurniture = item.itemType === "furniture";
      const effPrice = item.effectivePrice ?? item.price;
      const basePrice = item.basePrice ?? item.price;
      const isInflated = !item.free && effPrice > basePrice;

      const card = document.createElement("div");
      card.className =
        "shop-item" +
        (rarityKey === "legendary" ? " rarity-card-legendary" : "") +
        (isPreviewing ? " previewing" : "") +
        (item.equipped ? " equipped-card" : "");

      const priceHtml = item.free
        ? `<span class="shop-item-price free">Free</span>`
        : `<span class="shop-item-price">${COIN_SVG_SM}${isInflated ? `<span class="price-strike">${basePrice}</span>` : ""}${effPrice}</span>`;
      const rarityHtml = `<span class="rarity-pill rarity-${escapeHtml(rarityKey)}">${escapeHtml(formatRarityLabel(item.rarity, item.free))}</span>`;
      const animHtml = item.animated
        ? `<span class="anim-pill"><span class="anim-dot"></span>Animated</span>`
        : "";
      const companyHtml = item.companyOwned ? `<span class="company-pill">Company</span>` : "";

      let actionBtnHtml = "";
      let stackedActions = false;
      if (isFurniture) {
        const unlockedForMe = Boolean(item.owned || item.companyOwned);
        const canAffordPersonal = isUnlim || state.shopState.coins >= effPrice;
        const canAffordOffice = bankBalance >= effPrice;
        if (unlockedForMe && item.companyOwned) {
          actionBtnHtml = `<button class="shop-btn place" data-shop-action="place" type="button">${BUILD_SVG_SM}Place in Build</button>`;
        } else if (unlockedForMe && !item.companyOwned) {
          stackedActions = true;
          actionBtnHtml =
            `<button class="shop-btn place" data-shop-action="place" type="button">${BUILD_SVG_SM}Place in Build</button>` +
            `<button class="shop-btn office${canAffordOffice ? "" : " cant-afford"}" data-shop-action="buy_office" type="button">Buy for Office (${effPrice})</button>`;
        } else {
          stackedActions = true;
          actionBtnHtml =
            `<button class="shop-btn buy${canAffordPersonal ? "" : " cant-afford"}" data-shop-action="buy" type="button">${isUnlim ? "Unlock (Admin)" : `Buy (${effPrice})`}</button>` +
            `<button class="shop-btn office${canAffordOffice ? "" : " cant-afford"}" data-shop-action="buy_office" type="button">Buy for Office (${effPrice})</button>`;
        }
      } else if (item.equipped) {
        actionBtnHtml = `<button class="shop-btn equipped" type="button" disabled>${CHECK_SVG_SM}Equipped</button>`;
      } else if (item.owned || item.free) {
        actionBtnHtml = `<button class="shop-btn equip" data-shop-action="equip" type="button">Equip</button>`;
      } else {
        const cantAfford = !isUnlim && state.shopState.coins < effPrice;
        actionBtnHtml = `<button class="shop-btn buy${cantAfford ? " cant-afford" : ""}" data-shop-action="buy" type="button">${isUnlim ? "Unlock (Admin)" : `Buy for ${effPrice}`}</button>`;
      }

      card.innerHTML =
        `<div>` +
        `<div class="shop-item-top">` +
        `<div class="shop-item-name">${escapeHtml(item.name)}</div>` +
        priceHtml +
        `</div>` +
        `<div class="shop-meta-row">${rarityHtml}${animHtml}${companyHtml}</div>` +
        `<div class="shop-item-desc" style="margin-top:6px;">${escapeHtml(item.description || "")}</div>` +
        `</div>` +
        `<div class="shop-item-actions${stackedActions ? " stacked" : ""}">${actionBtnHtml}</div>`;

      card.addEventListener("click", (e) => {
        if (e.target.closest(".shop-btn")) return;
        state.shopPreviewOverride = { itemType: item.itemType, value: item.value, name: item.name };
        renderShopContent();
      });

      card.querySelectorAll(".shop-btn[data-shop-action]").forEach((btn) => {
        btn.addEventListener("click", async (e) => {
          e.stopPropagation();
          const act = btn.dataset.shopAction;
          state.shopPreviewOverride = { itemType: item.itemType, value: item.value, name: item.name };
          if (act === "place") {
            closeShopModal();
            state.buildOpts.furnitureVariant = item.value;
            actions.setBuildMode(true);
            actions.setBuildTool("add_furniture");
            showToast(`Click anywhere on the floor to place ${item.name}.`);
          } else if (act === "equip") {
            await equipShopItem(item);
          } else if (act === "buy_office") {
            await buyCompanyFurnitureItem(item);
          } else if (act === "buy") {
            await buyShopItem(item);
          }
        });
      });

      dom.shopGrid.appendChild(card);
    }
  }

  async function loadShopCatalog() {
    if (!state.sessionToken) return;
    try {
      const res = await fetch("/api/shop/catalog", {
        headers: { Authorization: `Bearer ${state.sessionToken}` },
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = await res.json();
      state.shopState = {
        coins: data.coins,
        checkedInToday: Boolean(data.checkedInToday),
        dailyReward: data.dailyReward || 145,
        items: Array.isArray(data.items) ? data.items : [],
        ledger: Array.isArray(data.ledger) ? data.ledger : [],
      };
      if (state.currentAccount && data.avatar) {
        state.currentAccount.avatar = { ...data.avatar };
        state.currentAccount.coins = data.coins;
      }
      if (typeof data.unlimitedMode === "boolean") {
        updateCoinsUI(data.coins, data.unlimitedMode);
      }
      if (data.economy) applyEconomySnapshot(data.economy);
      applyCompanySnapshot({
        companyCoins: typeof data.companyCoins === "number" ? data.companyCoins : state.companyState.companyCoins,
        terraceUnlocked: typeof data.terraceUnlocked === "boolean" ? data.terraceUnlocked : state.companyState.terraceUnlocked,
        terraceUnlockCost: data.terraceUnlockCost || state.companyState.terraceUnlockCost,
        companyOwnedFurniture: Array.isArray(data.companyOwnedFurniture)
          ? data.companyOwnedFurniture
          : state.companyState.companyOwnedFurniture,
      });
      renderShopContent();
    } catch {
      setShopMessage("Could not load shop catalog.", "err");
    }
  }

  async function openShopModal(initialTab, previewItem) {
    if (!state.sessionToken || !state.currentAccount) {
      showToast("Log in first to open the Pixel Shop.");
      return;
    }
    dom.planePicker.classList.remove("open");
    if (typeof actions.closeMobileMenu === "function") actions.closeMobileMenu();
    if (typeof actions.closeAdminPinPopover === "function") actions.closeAdminPinPopover();
    if (typeof actions.setChatOpen === "function") actions.setChatOpen(false);
    if (typeof actions.closeSocialPopovers === "function") actions.closeSocialPopovers();
    if (typeof actions.closeBankModal === "function") actions.closeBankModal();
    actions.setBuildMode(false);
    dom.studioBackdrop.classList.add("hidden");
    setShopMessage("", "");
    if (typeof initialTab === "string" && initialTab) {
      state.shopActiveTab = initialTab;
    }
    state.shopPreviewOverride = previewItem && typeof previewItem === "object" ? previewItem : null;
    state.shopSearch = "";
    dom.shopSearchInput.value = "";
    dom.shopBackdrop.classList.add("open");
    renderShopContent();
    await loadShopCatalog();
  }

  function closeShopModal() {
    dom.shopBackdrop.classList.remove("open");
    state.shopPreviewOverride = null;
  }

  async function buyShopItem(item) {
    if (state.shopBusy || !state.sessionToken) return;
    state.shopBusy = true;
    setShopMessage("", "");
    try {
      const res = await fetch("/api/shop/buy", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${state.sessionToken}`,
        },
        body: JSON.stringify({ itemId: item.id }),
      });
      const data = await res.json();
      if (!res.ok) {
        setShopMessage(data.error || "Could not complete purchase.", "err");
        return;
      }
      if (state.currentAccount) {
        state.currentAccount.coins = data.coins;
        if (Array.isArray(data.inventory)) state.currentAccount.inventory = data.inventory;
      }
      if (data.economy) applyEconomySnapshot(data.economy);
      updateCoinsUI(data.coins, typeof data.unlimitedMode === "boolean" ? data.unlimitedMode : undefined);
      const costLabel = data.unlimitedMode ? "Admin Free" : `${data.pricePaid} coins`;
      setShopMessage(
        item.itemType === "furniture"
          ? `Unlocked ${item.name} (${costLabel}). Click Place in Build to arrange it in the office.`
          : `Unlocked ${item.name} (${costLabel}). Click Equip to wear it now.`,
        "ok",
      );
      await loadShopCatalog();
    } catch {
      setShopMessage("Network error while purchasing item.", "err");
    } finally {
      state.shopBusy = false;
    }
  }

  async function buyCompanyFurnitureItem(item) {
    if (state.shopBusy || !state.sessionToken) return;
    state.shopBusy = true;
    setShopMessage("", "");
    try {
      const res = await fetch("/api/company/buy-furniture", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${state.sessionToken}`,
        },
        body: JSON.stringify({ itemId: item.id }),
      });
      const data = await res.json();
      if (!res.ok) {
        setShopMessage(data.error || "Could not unlock company furniture.", "err");
        return;
      }
      if (data.company) applyCompanySnapshot(data.company);
      if (data.economy) applyEconomySnapshot(data.economy);
      setShopMessage(
        `Unlocked ${item.name} for the whole office (${data.pricePaid} company coins). Anyone can now place it in Build Mode!`,
        "ok",
      );
      await loadShopCatalog();
    } catch {
      setShopMessage("Network error unlocking office furniture.", "err");
    } finally {
      state.shopBusy = false;
    }
  }

  async function equipShopItem(item) {
    if (state.shopBusy || !state.sessionToken) return;
    state.shopBusy = true;
    setShopMessage("", "");
    try {
      const res = await fetch("/api/shop/equip", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${state.sessionToken}`,
        },
        body: JSON.stringify({ itemType: item.itemType, value: item.value }),
      });
      const data = await res.json();
      if (!res.ok) {
        setShopMessage(data.error || "Could not equip item.", "err");
        return;
      }
      if (data.avatar) {
        if (state.currentAccount) state.currentAccount.avatar = { ...data.avatar };
        state.avatarDraft = { ...data.avatar };
        Object.assign(state.localPlayer, data.avatar);
      }
      if (Array.isArray(data.inventory) && state.currentAccount) {
        state.currentAccount.inventory = data.inventory;
      }
      state.shopPreviewOverride = null;
      setShopMessage(`Equipped ${item.name}.`, "ok");
      renderShopContent();
    } catch {
      setShopMessage("Network error while equipping item.", "err");
    } finally {
      state.shopBusy = false;
    }
  }

  dom.checkinBtn.addEventListener("click", async () => {
    if (state.shopBusy || !state.sessionToken || state.shopState.checkedInToday) return;
    state.shopBusy = true;
    setShopMessage("", "");
    try {
      const res = await fetch("/api/coins/checkin", {
        method: "POST",
        headers: { Authorization: `Bearer ${state.sessionToken}` },
      });
      const data = await res.json();
      if (!res.ok) {
        setShopMessage(data.error || "Check-in failed.", "err");
        return;
      }
      state.shopState.checkedInToday = true;
      state.shopState.coins = data.coins;
      if (state.currentAccount) state.currentAccount.coins = data.coins;
      updateCoinsUI(data.coins);
      if (data.claimed) {
        setShopMessage(`Daily check-in claimed: +${data.reward} coins added to your balance.`, "ok");
        showToast(`+${data.reward} coins from Daily Check-In`);
      } else {
        setShopMessage("Already checked in today.", "ok");
      }
      await loadShopCatalog();
    } catch {
      setShopMessage("Network error during daily check-in.", "err");
    } finally {
      state.shopBusy = false;
    }
  });

  dom.shopBtn.addEventListener("click", () => openShopModal());
  dom.coinsPill.addEventListener("click", () => openShopModal());
  dom.editOpenShopBtn.addEventListener("click", () => openShopModal());
  dom.shopCloseBtn.addEventListener("click", closeShopModal);
  dom.shopBackdrop.addEventListener("click", (e) => {
    if (e.target === dom.shopBackdrop) closeShopModal();
  });
  dom.shopTurnBtn.addEventListener("click", () => {
    state.shopPreviewDirIdx = (state.shopPreviewDirIdx + 1) % PREVIEW_DIRS.length;
  });
  dom.shopResetPreviewBtn.addEventListener("click", () => {
    state.shopPreviewOverride = null;
    renderShopContent();
  });
  dom.shopTabs.addEventListener("click", (e) => {
    const btn = e.target.closest(".shop-tab");
    if (!btn) return;
    state.shopActiveTab = btn.dataset.tab;
    setShopMessage("", "");
    renderShopContent();
  });
  dom.shopFilterPills.addEventListener("click", (e) => {
    const pill = e.target.closest(".shop-filter-pill");
    if (!pill) return;
    state.shopFilter = pill.dataset.filter;
    renderShopContent();
  });
  dom.shopSearchInput.addEventListener("input", () => {
    state.shopSearch = dom.shopSearchInput.value;
    renderShopContent();
  });

  Object.assign(actions, {
    openShopModal,
    closeShopModal,
    loadShopCatalog,
    getShopPreviewAvatar,
  });
}
