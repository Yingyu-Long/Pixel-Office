import { OfficeWorld } from "../world/index.js";

export const TOKEN_KEY = "office_pixel_session_token_v1";
export const JOYSTICK_PREF_KEY = "office_pixel_joystick_enabled_v1";
export const PREVIEW_DIRS = ["down", "left", "up", "right"];

export function getStoredJoystickPref() {
  try {
    const val = localStorage.getItem(JOYSTICK_PREF_KEY);
    return val === null ? true : val !== "0";
  } catch {
    return true;
  }
}

export function setStoredJoystickPref(enabled) {
  try {
    localStorage.setItem(JOYSTICK_PREF_KEY, enabled ? "1" : "0");
  } catch {}
}

export function randomItem(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function getZoneName(x, y) {
  if (x >= 1584) return "Rooftop Garden Terrace";
  if (x < 270 && y >= 270 && y <= 575) return "Entrance Elevator";
  if (x >= 1110 && y < 475) return "Breakroom & Coffee Bar";
  if (x >= 1110 && y >= 475) return "Glass Meeting Room";
  if (x < 305 && y >= 575) return "Ping-Pong & Arcade";
  return "Open Workspace";
}

export function computeInflatedPrice(basePrice, multiplier = 1.0) {
  if (!Number.isFinite(basePrice) || basePrice <= 0) return 0;
  if (!Number.isFinite(multiplier) || multiplier <= 1) return Math.round(basePrice);
  return Math.max(Math.round(basePrice), Math.round((basePrice * multiplier) / 5) * 5);
}

export function formatMultiplier(mult) {
  const n = Number.isFinite(mult) ? mult : 1;
  return `${n.toFixed(2).replace(/0$/, "")}x`;
}

export function getStoredToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || "";
  } catch {
    return "";
  }
}

export function setStoredToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {}
}

