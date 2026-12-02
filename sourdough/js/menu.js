// Loads instantly: no Firebase, no backend call. The backend publishes menu.json (breads, prices, ZIPs,
// open delivery times) whenever any of it changes, and GitHub Pages serves it like any other file.
export const $ = (id) => document.getElementById(id);
export const qs = (name) => new URLSearchParams(location.search).get(name);
export const money = (cents) => "$" + (Number(cents) / 100).toFixed(2);
export function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

export async function loadMenu() {
  try {
    const res = await fetch("menu.json", { cache: "no-cache" }); // quick check that it's the latest copy
    if (res.ok) return await res.json();
  } catch (_) { /* fall through */ }
  // Before the first publish, ask the backend instead (slower).
  const { api } = await import("./app.js?v=2026-12-01");
  const [cat, slots] = await Promise.all([api("getCatalog"), api("getSlots")]);
  return { ...cat, slots };
}
