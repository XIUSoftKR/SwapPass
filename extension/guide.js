// SwapPass guide for moving the Game Pass link, on Riot's account site (account.riotgames.com).
// It runs only while a move started from the popup is under way (storage.local "move", see background.js).
// It shows where the move is with a card at the top of the page. In the unlink step it sends the one request Riot's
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
        .step { flex:1; font-size:12px; font-weight:700; color:#8fe3b4; }
        .x { width:28px; height:28px; border:0; border-radius:8px; background:none; color:inherit; cursor:pointer; opacity:.8; display:grid; place-items:center; }
        .x:hover { opacity:1; background:rgba(255,255,255,.12); }
        h2 { margin:8px 0 2px; font-size:18px; line-height:1.35; font-weight:700; }
        p { margin:0; }
        .list { display:grid; gap:6px; margin-top:12px; }
        .pick { display:flex; align-items:center; justify-content:space-between; gap:10px; width:100%; min-height:44px; padding:8px 14px; border:0; border-radius:12px;
                background:linear-gradient(135deg, #0a560a, #168516); color:#fff; font:700 15px/1.3 inherit; font-family:inherit; text-align:left; cursor:pointer; }
        .pick:hover { filter:brightness(1.1); }
        .pick span { font-weight:500; font-size:13px; color:rgba(255,255,255,.75); }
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

  function card({ step, title, body, ok = false }) {
    ensureHost();
    const c = root.querySelector(".card");
    // The first card springs in; a later step cross-fades in the same place instead of jumping.
    const shownBefore = c.dataset.shown === "1";
    c.className = "card" + (ok ? " ok" : "");
    if (shownBefore) { void c.offsetWidth; c.classList.add("swap"); }
    c.dataset.shown = "1";
    c.innerHTML = `<div class="top">${ok ? MARK : `<img src="${ICON}" alt="">`}<span class="step"></span><button class="x" type="button">${X}</button></div><h2></h2><p></p><div class="list"></div>`;
    c.querySelector(".step").textContent = step ? `SwapPass · ${t("guideStep", step)}` : "SwapPass";
    c.querySelector("h2").textContent = title;
    c.querySelector("p").textContent = body || "";
    const x = c.querySelector(".x");
    x.title = t("guideStop"); x.setAttribute("aria-label", x.title);
    x.onclick = () => { send("moveStop"); remove(); };
    return c;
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
  let pointText = "";
  async function show() {
    if (!move) return remove();
    const name = label(move.label);
    if (move.step === "unlinking") {
      target = null;
      card({ step: 1, title: t("guideUnlinking", label(move.fromLabel)) });
      unlink();
    } else if (move.step === "unlink") {
      target = findButton(UNLINK);
      card({ step: 1, title: t("guideUnlinkTitle"), body: target ? t("guideUnlinkHere", name) : t("guideUnlinkFind") });
      pointText = t("guideUnlinkTitle");
    } else if (move.step === "keeping") {
      target = null;
      card({ step: 1, title: t("guideKeeping", label(move.fromLabel)) });
    } else if (move.step === "link") {
      target = null;
      // Riot comes back here from Microsoft with ?result=…&method=xbox. Anything but success: offer to try again.
      const q = new URLSearchParams(location.search);
      const back = q.get("method") === "xbox" && q.get("result");
      const failed = back && q.get("result") !== "success";
      // Back from Microsoft with success: Riot shows its own window ("Checking…", then "Success"), so the guide stays
      // out of its way and only keeps asking whether the link is there.
      const c = back && !failed ? (remove(), null)
        : card({ step: 2, title: failed ? t("guideLinkFailed") : t("guideLinkTitle"), body: t("guideLinkBody", name) });
      // Riot's own "connect" button opens the link address from this page; so does the guide, once.
      if (!failed && MARKED("link")) {
        send("moveOpenLink").then((r) => { if (r?.go) location.assign(r.url); });
      }
      if (failed && c) {
        const b = document.createElement("button");
        b.type = "button"; b.className = "pick"; b.textContent = t("guideRetry");
        b.onclick = () => { b.disabled = true; send("moveRetry"); };
        c.querySelector(".list").append(b);
      }
    } else if (move.step === "pick") {
      target = null;
      const c = card({ step: 2, title: move.from ? t("guideUnlinked") : t("guidePick"), body: move.from ? t("guidePick") : "" });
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
      // Riot says "Success" in its own window first; the guide's word comes after that window is closed, together
      // with what happened to the account the link left (Riot signed it out).
      const from = move.kept === false && move.fromLabel ? t("guideDoneOut", label(move.fromLabel)) : "";
      const since = Date.now();
      const wait = setInterval(() => {
        if (riotWindowOpen() && Date.now() - since < 30000) return;
        clearInterval(wait);
        const c = card({ title: t("guideDone", name), body: "", ok: true });
        if (from && move.from) {
          // Riot signed the old account out: its sign-in page opens by itself after a short countdown (the username
          // filled in, "Stay signed in" ticked), or at once with the button. "Later" leaves it for the popup's row.
          const old = label(move.fromLabel);
          const p = c.querySelector("p");
          const go = document.createElement("button");
          go.type = "button"; go.className = "pick"; go.textContent = t("reloginGo", old);
          const later = document.createElement("button");
          later.type = "button"; later.className = "pick later"; later.textContent = t("guideLater");
          c.querySelector(".list").append(go, later);
          let left = 5, done = false;
          const open = () => { if (done) return; done = true; clearInterval(tick); go.disabled = later.disabled = true; send("moveStop"); send("reloginStart", { id: move.from }); };
          const tick = setInterval(() => { left--; if (left <= 0) open(); else p.textContent = t("guideDoneOut", old, left); }, 1000);
          p.textContent = t("guideDoneOut", old, left);
          go.onclick = open;
          later.onclick = () => { done = true; clearInterval(tick); send("moveStop"); remove(); };
        } else {
          setTimeout(() => { send("moveStop"); remove(); }, 8000);
        }
      }, 400);
      return;
    }
    point(pointText);
    // While a step waits for the user, ask whether it is done.
    clearInterval(poll);
    poll = move.step === "unlink" || move.step === "link"
      ? setInterval(() => { if (document.visibilityState === "visible" && !busy) send("moveCheck"); }, CHECK_EVERY) : null;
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