export function createPlayContext() {
  const opts = OfficeWorld.AVATAR_OPTIONS;

  // Auto-detect touch screens for responsive mobile D-pad & action layout
  const isTouch =
    "ontouchstart" in window ||
    navigator.maxTouchPoints > 0 ||
    (window.matchMedia && window.matchMedia("(pointer: coarse)").matches);
  if (isTouch) document.body.classList.add("is-touch");

  const canvas = document.getElementById("officeCanvas");
  const previewCanvas = document.getElementById("previewCanvas");
  const welcomePreviewCanvas = document.getElementById("welcomePreviewCanvas");
  const shopPreviewCanvas = document.getElementById("shopPreviewCanvas");

  const dom = {
    canvas,
    previewCanvas,
    previewCtx: previewCanvas.getContext("2d"),
    welcomePreviewCanvas,
    welcomePreviewCtx: welcomePreviewCanvas.getContext("2d"),
    studioBackdrop: document.getElementById("studioBackdrop"),
    modalOfficeTitle: document.getElementById("modalOfficeTitle"),
    modalSubtitle: document.getElementById("modalSubtitle"),
    authError: document.getElementById("authError"),
    uninitView: document.getElementById("uninitView"),
    welcomeBackView: document.getElementById("welcomeBackView"),
    authView: document.getElementById("authView"),
    editOnlyView: document.getElementById("editOnlyView"),
    avatarStudioNode: document.getElementById("avatarStudioNode"),
    registerStudioSlot: document.getElementById("registerStudioSlot"),
    editStudioSlot: document.getElementById("editStudioSlot"),
    tabLoginBtn: document.getElementById("tabLoginBtn"),
    tabRegisterBtn: document.getElementById("tabRegisterBtn"),
    loginForm: document.getElementById("loginForm"),
    loginUsername: document.getElementById("loginUsername"),
    loginPassword: document.getElementById("loginPassword"),
    loginSubmitBtn: document.getElementById("loginSubmitBtn"),
    registerForm: document.getElementById("registerForm"),
    regUsername: document.getElementById("regUsername"),
    regPassword: document.getElementById("regPassword"),
    regSubmitBtn: document.getElementById("regSubmitBtn"),
    wbDisplayName: document.getElementById("wbDisplayName"),
    wbUsername: document.getElementById("wbUsername"),
    wbCoins: document.getElementById("wbCoins"),
    wbResumeHint: document.getElementById("wbResumeHint"),
    wbEnterBtn: document.getElementById("wbEnterBtn"),
    wbEditAvatarBtn: document.getElementById("wbEditAvatarBtn"),
    wbSwitchBtn: document.getElementById("wbSwitchBtn"),
    cancelEditBtn: document.getElementById("cancelEditBtn"),
    saveAvatarBtn: document.getElementById("saveAvatarBtn"),
    nameInput: document.getElementById("nameInput"),
    hairStyleRow: document.getElementById("hairStyleRow"),
    hairColorRow: document.getElementById("hairColorRow"),
    outfitStyleRow: document.getElementById("outfitStyleRow"),
    shirtColorRow: document.getElementById("shirtColorRow"),
    skinColorRow: document.getElementById("skinColorRow"),
    accessoryRow: document.getElementById("accessoryRow"),
    trailRow: document.getElementById("trailRow"),
    turnLeftBtn: document.getElementById("turnLeftBtn"),
    randomBtn: document.getElementById("randomBtn"),
    editOpenShopBtn: document.getElementById("editOpenShopBtn"),
    hudLeftGroup: document.getElementById("hudLeftGroup"),
    hudRightGroup: document.getElementById("hudRightGroup"),
    zonePill: document.getElementById("zonePill"),
    connDot: document.getElementById("connDot"),
    onlineBadge: document.getElementById("onlineBadge"),
    coinsPill: document.getElementById("coinsPill"),
    coinsBadge: document.getElementById("coinsBadge"),
    coinsAdminTag: document.getElementById("coinsAdminTag"),
    bankPill: document.getElementById("bankPill"),
    bankBadge: document.getElementById("bankBadge"),
    hudCpiPill: document.getElementById("hudCpiPill"),
    hudCpiText: document.getElementById("hudCpiText"),
    zoneBadge: document.getElementById("zoneBadge"),
    adminModeBtn: document.getElementById("adminModeBtn"),
    adminPinPopover: document.getElementById("adminPinPopover"),
    adminPinCloseBtn: document.getElementById("adminPinCloseBtn"),
    adminPinForm: document.getElementById("adminPinForm"),
    adminModePinInput: document.getElementById("adminModePinInput"),
    adminPinErr: document.getElementById("adminPinErr"),
    adminPinSubmitBtn: document.getElementById("adminPinSubmitBtn"),
    mobileMenuBtn: document.getElementById("mobileMenuBtn"),
    mobileHudMenu: document.getElementById("mobileHudMenu"),
    mobileMenuStatusSlot: document.getElementById("mobileMenuStatusSlot"),
    mobileMenuActionsSlot: document.getElementById("mobileMenuActionsSlot"),
    toggleJoystickBtn: document.getElementById("toggleJoystickBtn"),
    toggleJoystickLabel: document.getElementById("toggleJoystickLabel"),
    treatCostBadge: document.getElementById("treatCostBadge"),
    mealCostBadge: document.getElementById("mealCostBadge"),
    // Meal Rally Banner & Social Popovers
    mealRallyBanner: document.getElementById("mealRallyBanner"),
    rallyBannerOrg: document.getElementById("rallyBannerOrg"),
    rallyBannerTimer: document.getElementById("rallyBannerTimer"),
    rallyBannerMsg: document.getElementById("rallyBannerMsg"),
    rallyBannerCrew: document.getElementById("rallyBannerCrew"),
    rallyJoinBtn: document.getElementById("rallyJoinBtn"),
    coffeeTreatPicker: document.getElementById("coffeeTreatPicker"),
    treatCloseBtn: document.getElementById("treatCloseBtn"),
    treatInflationMeta: document.getElementById("treatInflationMeta"),
    treatTargetList: document.getElementById("treatTargetList"),
    mealBellPopover: document.getElementById("mealBellPopover"),
    mealCloseBtn: document.getElementById("mealCloseBtn"),
    mealInflationMeta: document.getElementById("mealInflationMeta"),
    mealBellForm: document.getElementById("mealBellForm"),
    mealBellInput: document.getElementById("mealBellInput"),
    mealBellSubmitBtn: document.getElementById("mealBellSubmitBtn"),
    // Company Piggy Bank Modal
    bankBackdrop: document.getElementById("bankBackdrop"),
    bankCloseBtn: document.getElementById("bankCloseBtn"),
    bankPersonalCoins: document.getElementById("bankPersonalCoins"),
    bankAdminTag: document.getElementById("bankAdminTag"),
    bankStatusMsg: document.getElementById("bankStatusMsg"),
    bankInflationBar: document.getElementById("bankInflationBar"),
    bankTreasuryVal: document.getElementById("bankTreasuryVal"),
    bankDepositForm: document.getElementById("bankDepositForm"),
    bankDepositInput: document.getElementById("bankDepositInput"),
    bankDepositBtn: document.getElementById("bankDepositBtn"),
    bankOpenShopBtn: document.getElementById("bankOpenShopBtn"),
    terraceProgLabel: document.getElementById("terraceProgLabel"),
    terraceGoalTag: document.getElementById("terraceGoalTag"),
    terraceProgFill: document.getElementById("terraceProgFill"),
    unlockTerraceBtn: document.getElementById("unlockTerraceBtn"),
    bankContributorsList: document.getElementById("bankContributorsList"),
    bankLedgerList: document.getElementById("bankLedgerList"),
    shopBtn: document.getElementById("shopBtn"),
    buildToggleBtn: document.getElementById("buildToggleBtn"),
    cameraToggleBtn: document.getElementById("cameraToggleBtn"),
    editAvatarBtn: document.getElementById("editAvatarBtn"),
    leaveOfficeBtn: document.getElementById("leaveOfficeBtn"),
    logoutBtn: document.getElementById("logoutBtn"),
    chatBar: document.getElementById("chatBar"),
    chatInput: document.getElementById("chatInput"),
    chatToggleBtn: document.getElementById("chatToggleBtn"),
    chatCloseBtn: document.getElementById("chatCloseBtn"),
    planePicker: document.getElementById("planePicker"),
    pickerCloseBtn: document.getElementById("pickerCloseBtn"),
    targetList: document.getElementById("targetList"),
    toastEl: document.getElementById("toast"),
    joystickBase: document.getElementById("joystickBase"),
    joystickKnob: document.getElementById("joystickKnob"),
    actionBar: document.getElementById("actionBar"),
    // Pixel Shop DOM
    shopBackdrop: document.getElementById("shopBackdrop"),
    shopCloseBtn: document.getElementById("shopCloseBtn"),
    shopCoinsVal: document.getElementById("shopCoinsVal"),
    shopAdminTag: document.getElementById("shopAdminTag"),
    shopBankBadge: document.getElementById("shopBankBadge"),
    shopBankVal: document.getElementById("shopBankVal"),
    shopInflationBar: document.getElementById("shopInflationBar"),
    checkinBtn: document.getElementById("checkinBtn"),
    checkinLabel: document.getElementById("checkinLabel"),
    shopPreviewCanvas,
    shopPreviewCtx: shopPreviewCanvas.getContext("2d"),
    tryOnTag: document.getElementById("tryOnTag"),
    shopTurnBtn: document.getElementById("shopTurnBtn"),
    shopResetPreviewBtn: document.getElementById("shopResetPreviewBtn"),
    shopTabs: document.getElementById("shopTabs"),
    tabCountOutfit: document.getElementById("tabCountOutfit"),
    tabCountAccessory: document.getElementById("tabCountAccessory"),
    tabCountTrail: document.getElementById("tabCountTrail"),
    tabCountFurniture: document.getElementById("tabCountFurniture"),
    shopFilterBar: document.getElementById("shopFilterBar"),
    shopFilterPills: document.getElementById("shopFilterPills"),
    shopSearchInput: document.getElementById("shopSearchInput"),
    shopStatusMsg: document.getElementById("shopStatusMsg"),
    shopGrid: document.getElementById("shopGrid"),
    ledgerList: document.getElementById("ledgerList"),
    // Build Mode DOM
    buildInspector: document.getElementById("buildInspector"),
    buildSubOptions: document.getElementById("buildSubOptions"),
    buildZoomBar: document.getElementById("buildZoomBar"),
    buildZoomOutBtn: document.getElementById("buildZoomOutBtn"),
    buildZoomResetBtn: document.getElementById("buildZoomResetBtn"),
    buildZoomInBtn: document.getElementById("buildZoomInBtn"),
    buildPalette: document.getElementById("buildPalette"),
    buildDoneBtn: document.getElementById("buildDoneBtn"),
  };

  const renderer = new OfficeWorld.OfficeRenderer(canvas);

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect ? canvas.getBoundingClientRect() : null;
    const cssW = rect && rect.width > 0 ? rect.width : window.innerWidth;
    const cssH = rect && rect.height > 0 ? rect.height : window.innerHeight;
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
  }
  window.addEventListener("resize", resizeCanvas);
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", resizeCanvas);
  }
  resizeCanvas();

  let toastTimer = null;
  function showToast(text) {
    if (!text) return;
    dom.toastEl.textContent = text;
    dom.toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => dom.toastEl.classList.remove("show"), 2800);
  }

  function showAuthError(msg) {
    if (!msg) {
      dom.authError.classList.remove("show");
      dom.authError.textContent = "";
      return;
    }
    dom.authError.textContent = msg;
    dom.authError.classList.add("show");
  }

  function defaultAvatar() {
    const freeOutfits = opts.outfitStyles.filter((o) => o.free);
    const freeAccs = opts.accessories.filter((a) => a.free);
    return {
      name: "",
      hairStyle: randomItem(opts.hairStyles).id,
      hairColor: randomItem(opts.hairColors).hex,
      shirtColor: randomItem(opts.shirtColors).hex,
      skinColor: opts.skinColors[1].hex,
      outfitStyle: randomItem(freeOutfits).id,
      accessory: randomItem(freeAccs).id,
      trail: "none",
    };
  }

  const state = {
    sessionToken: getStoredToken(),
    currentAccount: null,
    avatarDraft: defaultAvatar(),
    editingBeforeEnter: false,
    currentModalMode: "auth",
    previewDirIdx: 0,
    ws: null,
    worldState: null,
    wantsJoin: false,
    hasJoined: false,
    isSynced: false,
    reconnectDelay: 1000,
    reconnectTimer: null,
    localPlayer: {
      id: null,
      username: null,
      name: "Coworker",
      hairStyle: "short",
      hairColor: "#2b1d14",
      shirtColor: "#3b7dd8",
      skinColor: "#f4c7a1",
      outfitStyle: "tee",
      accessory: "none",
      trail: "none",
      x: 168,
      y: 440,
      dir: "right",
      state: "idle",
      deskId: -1,
      chat: null,
      emote: null,
    },
    cameraMode: "follow",
    camX: 168,
    camY: 440,
    keys: { up: false, down: false, left: false, right: false },
    joystickVec: { x: 0, y: 0 },
    joystickEnabled: getStoredJoystickPref(),
    mobileMenuOpen: false,
    chatOpen: false,
    walkPath: [],
    ignoreDeskId: -1,
    ignoreDeskUntil: 0,
    // Shop state
    shopState: {
      coins: 200,
      checkedInToday: false,
      dailyReward: 145,
      items: [],
      ledger: [],
    },
    shopActiveTab: "outfit",
    shopFilter: "all",
    shopSearch: "",
    shopPreviewDirIdx: 0,
    shopPreviewOverride: null,
    shopBusy: false,
    // Build Mode state
    buildMode: false,
    prevCameraModeBeforeBuild: "follow",
    buildCamera: { x: 800, y: 450, zoom: 1.0 },
    buildTool: "select",
    buildOpts: {
      deskDir: "down",
      plantVariant: "tall",
      rugVariant: "sage",
      rugWide: false,
      noteText: "TEAM POD",
      noteStyle: "dark",
      furnitureVariant: null,
    },
    selectedItem: null,
    buildHoverGhost: null,
    dragState: null,
    // Dynamic Economy, Company Piggy Bank & Social Rally state
    economy: {
      totalCoins: 0,
      userCoins: 0,
      companyCoins: 0,
      multiplier: 1.0,
      inflationPct: 0,
      tierName: "Stable",
      nextThreshold: 2000,
    },
    companyState: {
      companyCoins: 0,
      terraceUnlocked: false,
      terraceUnlockCost: 2500,
      companyOwnedFurniture: [],
      ledger: [],
      topContributors: [],
    },
    activeMealRally: null,
    unlimitedMode: false,
    bankBusy: false,
    socialBusy: false,
  };

  function getOwnedShopIds() {
    const set = new Set();
    if (state.currentAccount && Array.isArray(state.currentAccount.inventory)) {
      for (const item of state.currentAccount.inventory) {
        if (item && item.itemId) set.add(item.itemId);
      }
    }
    return set;
  }

  function getCompanyOwnedShopIds() {
    const set = new Set();
    if (state.companyState && Array.isArray(state.companyState.companyOwnedFurniture)) {
      for (const itemId of state.companyState.companyOwnedFurniture) {
        if (itemId) set.add(itemId);
      }
    }
    return set;
  }

  function updateCoinsUI(coins, unlimitedOverride) {
    if (typeof unlimitedOverride === "boolean") {
      state.unlimitedMode = unlimitedOverride;
      if (state.currentAccount) state.currentAccount.unlimitedMode = unlimitedOverride;
    }
    const isUnlim = Boolean(state.unlimitedMode);
    if (typeof coins === "number") {
      dom.wbCoins.textContent = String(coins);
    }
    const displayCoins = isUnlim
      ? "∞"
      : typeof coins === "number"
        ? String(coins)
        : dom.coinsBadge.textContent;
    if (typeof coins === "number" || typeof unlimitedOverride === "boolean") {
      dom.coinsBadge.textContent = displayCoins;
      if (state.currentAccount || state.hasJoined) dom.coinsPill.classList.add("show");
      dom.shopCoinsVal.textContent = displayCoins;
      if (dom.bankPersonalCoins) dom.bankPersonalCoins.textContent = displayCoins;
    }
    dom.coinsPill.classList.toggle("unlimited-on", isUnlim);
    const savedBal =
      typeof coins === "number"
        ? coins
        : state.currentAccount && typeof state.currentAccount.coins === "number"
          ? state.currentAccount.coins
          : state.shopState.coins;
    dom.coinsPill.title = isUnlim
      ? `Admin Unlimited Mode active (saved balance: ${savedBal})`
      : "Open Pixel Shop & Daily Check-In";
    if (dom.coinsAdminTag) dom.coinsAdminTag.classList.toggle("show", isUnlim);
    if (dom.shopAdminTag) dom.shopAdminTag.classList.toggle("show", isUnlim);
    if (dom.bankAdminTag) dom.bankAdminTag.classList.toggle("show", isUnlim);
    if (dom.adminModeBtn) {
      dom.adminModeBtn.classList.toggle("admin-on", isUnlim);
      dom.adminModeBtn.title = isUnlim
        ? "Admin Unlimited Mode ON — click to exit"
        : "Toggle PIN-protected Admin Unlimited Mode";
    }
  }

  function updateEconomyAndCompanyUI() {
    const econ = state.economy || { multiplier: 1, inflationPct: 0, tierName: "Stable", totalCoins: 0 };
    const comp = state.companyState || { companyCoins: 0, terraceUnlocked: false };
    const mult = Number.isFinite(econ.multiplier) ? econ.multiplier : 1.0;

    if (dom.bankBadge) dom.bankBadge.textContent = String(comp.companyCoins || 0);
    if (dom.bankPill) dom.bankPill.classList.toggle("show", Boolean(state.currentAccount || state.hasJoined));
    if (dom.shopBankVal) dom.shopBankVal.textContent = String(comp.companyCoins || 0);

    if (dom.hudCpiPill && dom.hudCpiText) {
      dom.hudCpiPill.classList.toggle("show", mult > 1.001);
      dom.hudCpiText.textContent = `CPI ${formatMultiplier(mult)}`;
      dom.hudCpiPill.title = `${econ.tierName || "Stable"} (+${econ.inflationPct || 0}%) · ${(econ.totalCoins || 0).toLocaleString()} coins in circulation`;
    }

    if (dom.treatCostBadge) {
      dom.treatCostBadge.textContent = String(computeInflatedPrice(50, mult));
    }
    if (dom.mealCostBadge) {
      dom.mealCostBadge.textContent = String(computeInflatedPrice(20, mult));
    }

    if (typeof OfficeWorld.setTerraceUnlocked === "function") {
      OfficeWorld.setTerraceUnlocked(Boolean(comp.terraceUnlocked));
    }
  }

  function applyEconomySnapshot(econ) {
    if (!econ || typeof econ !== "object") return;
    state.economy = {
      ...state.economy,
      ...econ,
    };
    if (typeof econ.companyCoins === "number") {
      state.companyState.companyCoins = econ.companyCoins;
    }
    updateEconomyAndCompanyUI();
  }

  function applyCompanySnapshot(comp) {
    if (!comp || typeof comp !== "object") return;
    state.companyState = {
      ...state.companyState,
      ...comp,
      companyOwnedFurniture: Array.isArray(comp.companyOwnedFurniture)
        ? comp.companyOwnedFurniture
        : state.companyState.companyOwnedFurniture,
      ledger: Array.isArray(comp.ledger) ? comp.ledger : state.companyState.ledger,
      topContributors: Array.isArray(comp.topContributors)
        ? comp.topContributors
        : state.companyState.topContributors,
    };
    if (comp.economy) {
      state.economy = { ...state.economy, ...comp.economy };
    }
    updateEconomyAndCompanyUI();
  }

  return {
    OfficeWorld,
    opts,
    dom,
    renderer,
    state,
    actions: {},
    showToast,
    showAuthError,
    defaultAvatar,
    getOwnedShopIds,
    getCompanyOwnedShopIds,
    updateCoinsUI,
    updateEconomyAndCompanyUI,
    applyEconomySnapshot,
    applyCompanySnapshot,
    getStoredToken,
    setStoredToken,
    setStoredJoystickPref,
  };
}
