import { escapeHtml, hasSqliteHeader } from "../shared/utils.js";

export function initTvAdmin({ officeTitleText }) {
  const adminBtn = document.getElementById("adminBtn");
  const adminBackdrop = document.getElementById("adminBackdrop");
  const adminCloseBtn = document.getElementById("adminCloseBtn");
  const adminMsg = document.getElementById("adminMsg");
  const adminUninitPane = document.getElementById("adminUninitPane");
  const adminLockForm = document.getElementById("adminLockForm");
  const adminPinInput = document.getElementById("adminPinInput");
  const adminUnlockBtn = document.getElementById("adminUnlockBtn");
  const adminUnlockedPane = document.getElementById("adminUnlockedPane");
  const sumOfficeName = document.getElementById("sumOfficeName");
  const sumUserCount = document.getElementById("sumUserCount");
  const sumUpdatedAt = document.getElementById("sumUpdatedAt");
  const exportSqliteBtn = document.getElementById("exportSqliteBtn");
  const exportJsonBtn = document.getElementById("exportJsonBtn");
  const importDbInput = document.getElementById("importDbInput");
  const importDropzone = document.getElementById("importDropzone");
  const importPreviewBox = document.getElementById("importPreviewBox");
  const confirmImportBtn = document.getElementById("confirmImportBtn");
  const adminUsersList = document.getElementById("adminUsersList");
  const adminRefreshUsersBtn = document.getElementById("adminRefreshUsersBtn");
  const adminLockBtn = document.getElementById("adminLockBtn");

  let unlockedAdminPin = "";
  let pendingImportData = null;
  let pendingDeleteUsername = null;
  let pendingDeleteTimer = null;

  function showAdminMsg(text, kind) {
    adminMsg.className = "admin-msg" + (kind ? ` ${kind}` : "");
    adminMsg.textContent = text || "";
  }

  function closeAdminModal() {
    adminBackdrop.classList.remove("open");
    unlockedAdminPin = "";
    pendingImportData = null;
    pendingDeleteUsername = null;
    if (pendingDeleteTimer) {
      clearTimeout(pendingDeleteTimer);
      pendingDeleteTimer = null;
    }
    if (adminUsersList) adminUsersList.innerHTML = "";
    adminPinInput.value = "";
    importPreviewBox.style.display = "none";
    confirmImportBtn.style.display = "none";
    showAdminMsg("", "");
  }

  async function deleteUserAccount(username, displayName, btnEl) {
    if (!unlockedAdminPin || !username) return;
    btnEl.disabled = true;
    showAdminMsg("", "");
    try {
      const res = await fetch(`/api/admin/users/${encodeURIComponent(username)}`, {
        method: "DELETE",
        headers: { "X-Admin-Pin": unlockedAdminPin },
      });
      const data = await res.json();
      if (!res.ok) {
        showAdminMsg(data.error || "Could not delete account.", "error");
        btnEl.disabled = false;
        return;
      }
      pendingDeleteUsername = null;
      showAdminMsg(`Deleted account ${displayName} (@${username}).`, "ok");
      await refreshAdminSummary();
      await loadAdminUsers();
    } catch {
      showAdminMsg("Network error deleting account.", "error");
      btnEl.disabled = false;
    }
  }

  async function loadAdminUsers() {
    if (!unlockedAdminPin || !adminUsersList) return;
    try {
      const res = await fetch("/api/admin/users", {
        headers: { "X-Admin-Pin": unlockedAdminPin },
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = await res.json();
      const users = Array.isArray(data.users) ? data.users : [];
      adminUsersList.innerHTML = "";
      if (users.length === 0) {
        const empty = document.createElement("div");
        empty.style.cssText = "font-size:11px;color:#94a3b8;padding:4px 2px;";
        empty.textContent = "No registered accounts yet.";
        adminUsersList.appendChild(empty);
        return;
      }
      for (const u of users) {
        const row = document.createElement("div");
        row.className = "admin-user-row";
        const isConfirming = pendingDeleteUsername === u.username;
        row.innerHTML =
          `<div class="admin-user-meta">` +
          `<div class="admin-user-name">` +
          `<span>${escapeHtml(u.name || u.username)}</span>` +
          (u.online ? `<span class="admin-online-tag">Online</span>` : "") +
          `</div>` +
          `<div class="admin-user-sub">@${escapeHtml(u.username)} · ${Number(u.coins || 0).toLocaleString()} coins</div>` +
          `</div>` +
          `<button class="admin-del-btn${isConfirming ? " confirming" : ""}" type="button">${isConfirming ? "Confirm" : "Delete"}</button>`;
        const delBtn = row.querySelector(".admin-del-btn");
        delBtn.addEventListener("click", () => {
          if (pendingDeleteUsername === u.username) {
            if (pendingDeleteTimer) {
              clearTimeout(pendingDeleteTimer);
              pendingDeleteTimer = null;
            }
            deleteUserAccount(u.username, u.name || u.username, delBtn);
          } else {
            pendingDeleteUsername = u.username;
            if (pendingDeleteTimer) clearTimeout(pendingDeleteTimer);
            pendingDeleteTimer = setTimeout(() => {
              pendingDeleteUsername = null;
              loadAdminUsers();
            }, 5000);
            loadAdminUsers();
          }
        });
        adminUsersList.appendChild(row);
      }
    } catch {}
  }

  if (adminRefreshUsersBtn) {
    adminRefreshUsersBtn.addEventListener("click", () => {
      pendingDeleteUsername = null;
      loadAdminUsers();
    });
  }

  async function refreshAdminSummary() {
    try {
      const res = await fetch("/api/db/status", { cache: "no-store" });
      const st = await res.json();
      if (!st.initialized) {
        adminUninitPane.style.display = "flex";
        adminLockForm.style.display = "none";
        adminUnlockedPane.style.display = "none";
        return st;
      }
      adminUninitPane.style.display = "none";
      sumOfficeName.textContent = st.officeName || "Office Pixel World";
      sumUserCount.textContent = String(st.userCount || 0);
      sumUpdatedAt.textContent = st.updatedAt ? new Date(st.updatedAt).toLocaleString() : "—";
      if (st.officeName) officeTitleText.textContent = st.officeName;
      return st;
    } catch {
      return null;
    }
  }

  adminBtn.addEventListener("click", async () => {
    showAdminMsg("", "");
    pendingImportData = null;
    importPreviewBox.style.display = "none";
    confirmImportBtn.style.display = "none";
    adminBackdrop.classList.add("open");
    const st = await refreshAdminSummary();
    if (st && st.initialized) {
      if (unlockedAdminPin) {
        adminLockForm.style.display = "none";
        adminUnlockedPane.style.display = "flex";
        await loadAdminUsers();
      } else {
        adminLockForm.style.display = "flex";
        adminUnlockedPane.style.display = "none";
        setTimeout(() => adminPinInput.focus(), 50);
      }
    }
  });

  adminCloseBtn.addEventListener("click", closeAdminModal);
  adminLockBtn.addEventListener("click", closeAdminModal);
  adminBackdrop.addEventListener("click", (e) => {
    if (e.target === adminBackdrop) closeAdminModal();
  });

  adminLockForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    showAdminMsg("", "");
    const pin = adminPinInput.value.trim();
    if (!pin) return;
    adminUnlockBtn.disabled = true;
    try {
      const res = await fetch("/api/db/verify-pin", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Admin-Pin": pin },
        body: JSON.stringify({ adminPin: pin }),
      });
      const data = await res.json();
      if (!res.ok) {
        showAdminMsg(data.error || "Incorrect Admin PIN.", "error");
        adminUnlockBtn.disabled = false;
        return;
      }
      unlockedAdminPin = pin;
      adminLockForm.style.display = "none";
      adminUnlockedPane.style.display = "flex";
      await refreshAdminSummary();
      await loadAdminUsers();
    } catch {
      showAdminMsg("Network error verifying Admin PIN.", "error");
    } finally {
      adminUnlockBtn.disabled = false;
    }
  });

  async function triggerBackupDownload(format, btnEl) {
    if (!unlockedAdminPin) return;
    showAdminMsg("", "");
    btnEl.disabled = true;
    try {
      const res = await fetch(`/api/db/export?format=${encodeURIComponent(format)}`, {
        headers: { "X-Admin-Pin": unlockedAdminPin },
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        showAdminMsg(err.error || "Failed to export backup.", "error");
        return;
      }
      const blob = await res.blob();
      const cd = res.headers.get("Content-Disposition") || "";
      const match = cd.match(/filename="([^"]+)"/);
      const ext = format === "json" ? "json" : "db";
      const filename = match ? match[1] : `office-pixel-world-backup-${new Date().toISOString().slice(0, 10)}.${ext}`;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showAdminMsg(`✓ Downloaded ${filename}`, "ok");
      await refreshAdminSummary();
    } catch {
      showAdminMsg("Network error during backup export.", "error");
    } finally {
      btnEl.disabled = false;
    }
  }

  exportSqliteBtn.addEventListener("click", () => triggerBackupDownload("sqlite", exportSqliteBtn));
  exportJsonBtn.addEventListener("click", () => triggerBackupDownload("json", exportJsonBtn));

  async function parseImportFile(file) {
    showAdminMsg("", "");
    pendingImportData = null;
    importPreviewBox.style.display = "none";
    confirmImportBtn.style.display = "none";
    if (!file) return;

    try {
      const buf = await file.arrayBuffer();
      const bytes = new Uint8Array(buf);

      if (hasSqliteHeader(bytes)) {
        pendingImportData = { kind: "sqlite", buffer: buf, name: file.name };
        const kb = Math.max(1, Math.round(bytes.length / 1024));
        importPreviewBox.textContent = `✓ SQLite backup ready: "${file.name}" (${kb} KB). Click below to restore.`;
        importPreviewBox.style.display = "block";
        confirmImportBtn.style.display = "inline-flex";
        return;
      }

      const text = new TextDecoder().decode(bytes);
      const json = JSON.parse(text);
      if (!json || (json.schemaVersion !== 1 && json.schemaVersion !== 2) || !json.office || !json.users) {
        showAdminMsg("Invalid backup file (expected SQLite .db or Office Pixel World JSON v1/v2).", "error");
        return;
      }
      pendingImportData = { kind: "json", json, name: file.name };
      const cnt = Object.keys(json.users || {}).length;
      importPreviewBox.textContent = `✓ JSON backup ready: "${json.office.name || "Office Pixel World"}" (${cnt} account${cnt === 1 ? "" : "s"}, v${json.schemaVersion}).`;
      importPreviewBox.style.display = "block";
      confirmImportBtn.style.display = "inline-flex";
    } catch {
      showAdminMsg("Unsupported or corrupted backup file. Choose a valid .db or .json export.", "error");
    }
  }

  importDropzone.addEventListener("click", () => importDbInput.click());
  importDbInput.addEventListener("change", (e) => {
    if (e.target.files && e.target.files[0]) parseImportFile(e.target.files[0]);
    importDbInput.value = "";
  });
  importDropzone.addEventListener("dragover", (e) => {
    e.preventDefault();
    importDropzone.classList.add("dragover");
  });
  importDropzone.addEventListener("dragleave", () => importDropzone.classList.remove("dragover"));
  importDropzone.addEventListener("drop", (e) => {
    e.preventDefault();
    importDropzone.classList.remove("dragover");
    if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) {
      parseImportFile(e.dataTransfer.files[0]);
    }
  });

  confirmImportBtn.addEventListener("click", async () => {
    if (!pendingImportData || !unlockedAdminPin) return;
    showAdminMsg("", "");
    confirmImportBtn.disabled = true;
    try {
      const isSqlite = pendingImportData.kind === "sqlite";
      const res = await fetch("/api/db/import", {
        method: "POST",
        headers: {
          "Content-Type": isSqlite ? "application/octet-stream" : "application/json",
          "X-Admin-Pin": unlockedAdminPin,
        },
        body: isSqlite ? pendingImportData.buffer : JSON.stringify(pendingImportData.json),
      });
      const data = await res.json();
      if (!res.ok) {
        showAdminMsg(data.error || "Import failed.", "error");
        return;
      }
      pendingImportData = null;
      importPreviewBox.style.display = "none";
      confirmImportBtn.style.display = "none";
      showAdminMsg(`Restored "${data.officeName}" (${data.userCount} accounts)! Live TV refreshed.`, "ok");
      await refreshAdminSummary();
      await loadAdminUsers();
    } catch {
      showAdminMsg("Network error during backup restore.", "error");
    } finally {
      confirmImportBtn.disabled = false;
    }
  });

  return {
    isOpen: () => adminBackdrop.classList.contains("open"),
    close: closeAdminModal,
  };
}
