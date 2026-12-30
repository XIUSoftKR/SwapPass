// SwapPass guide for moving the Game Pass link, on Riot's account site (account.riotgames.com).
// It runs only while a move started from the popup is under way (storage.local "move", see background.js).
// It shows where the move is with a card at the top of the page: three steps (unlink, link, sign in again to the account
// Riot signed out), the same the popup shows. The third can be left for later; the move is finished without it. In the unlink step it sends the one request Riot's
// own (-) button sends (DELETE /api/links/v1/federated-identities/xbox with the csrf token the page carries), because
// Riot accepts it only from its own page. If Riot refuses it, the script points at the (-) button instead (a ring
// around it and a pointer next to it) for the user to press. It never clicks Riot's buttons, never reads form fields
// and sends nothing but that request to Riot. Whether a step is done is checked by background.js, which asks Riot's
// account details (moveCheck) every few seconds while the page is in view.
(() => {
  if (window.__swapPassGuide) return;
  window.__swapPassGuide = true;

  const t = (key, ...args) => chrome.i18n.getMessage(key, args.map(String)) || key;
  const label = (l) => (l && typeof l === "object" ? t(l.k) : l || t("accountFallback"));
  const send = (type, data = {}) => chrome.runtime.sendMessage({ type, ...data }).catch(() => null);
  const ICON = chrome.runtime.getURL("icons/icon48.png");
  const CHECK_EVERY = 3000;
  // The page SwapPass opened for a step (background.js UNLINK_START, LINK_START). Read once, before Riot's app may
  // change the address. Only that page sends the unlink or opens the link address.
  const START = new URLSearchParams(location.search).get("swappass");
  const MARKED = (step) => location.hostname === "account.riotgames.com" && START === step;

  let host = null, root = null, ring = null, move = null, target = null, scrolled = null, poll = null, busy = false;
  let turn = 0;   // counts what show() has drawn, so that a countdown of an earlier step ends itself

  // ---------- Finding Riot's button ----------
  // Riot labels its page in the user's language, but the Xbox entry always says "Xbox" (text, image alt or label).
  // From each such place go up a few levels to the smallest box that holds one to three buttons: that is the row,
  // and its button is the one for this step. Rows with more buttons are page sections, not the Xbox entry.
  const mine = (el) => host && (el === host || host.contains(el));
  const visible = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  function xboxPlaces() {
    const out = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT,
      { acceptNode: (n) => (/xbox/i.test(n.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT) });
    for (let n = walker.nextNode(); n; n = walker.nextNode()) if (n.parentElement) out.push(n.parentElement);
    document.querySelectorAll('[alt*="xbox" i], [aria-label*="xbox" i], [title*="xbox" i]').forEach((el) => out.push(el));
    return out.filter((el) => !mine(el) && visible(el));
  }
  const buttonsIn = (el) => [...el.querySelectorAll('button, [role="button"], a[href]')].filter((b) => visible(b) && !mine(b));
  function findButton(prefer) {
    for (const place of xboxPlaces()) {
      if (place.matches('button, [role="button"], a[href]')) return place;   // the button itself says Xbox
      let box = place;
      for (let up = 0; up < 6 && box && box !== document.body; up++, box = box.parentElement) {
        const buttons = buttonsIn(box);
        if (!buttons.length) continue;
        if (buttons.length > 3) break;
        return buttons.find((b) => prefer.test(`${b.textContent} ${b.getAttribute("aria-label") || ""} ${b.title || ""}`)) || buttons[buttons.length - 1];
      }
    }
    return null;
  }
  const UNLINK = /unlink|disconnect|remove|해제|삭제|解除|删除|刪除|lösen|entfernen|délier|supprimer|desvincular|eliminar|remover|^\s*[-−–]\s*$/i;

  // ---------- Drawing ----------
  function ensureHost() {
    if (host?.isConnected) return;
    host = document.createElement("div");
    host.style.cssText = "position:fixed;inset:0;z-index:2147483647;pointer-events:none;";
    root = host.attachShadow({ mode: "closed" });
    root.innerHTML = `
      <style>
        :host { all: initial; }
        * { box-sizing: border-box; }
        .card { position:absolute; top:20px; left:50%; transform:translateX(-50%); width:min(440px, calc(100vw - 32px)); pointer-events:auto;
                padding:16px 14px 14px 18px; border-radius:20px; background:rgba(20,22,26,.84); -webkit-backdrop-filter:blur(18px) saturate(1.5); backdrop-filter:blur(18px) saturate(1.5); color:#f2f3f5; box-shadow:0 18px 48px -12px rgba(0,0,0,.55), inset 0 0 0 1px rgba(255,255,255,.09), inset 0 1px 0 rgba(255,255,255,.06);
                font:500 14px/1.5 "Pretendard Variable", Pretendard, system-ui, -apple-system, "Segoe UI", sans-serif; word-break:keep-all;
                animation:in .46s cubic-bezier(.22,1.2,.36,1) both; }
        .card::before { content:""; position:absolute; left:0; top:14px; bottom:14px; width:3px; border-radius:0 3px 3px 0; background:linear-gradient(180deg, #22c77a, #107c10); }
        .card.ok { box-shadow:0 18px 48px -12px rgba(0,0,0,.55), inset 0 0 0 1px rgba(34,199,122,.55); }
        .card.swap { animation:swap .32s cubic-bezier(.22,1,.36,1) both; }
        @keyframes in { from { opacity:0; transform:translate(-50%, -16px) scale(.95); filter:blur(4px); } }
        @keyframes swap { from { opacity:.2; transform:translate(-50%, 6px); filter:blur(3px); } }
        .top { display:flex; align-items:center; gap:10px; }
        .top img { width:22px; height:22px; border-radius:6px; flex:none; }
        .name { flex:1; font-size:12px; font-weight:700; color:#8fe3b4; }
        .steps { list-style:none; display:grid; grid-template-columns:repeat(3, 1fr); margin:12px 0 4px; padding:0; text-align:center; font-size:12.5px; line-height:1.35; color:#a7afba; }
        .steps li { position:relative; display:grid; justify-items:center; align-content:start; gap:6px; padding:0 4px; }
        .steps i { z-index:1; width:28px; height:28px; border-radius:50%; display:grid; place-items:center; background:#3a3d45; color:#f2f3f5; font-style:normal; font-weight:700; }
        .steps li + li::before { content:""; position:absolute; top:13px; right:50%; width:100%; height:3px; background:#3a3d45; }
        .steps .d { color:#8fe3b4; } .steps .d i, .steps .d + li::before { background:#168516; color:#fff; }
        .steps.go li.d:has(+ .on) i, .steps.go li.d:last-child i { animation:tick .32s cubic-bezier(.23,1,.32,1); }
        .steps.go li.on::before { transform-origin:left; animation:fill .32s cubic-bezier(.77,0,.175,1); }
        @keyframes tick { from { transform:scale(.7); } 60% { transform:scale(1.12); } }
        @keyframes fill { from { transform:scaleX(0); } }
        @media (prefers-reduced-motion: reduce) { .steps.go * , .steps.go li::before { animation:none !important; } }
        .steps .on { color:#f2f3f5; font-weight:700; } .steps .on i { background:#14161a; box-shadow:inset 0 0 0 3px #22a52f; }
        .x { width:28px; height:28px; border:0; border-radius:8px; background:none; color:inherit; cursor:pointer; opacity:.8; display:grid; place-items:center; }
        .x:hover { opacity:1; background:rgba(255,255,255,.12); }
        h2 { margin:8px 0 2px; font-size:18px; line-height:1.35; font-weight:700; }
        p { margin:0; }
        .list { display:grid; gap:6px; margin-top:12px; }
        .list:empty { display:none; }
        .list.two { grid-template-columns:1fr 1.6fr; gap:8px; }
        .list.two .pick { justify-content:center; text-align:center; }
        .pick { display:flex; align-items:center; justify-content:space-between; gap:10px; width:100%; min-height:44px; padding:8px 14px; border:0; border-radius:12px;
                background:linear-gradient(135deg, #0a560a, #168516); color:#fff; font:700 15px/1.3 inherit; font-family:inherit; text-align:left; cursor:pointer; }
        .pick:hover { filter:brightness(1.1); }
        .pick span { font-weight:500; font-size:13px; color:#fff; }
        .pick[disabled] { opacity:.6; cursor:default; }
        .pick.later { background:transparent; color:inherit; box-shadow:inset 0 0 0 1px currentColor; justify-content:center; }
        .mark { width:22px; height:22px; flex:none; }
        .mark circle { fill:#22c77a; } .mark path { fill:none; stroke:#04210f; stroke-width:2.6; stroke-linecap:round; stroke-linejoin:round; stroke-dasharray:22; stroke-dashoffset:22; animation:draw .3s ease-out .15s forwards; }
        @keyframes draw { to { stroke-dashoffset:0; } }
        .ring { position:fixed; border-radius:12px; box-shadow:0 0 0 3px #168516, 0 0 0 8px rgba(31,160,31,.28); transition:all .2s; animation:pulse 1.4s ease-in-out infinite; }
        @keyframes pulse { 50% { box-shadow:0 0 0 3px #168516, 0 0 0 14px rgba(31,160,31,.12); } }
        .tip { position:fixed; max-width:240px; padding:8px 12px; border-radius:12px; background:rgba(20,22,26,.92); color:#fff; border:1px solid rgba(34,199,122,.5); font:700 13px/1.4 "Pretendard Variable", Pretendard, system-ui, sans-serif; word-break:keep-all; box-shadow:0 8px 28px rgba(20,24,40,.3); }
        @media (prefers-reduced-motion: reduce) { .card, .card.swap, .ring { animation:none; } .mark path { animation:none; stroke-dashoffset:0; } }
      </style>
      <div class="card" role="status"></div><div class="ring" hidden></div><div class="tip" hidden></div>`;
    ring = root.querySelector(".ring");
    document.documentElement.appendChild(host);
  }
  function remove() {
    host?.remove(); host = null; root = null; ring = null; target = null;
    clearInterval(poll); poll = null;
  }

  const X = '<svg width="14" height="14" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M205.66,194.34a8,8,0,0,1-11.32,11.32L128,139.31,61.66,205.66a8,8,0,0,1-11.32-11.32L116.69,128,50.34,61.66A8,8,0,0,1,61.66,50.34L128,116.69l66.34-66.35a8,8,0,0,1,11.32,11.32L139.31,128Z"/></svg>';
  const MARK = '<svg class="mark" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12"/><path d="M7 12.4l3.4 3.4L17 8.8"/></svg>';

  // at: the step under way (0, 1 or 2; 3 when all are done). A first link has no account to take it from, so no steps.
  const STEPS = ["stepUnlink", "stepLink", "stepSignIn"];
  function stepsHtml(at) {
    if (at === undefined || !move?.from) return "";
    return `<ol class="steps">${STEPS.map((_, i) => `<li class="${i < at ? "d" : i === at ? "on" : ""}"${i === at ? ' aria-current="step"' : ""}><i>${i < at ? "✓" : i + 1}</i><span></span></li>`).join("")}</ol>`;
  }
  let stepShown = 0;   // the step drawn last; a new one is drawn as progress, once
  function card({ at, title, body, ok = false }) {
    ensureHost();
    const c = root.querySelector(".card");
    // The first card springs in; a later step cross-fades in the same place instead of jumping.
    const shownBefore = c.dataset.shown === "1";
    c.className = "card" + (ok ? " ok" : "");
    if (shownBefore) { void c.offsetWidth; c.classList.add("swap"); }
    c.dataset.shown = "1";
    c.innerHTML = `<div class="top">${ok ? MARK : `<img src="${ICON}" alt="">`}<span class="name">SwapPass</span><button class="x" type="button">${X}</button></div>${stepsHtml(at)}<h2></h2><p></p><div class="list"></div>`;
    c.querySelectorAll(".steps span").forEach((el, i) => { el.textContent = t(STEPS[i]); });
    if (at > stepShown) c.querySelector(".steps")?.classList.add("go");
    if (at !== undefined) stepShown = at;
    c.querySelector("h2").textContent = title;
    c.querySelector("p").textContent = body || "";
    const x = c.querySelector(".x");
    x.title = t("guideStop"); x.setAttribute("aria-label", x.title);
    x.onclick = () => { send("moveStop"); remove(); };
    return c;
  }
  function button(text, later, onclick) {
    const b = document.createElement("button");
    b.type = "button"; b.className = later ? "pick later" : "pick"; b.textContent = text; b.onclick = onclick;
    return b;
  }

  // The ring and the pointer follow the button while the page scrolls or redraws.
  function point(text) {
    if (!ring) return;
    const tip = root.querySelector(".tip");
    if (!target?.isConnected || !visible(target)) { ring.hidden = tip.hidden = true; return; }
    const r = target.getBoundingClientRect();
    Object.assign(ring.style, { left: `${r.left - 6}px`, top: `${r.top - 6}px`, width: `${r.width + 12}px`, height: `${r.height + 12}px` });
    ring.hidden = false;
    tip.textContent = text;
    tip.hidden = false;
    const tw = tip.offsetWidth, th = tip.offsetHeight;
    const left = r.left - tw - 16 >= 8 ? r.left - tw - 16 : Math.min(r.right + 16, window.innerWidth - tw - 8);
    Object.assign(tip.style, { left: `${left}px`, top: `${Math.max(8, r.top + r.height / 2 - th / 2)}px` });
    if (scrolled !== target) { scrolled = target; target.scrollIntoView({ block: "center", behavior: "smooth" }); }
  }

  // ---------- Unlinking ----------
  // The same request the (-) button sends, with the token Riot put in this page. Then background.js checks Riot's
  // account details and goes on to the link step; if Riot refused, the user presses the button instead.
  async function unlink() {
    if (!MARKED("unlink") || !(await send("moveClaim"))?.go) return;
    history.replaceState(null, "", location.pathname);   // the mark is not needed any more
    const token = document.querySelector('meta[name="csrf-token"]')?.getAttribute("content");
    let ok = false;
    if (token) {
      try {
        const r = await fetch("/api/links/v1/federated-identities/xbox", {
          method: "DELETE", credentials: "include",
          headers: { "csrf-token": token, Accept: "application/json", "Content-Type": "application/json" },
        });
        ok = r.ok;
      } catch {}
    }
    if (!ok) { send("moveManual"); return; }
    send("moveCheck");
  }

  // Riot's own window (a fixed layer over the middle of the page) is open. The guide's layer takes no pointer
  // events, so it is not what the point finds.
  function riotWindowOpen() {
    for (let el = document.elementFromPoint(innerWidth / 2, innerHeight / 2); el && el !== document.body; el = el.parentElement) {
      if (getComputedStyle(el).position === "fixed") return true;
    }
    return false;
  }

  // ---------- Steps ----------
  let pointText = "", asking = false;
  async function show() {
    const now = ++turn;
    if (!move) return remove();
    const name = label(move.label);
    if (move.step === "unlinking") {
      target = null;
      card({ at: 0, title: t("guideUnlinking", label(move.fromLabel)), body: t("stepWait") });
      unlink();
    } else if (move.step === "unlink") {
      target = findButton(UNLINK);
      card({ at: 0, title: t("guideUnlinkTitle"), body: target ? t("guideUnlinkHere", name) : t("guideUnlinkFind") });
      pointText = t("guideUnlinkTitle");
    } else if (move.step === "keeping") {
      target = null;
      card({ at: 1, title: t("guideKeeping", label(move.fromLabel || move.label)), body: t("stepWait") });
    } else if (move.step === "link") {
      target = null;
      // Riot comes back here from Microsoft with ?result=…&method=xbox. Anything but success: offer to try again.
      const q = new URLSearchParams(location.search);
      const back = q.get("method") === "xbox" && q.get("result");
      const failed = back && q.get("result") !== "success";
      // Back from Microsoft with success: Riot shows its own window ("Checking…", then "Success"), so the guide stays
      // out of its way and only keeps asking whether the link is there.
      const c = back && !failed ? (remove(), null)
        : card({ at: 1, title: failed ? t("guideLinkFailed") : t("stepLinking", name), body: failed ? t("guideLinkBody", name) : t("stepLinkNote") });
      // Riot's own "connect" button opens the link address from this page; so does the guide, once.
      if (!failed && MARKED("link")) {
        send("moveOpenLink").then((r) => { if (r?.go) location.assign(r.url); });
      }
      if (failed && c) {
        c.querySelector(".list").append(button(t("guideRetry"), false, (e) => { e.currentTarget.disabled = true; send("moveRetry"); }));
      }
    } else if (move.step === "pick") {
      target = null;
      const c = card({ at: 1, title: move.from ? t("guideUnlinked") : t("guidePick"), body: move.from ? t("guidePick") : "" });
      const { targets = [] } = (await send("moveTargets")) || {};
      const list = c.querySelector(".list");
      if (!targets.length) { list.textContent = t("guidePickNone"); }
      for (const a of targets) {
        const b = document.createElement("button");
        b.type = "button"; b.className = "pick";
        b.textContent = label(a.label);
        if (a.note) { const s = document.createElement("span"); s.textContent = a.note; b.append(s); }
        b.onclick = async () => {
          if (busy) return;
          busy = true;
          list.querySelectorAll("button").forEach((x) => (x.disabled = true));
          c.querySelector("p").textContent = t("guideSwitching", label(a.label));
          await send("movePick", { id: a.id });
          busy = false;
        };
        list.append(b);
      }
    } else if (move.step === "done") {
      target = null;
      remove();
      // Riot says "Success" in its own window first; the guide's word comes after that window is closed.
      const { reloginAuto } = await chrome.storage.local.get("reloginAuto");
      const since = Date.now();
      const wait = setInterval(() => {
        if (now !== turn) { clearInterval(wait); return; }   // answered in the popup or another tab
        if (riotWindowOpen() && Date.now() - since < 30000) return;
        clearInterval(wait);
        if (!move.from || move.kept !== false) {
          card({ at: 3, title: t("guideDone", name), ok: true });
          setTimeout(() => { if (now === turn) { send("moveStop"); remove(); } }, 8000);
          return;
        }
        // Riot signed the old account out. Signing in to it again can wait until it is needed, so the card asks and
        // stays until it is answered. With the popup's setting "sign in again right after a move" its sign-in page
        // opens by itself after a short countdown.
        const old = label(move.fromLabel);
        const c = card({ at: 2, title: t("stepAskSignIn", old), ok: true });
        const list = c.querySelector(".list"), p = c.querySelector("p");
        let tick = null;
        const answer = (type) => {
          clearInterval(tick);
          list.querySelectorAll("button").forEach((b) => (b.disabled = true));
          send(type);
          if (type === "moveStop") remove();
        };
        list.classList.add("two");
        list.append(button(t("guideLater"), true, () => answer("moveStop")), button(t("reloginBtn"), false, () => answer("moveRelogin")));
        if (reloginAuto !== true) return;
        let left = 5;
        p.textContent = t("stepAutoSignIn", left);
        tick = setInterval(() => {
          if (now !== turn) { clearInterval(tick); return; }
          if (--left <= 0) answer("moveRelogin"); else p.textContent = t("stepAutoSignIn", left);
        }, 1000);
      }, 400);
      return;
    }
    point(pointText);
    // Ask whether the step is done. Also in the steps that go on by themselves, in case the browser stopped the
    // extension's worker in the middle of one.
    clearInterval(poll);
    poll = ["unlinking", "unlink", "keeping", "link"].includes(move.step)
      ? setInterval(async () => {
        if (document.visibilityState !== "visible" || busy || asking) return;
        asking = true;
        try { await send("moveCheck"); } finally { asking = false; }
      }, CHECK_EVERY) : null;
  }

  // Riot's pages draw themselves after load: look for the button again when the page changes.
  let pending = null;
  new MutationObserver((records) => {
    if (!move || records.every((r) => mine(r.target))) return;
    clearTimeout(pending);
    pending = setTimeout(() => {
      if (move.step === "unlink") {
        const found = move.step === "unlink" ? findButton(UNLINK) : null;
        if (found !== target) { target = found; show(); return; }
      }
      point(pointText);
    }, 300);
  }).observe(document.documentElement, { childList: true, subtree: true });
  window.addEventListener("scroll", () => point(pointText), true);
  window.addEventListener("resize", () => point(pointText));

  const fresh = (m) => (m && Date.now() - m.at < 30 * 60 * 1000 ? m : null);
  chrome.storage.local.get("move").then(({ move: m }) => { move = fresh(m); show(); });
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "local" || !changes.move) return;
    const next = fresh(changes.move.newValue);
    if (next?.step === move?.step && next?.to === move?.to) { move = next; return; }
    move = next;
    show();
  });
})();
