// The colors of SwapPass's own pages (popup.html, switching.html): as the system, or always light or dark (the popup's
// settings, storage.local "theme"). It runs in the head and puts data-theme="light" or "dark" on the page. The storage
// answers only after the page is drawn, so the last choice is also kept in localStorage: the page never flashes.
(() => {
  const system = matchMedia("(prefers-color-scheme: light)");
  let theme = "system";
  try { theme = localStorage.getItem("theme") || theme; } catch {}
  const apply = () => { document.documentElement.dataset.theme = theme === "system" ? (system.matches ? "light" : "dark") : theme; };
  const use = (value) => {
    theme = ["light", "dark"].includes(value) ? value : "system";
    try { localStorage.setItem("theme", theme); } catch {}
    apply();
  };
  apply();
  system.addEventListener("change", apply);
  chrome.storage.local?.get("theme").then((v) => use(v.theme)).catch(() => {});
  chrome.storage.onChanged.addListener((changes, area) => { if (area === "local" && changes.theme) use(changes.theme.newValue); });
})();
