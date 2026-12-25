// SwapPass hint on the Riot sign-in page. It points at the "Stay signed in" checkbox, because without it Riot
// gives a temporary session and the saved account stops working soon.
// This script only looks for that checkbox and shows a bubble next to it, and sends nothing anywhere. Once the user
// ticks the box, the bubble confirms it with a check mark and goes away.
// One exception: when the user asked SwapPass to sign in again to a saved account (storage.local "relogin", set by
// background.js), it fills in that account's username and ticks the box, so only the password is left. When Chrome has
// filled in the password it saved, one Enter signs in (see "One Enter"). For that it keeps the username a sign-in was
// sent with (storage.local "typedName", this device only), because Riot shows a saved account's username only in part.
// It never reads, fills or keeps the password: it only looks at whether Chrome marks the field as filled in.
(() => {
  const t = (key) => chrome.i18n.getMessage(key) || key;
  let host = null;     // the bubble's own element
  let root = null;     // its shadow root, which keeps Riot's styles and ours apart
  let box = null;      // the checkbox being pointed at
  let doneTimer = null;
  const DONE_STAY = 2200;   // how long the confirmation stays after the box is ticked

  // Riot marks the checkbox with data-testid="input-remember" (id "rememberme"). If that changes, fall back to
  // the only checkbox in a form that has a password field.
  function findBox() {
    const marked = document.querySelector('[data-testid="input-remember"], #rememberme');
    const input = marked && (marked.matches("input") ? marked : marked.querySelector('input[type="checkbox"]'));
    if (input) return input;
    const password = document.querySelector('input[type="password"]');
    const boxes = password?.closest("form")?.querySelectorAll('input[type="checkbox"]');
    return boxes && boxes.length === 1 ? boxes[0] : null;
  }

  // The checkbox together with its label text, as tightly as the page allows.
  function anchor() {
    const b = box.getBoundingClientRect();
    const label = box.closest("label") || (box.id && document.querySelector(`label[for="${box.id}"]`));
    if (!label) return b;
    const range = document.createRange();
    range.selectNodeContents(label);
    const t = range.getBoundingClientRect();
    if (!t.width) return b;
    const left = Math.min(b.left, t.left), top = Math.min(b.top, t.top);
    const right = Math.max(b.right, t.right), bottom = Math.max(b.bottom, t.bottom);
    return { left, top, right, bottom, width: right - left, height: bottom - top };
  }

  // Beside the label when there is room, so the bubble does not sit on the sign-in button; otherwise below it.
  function place() {
    if (!host || !box?.isConnected) return remove();
    const r = anchor();
    if (!r.width && !r.height) { host.style.display = "none"; return; }
    host.style.display = "";
    const gap = 14, margin = 12;
    const beside = window.innerWidth - r.right - gap - margin >= 220;
    const width = beside ? Math.min(270, window.innerWidth - r.right - gap - margin) : Math.min(300, window.innerWidth - 2 * margin);
    host.style.width = `${width}px`;
    root.querySelector(".bubble").classList.toggle("beside", beside);
    if (beside) {
      host.style.left = `${r.right + gap}px`;
      host.style.top = `${r.top + r.height / 2 - 22}px`;
    } else {
      host.style.left = `${Math.max(margin, Math.min(r.left, window.innerWidth - width - margin))}px`;
      host.style.top = `${r.bottom + 10}px`;
    }
  }

  function remove() {
    clearTimeout(doneTimer);
    box?.removeEventListener("change", onChange);
    host?.remove();
    host = null;
    window.removeEventListener("resize", place);
    window.removeEventListener("scroll", place, true);
  }

  // Unticked: the hint. Ticked by the user: a check mark that draws itself, "done", then the bubble fades away.
  // A box that is already ticked when the page appears needs no bubble at all.
  function render(first) {
    if (!host) return;
    const done = box.checked;
    const bubble = root.querySelector(".bubble");
    clearTimeout(doneTimer);
    bubble.classList.remove("out");
    if (done && first) { host.style.visibility = "hidden"; return; }
    host.style.visibility = "";
    root.querySelector(".text").textContent = t(done ? "hintDone" : "hintStay");
    bubble.classList.toggle("done", done);
    if (done) doneTimer = setTimeout(() => {
      bubble.classList.add("out");
      doneTimer = setTimeout(() => { if (host) host.style.visibility = "hidden"; }, 300);
    }, DONE_STAY);
  }
  const onChange = () => render(false);

  function show() {
    host = document.createElement("div");
    host.style.cssText = "position:fixed;z-index:2147483647;pointer-events:none;";   // clicks pass through to the page
    root = host.attachShadow({ mode: "closed" });
    root.innerHTML = `
      <style>
        /* The brand gradient. Done turns to the ok fill with its dark text. */
        .bubble { position:relative; display:flex; align-items:flex-start; gap:10px; padding:12px 10px 12px 14px; border-radius:16px;
                  background:rgba(20,22,26,.9); -webkit-backdrop-filter:blur(16px); backdrop-filter:blur(16px); color:#f2f3f5; font:500 13.5px/1.5 "Pretendard Variable", Pretendard, system-ui, -apple-system, "Segoe UI", sans-serif;
                  box-shadow:0 14px 40px -10px rgba(0,0,0,.5), inset 0 0 0 1px rgba(255,255,255,.1); word-break:keep-all; overflow-wrap:break-word;
                  transition:opacity .26s, transform .26s, background-color .2s; }
        .bubble.out { opacity:0; transform:scale(.94); }
        .bubble.done { align-items:center; animation:bump .36s cubic-bezier(.2,.9,.25,1.4); }
        @keyframes bump { 40% { transform:scale(1.05); } }
        .mark { display:none; flex:none; width:24px; height:24px; }
        .done .mark { display:block; }
        .done img, .done button { display:none; }
        .mark circle { fill:#22c77a; transform-origin:center; animation:pop .32s cubic-bezier(.2,.9,.25,1.4) backwards; }
        .mark path { fill:none; stroke:#04210f; stroke-width:2.6; stroke-linecap:round; stroke-linejoin:round;
                     stroke-dasharray:22; stroke-dashoffset:22; animation:draw .3s ease-out .2s forwards; }
        @keyframes pop { from { transform:scale(0); } }
        @keyframes draw { to { stroke-dashoffset:0; } }
        @media (prefers-reduced-motion: reduce) {
          .bubble { transition:none; } .bubble.done, .mark circle { animation:none; }
          .mark path { animation:none; stroke-dashoffset:0; }
        }
        .bubble::before { content:""; position:absolute; top:-6px; left:22px; width:12px; height:12px; background:rgba(20,22,26,.9); box-shadow:-1px -1px 0 rgba(255,255,255,.1); border-radius:2px; transform:rotate(45deg); }
        .bubble.done::before { background:rgba(20,22,26,.9); }
        .bubble.beside::before { top:16px; left:-6px; }
        .bubble.done { box-shadow:0 14px 40px -10px rgba(0,0,0,.5), inset 0 0 0 1px rgba(34,199,122,.6); }
        img { flex:none; width:22px; height:22px; border-radius:6px; }
        .text { flex:1; }
        .name { display:block; font-size:12px; font-weight:700; color:#fff; }
        .done .name { color:#8fe3b4; }
        button { pointer-events:auto; flex:none; width:28px; height:28px; margin:-4px -2px 0 0; padding:0; border:0; border-radius:8px; background:transparent;
                 color:inherit; display:grid; place-items:center; cursor:pointer; opacity:.75; }
        button:hover { opacity:1; background:rgba(255,255,255,.14); }
        .done button:hover { background:rgba(255,255,255,.12); }
        button:focus-visible { outline:2px solid #6fd26f; outline-offset:1px; }
      </style>
      <div class="bubble" role="note">
        <img src="${chrome.runtime.getURL("icons/icon48.png")}" alt="">
        <svg class="mark" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12"/><path d="M7 12.4l3.4 3.4L17 8.8"/></svg>
        <div><span class="name">SwapPass</span><span class="text"></span></div>
        <button type="button"><svg width="14" height="14" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M205.66,194.34a8,8,0,0,1-11.32,11.32L128,139.31,61.66,205.66a8,8,0,0,1-11.32-11.32L116.69,128,50.34,61.66A8,8,0,0,1,61.66,50.34L128,116.69l66.34-66.35a8,8,0,0,1,11.32,11.32L139.31,128Z"/></svg></button>
      </div>`;
    const close = root.querySelector("button");
    close.title = t("hintClose");
    close.setAttribute("aria-label", t("hintClose"));
    close.onclick = () => { chrome.storage.local.set({ hideLoginHint: true }); observer.disconnect(); remove(); };
    document.documentElement.appendChild(host);
    box.addEventListener("change", onChange);
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    render(true);
    place();
  }

  // The sign-in page draws itself after load and swaps screens (password, then a code), so keep watching.
  const observer = new MutationObserver(() => {
    const found = findBox();
    if (found !== box) { remove(); box = found; if (box) show(); }
    else if (host) place();
  });

  // Signing in again to a saved account: its username and "Stay signed in", once the form is there.
  function setValue(input, value) {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(input, value);   // what the page's own code listens for
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.dispatchEvent(new Event("change", { bubbles: true }));
  }
  const userField = () => {
    const el = document.querySelector('input[name="username"], [data-testid="input-username"]');
    return el && (el.matches("input") ? el : el.querySelector("input"));
  };
  // The username a sign-in is sent with: background.js keeps it with the account once that sign-in is saved.
  const remember = () => { const v = userField()?.value?.trim(); if (v) chrome.storage.local.set({ typedName: { value: v, at: Date.now() } }); };
  document.addEventListener("submit", remember, true);
  document.addEventListener("keydown", (e) => { if (e.key === "Enter") remember(); }, true);
  document.addEventListener("click", (e) => { if (e.target.closest?.('button[type="submit"], [data-testid="btn-signin-submit"]')) remember(); }, true);

  chrome.storage.local.get("relogin").then(({ relogin }) => {
    if (!relogin || Date.now() - relogin.at > 15 * 60 * 1000) return;
    let tries = 0;
    const timer = setInterval(() => {
      const user = userField();
      if (!user && ++tries < 40) return;
      clearInterval(timer);
      if (!user) return;
      const stay = findBox();
      if (stay && !stay.checked) stay.click();
      // Without a known username, the field gets the focus, where Chrome offers the sign-ins it has saved. A username
      // Chrome has filled in is left alone: until a key is pressed the page sees it as empty.
      if (relogin.username && !user.value && !filled(user)) setValue(user, relogin.username);
      (relogin.username ? passwordField() : user)?.focus();
      if (relogin.username) oneEnter(relogin);
    }, 250);
  });

  // ---------- One Enter ----------
  // Chrome shows a saved username and password as soon as the page opens, but hands them to the page only after the
  // first key or click, so Riot's button is still off when Enter arrives and that Enter would do nothing. Here the
  // Enter waits until the username can be read and the button is on, and then presses the button, once. If Chrome
  // filled in another account's username, nothing is sent: a notice says which one to choose.
  const passwordField = () => document.querySelector('input[type="password"]');
  function filled(el) { try { return !!el?.matches(":autofill"); } catch { return false; } }
  function oneEnter(relogin) {
    let working = false, warned = false;
    document.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" || !e.isTrusted || e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return;
      const user = userField(), password = passwordField(), form = password?.closest("form");
      if (!user || !form || ![user, password, document.body].includes(e.target) || !filled(password)) return;   // typed by hand: Riot's own Enter
      if (working || e.repeat) { e.preventDefault(); return; }
      const byChrome = filled(user);
      if (warned && byChrome) return;   // chosen on purpose after the notice
      e.preventDefault();
      e.stopPropagation();
      working = true;
      let tries = 0;
      const timer = setInterval(() => {
        const name = user.value.trim();
        const go = form.querySelector('button[type="submit"], [data-testid="btn-signin-submit"]');
        const ready = name && go && !go.disabled && go.getAttribute("aria-disabled") !== "true";
        if (!ready && ++tries < 40 && form.isConnected) return;
        clearInterval(timer);
        working = false;
        if (!ready) return;   // Riot's button stayed off: the page is as it was, for the user to go on
        if (byChrome && name.toLowerCase() !== relogin.username.toLowerCase()) {
          warned = true;
          user.focus();
          user.select();
          chrome.storage.local.set({ notice: { msg: ["msgOtherFilled", relogin.label || relogin.username], kind: "warn", at: Date.now(), n: crypto.randomUUID() } });
          return;
        }
        go.click();
      }, 50);
    }, true);
  }

  chrome.storage.local.get("hideLoginHint").then(({ hideLoginHint }) => {
    if (hideLoginHint) return;
    box = findBox();
    if (box) show();
    observer.observe(document.documentElement, { childList: true, subtree: true });
  });
})();
