// SwapPass notices on the page. Results of what the extension did (account saved, switched, check finished)
// appear as a bubble at the top of the page that is being looked at, instead of inside the popup.
// It runs on Riot pages as a content script, and background.js puts it into the active tab of any other site when
// the popup is used there. This script draws that bubble and nothing else: it does not read the page or change
// the page's own elements.
(() => {
  if (window.__swapPassNotice) return;   // already running in this page
  window.__swapPassNotice = true;

  const t = (key, ...args) => chrome.i18n.getMessage(key, args.map(String)) || key;
  // A message from background.js: [key, ...args], or several of them joined with " · ". { k } is the message for that key.
  function tr(m) {
    if (!m) return "";
    if (typeof m === "string") return m;
    if (Array.isArray(m[0])) return m.map(tr).join(" · ");
    const [key, ...args] = m;
    return t(key, ...args.map((x) => (x && typeof x === "object" ? t(x.k) : x)));
  }

  const FRESH = 12000;   // a notice older than this is not shown (a page opened later should not replay it)
  const STAY = 6000;     // how long the bubble stays
  const POPUP = 400;     // room the open popup takes at the top right of the window
  let host = null, timer = null, shown = null, waiting = null;

  function hide() {
    clearTimeout(timer);
    host?.remove();
    host = null;
  }
  // Fade out first, then remove.
  function leave(bubble) {
    bubble.classList.add("out");
    timer = setTimeout(hide, 260);
  }

  function show(notice) {
    hide();
    shown = notice.n;
    const width = Math.min(420, window.innerWidth - 32);
    // Centered at the top. When the popup is open it covers the top right corner, so stay clear of it if there is room.
    let left = (window.innerWidth - width) / 2;
    const free = window.innerWidth - POPUP;
    if (notice.popup && left + width > free && free >= width + 32) left = (free - width) / 2;
    host = document.createElement("div");
    host.style.cssText = `position:fixed;z-index:2147483647;top:20px;left:${Math.round(left)}px;width:${width}px;pointer-events:none;`;
    const root = host.attachShadow({ mode: "closed" });
    const warn = notice.kind === "warn";
    root.innerHTML = `
      <style>
        /* Dark glass, so the bubble sits on any page without shouting; green only for the check mark and the
           countdown line. It springs in, and the line shows how long it stays (it waits while the pointer is on it). */
        .bubble { pointer-events:auto; position:relative; overflow:hidden; display:flex; align-items:center; gap:14px; padding:14px 10px 14px 16px; border-radius:18px; background:rgba(20,22,26,.84); -webkit-backdrop-filter:blur(18px) saturate(1.5); backdrop-filter:blur(18px) saturate(1.5); color:#f2f3f5; box-shadow:0 18px 48px -12px rgba(0,0,0,.55), inset 0 0 0 1px rgba(255,255,255,.09), inset 0 1px 0 rgba(255,255,255,.06);
                  font:600 15px/1.45 "Pretendard Variable", Pretendard, system-ui, -apple-system, "Segoe UI", sans-serif; word-break:keep-all; overflow-wrap:break-word;
                  animation:in .46s cubic-bezier(.22,1.2,.36,1) both; transition:opacity .22s ease, transform .22s ease, filter .22s ease; }
        .bubble.out { opacity:0; transform:translateY(-8px) scale(.98); filter:blur(2px); }
        @keyframes in { from { opacity:0; transform:translateY(-16px) scale(.94); filter:blur(4px); } }
        .timer { position:absolute; left:0; right:0; bottom:0; height:2px; background:linear-gradient(90deg, #22c77a, #6fe2a3); transform-origin:left;
                  animation:timer var(--stay) linear forwards; }
        .warn .timer { background:linear-gradient(90deg, #f0ba59, #ffd88a); }
        .bubble:hover .timer { animation-play-state:paused; }
        @keyframes timer { to { transform:scaleX(0); } }
        .mark { flex:none; width:36px; height:36px; }
        .mark circle { fill:#22c77a; transform-origin:center; animation:pop .36s cubic-bezier(.2,.9,.25,1.4) .08s backwards; }
        .warn .mark circle { fill:#f0ba59; }
        .mark path { fill:none; stroke:#04210f; stroke-width:3.2; stroke-linecap:round; stroke-linejoin:round;
                     stroke-dasharray:30; stroke-dashoffset:30; animation:draw .32s ease-out .3s forwards; }
        .warn .mark path { stroke:#3a2700; }
        @keyframes pop { from { transform:scale(0); } }
        @keyframes draw { to { stroke-dashoffset:0; } }
        .body { flex:1; min-width:0; }
        .name { display:block; font-size:12px; font-weight:700; color:#8fe3b4; letter-spacing:.2px; }
        button { pointer-events:auto; flex:none; align-self:flex-start; width:30px; height:30px; margin:-6px 0 0; padding:0; border:0; border-radius:8px; background:transparent;
                 color:inherit; display:grid; place-items:center; cursor:pointer; opacity:.7; }
        button:hover { opacity:1; background:rgba(255,255,255,.14); }
        button:focus-visible { outline:2px solid #6fd26f; outline-offset:1px; }
        @media (prefers-reduced-motion: reduce) {
          .bubble, .mark circle, .timer { animation:none; } .bubble { transition:none; } .timer { display:none; }
          .mark path { animation:none; stroke-dashoffset:0; }
        }
      </style>
      <div class="bubble${warn ? " warn" : ""}" role="status">
        <svg class="mark" viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="18"/>
          <path d="${warn ? "M18 10v10M18 25.5v.5" : "M10.5 18.5l5 5 10-10.5"}"/></svg>
        <div class="body"><span class="name">SwapPass</span><span class="text"></span></div>
        <i class="timer" aria-hidden="true"></i>
        <button type="button"><svg width="14" height="14" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M205.66,194.34a8,8,0,0,1-11.32,11.32L128,139.31,61.66,205.66a8,8,0,0,1-11.32-11.32L116.69,128,50.34,61.66A8,8,0,0,1,61.66,50.34L128,116.69l66.34-66.35a8,8,0,0,1,11.32,11.32L139.31,128Z"/></svg></button>
      </div>`;
    const bubble = root.querySelector(".bubble");
    root.querySelector(".text").textContent = tr(notice.msg);
    const close = root.querySelector("button");
    close.title = t("memoCancel");
    close.setAttribute("aria-label", close.title);
    close.onclick = hide;
    bubble.style.setProperty("--stay", `${STAY}ms`);
    document.documentElement.appendChild(host);
    // Stays while the pointer is on it: the remaining time is kept and resumes when the pointer leaves.
    let remain = STAY, since = Date.now();
    timer = setTimeout(() => leave(bubble), remain);
    bubble.addEventListener("mouseenter", () => { clearTimeout(timer); remain -= Date.now() - since; });
    bubble.addEventListener("mouseleave", () => { since = Date.now(); timer = setTimeout(() => leave(bubble), Math.max(800, remain)); });
  }

  // Shown once per notice, only while it is fresh, and only on a tab that is being looked at.
  function consider(notice) {
    if (!notice || notice.n === shown || Date.now() - notice.at > FRESH) return;
    if (document.visibilityState !== "visible") { waiting = notice; return; }
    show(notice);
  }

  chrome.storage.local.get("notice").then(({ notice }) => consider(notice));
  chrome.storage.onChanged.addListener((changes, area) => { if (area === "local" && changes.notice) consider(changes.notice.newValue); });
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && waiting) { const n = waiting; waiting = null; consider(n); } });
})();
