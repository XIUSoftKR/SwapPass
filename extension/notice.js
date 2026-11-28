// SwapPass notices on Riot pages. Results of what the extension did (account saved, switched, check finished)
// appear as a bubble in the corner of the page, where they are seen, instead of only inside the popup.
// This script draws that bubble and nothing else: it does not read the page or change its own elements.
(() => {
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
  const STAY = 6500;     // how long the bubble stays
  let host = null, timer = null, shown = null, waiting = null;

  function hide() {
    clearTimeout(timer);
    host?.remove();
    host = null;
  }

  function show(notice) {
    hide();
    shown = notice.n;
    host = document.createElement("div");
    host.style.cssText = "position:fixed;z-index:2147483647;top:16px;right:16px;width:min(340px,calc(100vw - 32px));pointer-events:none;";
    const root = host.attachShadow({ mode: "closed" });
    root.innerHTML = `
      <style>
        /* XIUSoft v4: an inverse popover, the same as the sign-in hint */
        .bubble { display:flex; align-items:flex-start; gap:10px; padding:12px 10px 12px 14px; border-radius:16px; background:#191f28; color:#fff;
                  font:500 13.5px/1.5 "Pretendard Variable", Pretendard, system-ui, -apple-system, "Segoe UI", sans-serif;
                  box-shadow:0 12px 48px rgba(20,24,40,.28); word-break:keep-all; overflow-wrap:break-word; animation:in .25s cubic-bezier(.2,.8,.2,1); }
        @keyframes in { from { opacity:0; transform:translateY(-8px); } }
        @media (prefers-reduced-motion: reduce) { .bubble { animation:none; } }
        img { flex:none; width:22px; height:22px; border-radius:6px; }
        .body { flex:1; min-width:0; }
        .name { display:block; font-size:12px; font-weight:700; color:#77a9f0; }
        .warn .name { color:#f0ba59; }
        button { pointer-events:auto; flex:none; width:28px; height:28px; margin:-4px -2px 0 0; padding:0; border:0; border-radius:8px; background:transparent;
                 color:inherit; display:grid; place-items:center; cursor:pointer; opacity:.75; }
        button:hover { opacity:1; background:rgba(255,255,255,.14); }
        button:focus-visible { outline:2px solid #77a9f0; outline-offset:1px; }
      </style>
      <div class="bubble" role="status">
        <img src="${chrome.runtime.getURL("icons/icon48.png")}" alt="">
        <div class="body"><span class="name">SwapPass</span><span class="text"></span></div>
        <button type="button"><svg width="14" height="14" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M205.66,194.34a8,8,0,0,1-11.32,11.32L128,139.31,61.66,205.66a8,8,0,0,1-11.32-11.32L116.69,128,50.34,61.66A8,8,0,0,1,61.66,50.34L128,116.69l66.34-66.35a8,8,0,0,1,11.32,11.32L139.31,128Z"/></svg></button>
      </div>`;
    root.querySelector(".text").textContent = tr(notice.msg);
    root.querySelector(".bubble").classList.toggle("warn", notice.kind === "warn");
    const close = root.querySelector("button");
    close.title = t("memoCancel");
    close.setAttribute("aria-label", close.title);
    close.onclick = hide;
    document.documentElement.appendChild(host);
    timer = setTimeout(hide, STAY);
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
