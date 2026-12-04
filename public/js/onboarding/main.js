import { escapeHtml, hasSqliteHeader } from "../shared/utils.js";

const dbStatusBanner = document.getElementById("dbStatusBanner");
const dbStatusName = document.getElementById("dbStatusName");
const dbStatusMeta = document.getElementById("dbStatusMeta");
const tvReadySection = document.getElementById("tvReadySection");
const tvSetupWizard = document.getElementById("tvSetupWizard");
const coworkerWaitHint = document.getElementById("coworkerWaitHint");

const tabCreateBtn = document.getElementById("tabCreateBtn");
const tabImportBtn = document.getElementById("tabImportBtn");
const createForm = document.getElementById("createForm");
const importPanel = document.getElementById("importPanel");
const officeNameInput = document.getElementById("officeNameInput");
const adminPinInput = document.getElementById("adminPinInput");
const createSubmitBtn = document.getElementById("createSubmitBtn");
const createBtnLabel = createSubmitBtn.querySelector(".btn-label");
const tvError = document.getElementById("tvError");

const dropzone = document.getElementById("dropzone");
const backupFileInput = document.getElementById("backupFileInput");
const backupPreview = document.getElementById("backupPreview");
const importSubmitBtn = document.getElementById("importSubmitBtn");
const importBtnLabel = importSubmitBtn.querySelector(".btn-label");

let parsedBackup = null;

function showError(msg) {
  if (!msg) {
    tvError.classList.remove("show");
    tvError.textContent = "";
    return;
  }
  tvError.textContent = msg;
  tvError.classList.add("show");
}

function switchTab(mode) {
  showError("");
  const isCreate = mode === "create";
  tabCreateBtn.classList.toggle("active", isCreate);
  tabImportBtn.classList.toggle("active", !isCreate);
  createForm.classList.toggle("active", isCreate);
  importPanel.classList.toggle("active", !isCreate);
}

tabCreateBtn.addEventListener("click", () => switchTab("create"));
tabImportBtn.addEventListener("click", () => switchTab("import"));

async function refreshDbStatus() {
  try {
    const res = await fetch("/api/db/status", { cache: "no-store" });
    const data = await res.json();

    if (data.initialized) {
      dbStatusBanner.classList.remove("uninit");
      dbStatusBanner.classList.add("ready");
      dbStatusName.textContent = data.officeName || "Office Pixel World";
      dbStatusMeta.textContent = `${data.userCount} account${data.userCount === 1 ? "" : "s"}`;
      tvReadySection.style.display = "flex";
      tvSetupWizard.style.display = "none";
      coworkerWaitHint.classList.remove("show");
    } else {
      dbStatusBanner.classList.remove("ready");
      dbStatusBanner.classList.add("uninit");
      dbStatusName.textContent = "Setup required";
      dbStatusMeta.textContent = "No database";
      tvReadySection.style.display = "none";
      tvSetupWizard.style.display = "flex";
      coworkerWaitHint.classList.add("show");
    }
  } catch {
    dbStatusName.textContent = "Server unreachable";
    dbStatusMeta.textContent = "Offline";
  }
}

createForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  showError("");
  const officeName = officeNameInput.value.trim() || "Office Pixel World";
  const adminPin = adminPinInput.value.trim();
  if (!/^\d{4,6}$/.test(adminPin)) {
    showError("Admin PIN must be 4–6 digits.");
    return;
  }

  createSubmitBtn.disabled = true;
  createBtnLabel.textContent = "Initializing…";
  try {
    const res = await fetch("/api/db/init", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ officeName, adminPin }),
    });
    const data = await res.json();
    if (!res.ok) {
      showError(data.error || "Failed to initialize office.");
      createSubmitBtn.disabled = false;
      createBtnLabel.textContent = "Create & Launch TV";
      return;
    }
    window.location.href = "/tv";
  } catch {
    showError("Network error while initializing.");
    createSubmitBtn.disabled = false;
    createBtnLabel.textContent = "Create & Launch TV";
  }
});

async function handleBackupFile(file) {
  showError("");
  parsedBackup = null;
  importSubmitBtn.disabled = true;
  backupPreview.classList.remove("show");

  if (!file) return;
  try {
    const buf = await file.arrayBuffer();
    const bytes = new Uint8Array(buf);

    if (hasSqliteHeader(bytes)) {
      parsedBackup = { kind: "sqlite", buffer: buf, name: file.name };
      const kb = Math.max(1, Math.round(bytes.length / 1024));
      backupPreview.innerHTML =
        `<strong>SQLite backup ready</strong><br>` +
        `${escapeHtml(file.name)} (${kb} KB)`;
      backupPreview.classList.add("show");
      importSubmitBtn.disabled = false;
      return;
    }

    const text = new TextDecoder().decode(bytes);
    const json = JSON.parse(text);
    if (
      !json ||
      (json.schemaVersion !== 1 && json.schemaVersion !== 2) ||
      !json.office ||
      !json.users
    ) {
      showError("Invalid backup file (.db or JSON v1/v2 expected).");
      return;
    }
    parsedBackup = { kind: "json", json, name: file.name };
    const userCount = Object.keys(json.users || {}).length;
    backupPreview.innerHTML =
      `<strong>JSON backup ready (v${json.schemaVersion})</strong><br>` +
      `${escapeHtml(json.office.name || "Office Pixel World")} · ${userCount} account${userCount === 1 ? "" : "s"}`;
    backupPreview.classList.add("show");
    importSubmitBtn.disabled = false;
  } catch {
    showError("Could not read backup file.");
  }
}

dropzone.addEventListener("click", () => backupFileInput.click());
backupFileInput.addEventListener("change", (e) => {
  if (e.target.files && e.target.files[0]) handleBackupFile(e.target.files[0]);
});
dropzone.addEventListener("dragover", (e) => {
  e.preventDefault();
  dropzone.classList.add("dragover");
});
dropzone.addEventListener("dragleave", () => dropzone.classList.remove("dragover"));
dropzone.addEventListener("drop", (e) => {
  e.preventDefault();
  dropzone.classList.remove("dragover");
  if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) {
    handleBackupFile(e.dataTransfer.files[0]);
  }
});

importSubmitBtn.addEventListener("click", async () => {
  if (!parsedBackup) return;
  showError("");
  importSubmitBtn.disabled = true;
  importBtnLabel.textContent = "Restoring…";
  try {
    const isSqlite = parsedBackup.kind === "sqlite";
    const res = await fetch("/api/db/import", {
      method: "POST",
      headers: {
        "Content-Type": isSqlite ? "application/octet-stream" : "application/json",
      },
      body: isSqlite ? parsedBackup.buffer : JSON.stringify(parsedBackup.json),
    });
    const data = await res.json();
    if (!res.ok) {
      showError(data.error || "Import failed.");
      importSubmitBtn.disabled = false;
      importBtnLabel.textContent = "Restore & Launch TV";
      return;
    }
    window.location.href = "/tv";
  } catch {
    showError("Network error while importing.");
    importSubmitBtn.disabled = false;
    importBtnLabel.textContent = "Restore & Launch TV";
  }
});

refreshDbStatus();
