// Shared browser utilities used across /play, /tv, and /onboarding.

export function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function hasSqliteHeader(uint8) {
  if (!uint8 || uint8.length < 16) return false;
  const sig = "SQLite format 3\0";
  for (let i = 0; i < 16; i++) {
    if (uint8[i] !== sig.charCodeAt(i)) return false;
  }
  return true;
}
