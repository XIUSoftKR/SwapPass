// SwapPass on Riot's sign-in pages. It does what would otherwise have to be done by hand at every sign-in:
// - It ticks "Stay signed in", because without it Riot gives a temporary session and the saved account stops working
//   soon, and "Remember this device for 30 days" on the page that asks for a code. Once per box: a box the user
//   unticks stays unticked.
// - It fills in the username of the account the browser was signed in to, or of the saved account SwapPass was asked to
//   sign in to again (storage.local "relogin", set by background.js), so only the password is left. When Chrome has
//   filled in the password it saved, one Enter signs in again (see "One Enter").
// - If that account has Google, Xbox or another sign-in linked, or SwapPass looks for the account Game Pass is linked
//   to, it presses that button of Riot's, once. The user picks the account there.
// For all this it keeps the username a sign-in was sent with (storage.local "typedName", this device only), because
// Riot shows a saved account's username only in part. It sends nothing anywhere.
// It never reads, fills or keeps the password: it only looks at whether Chrome marks the field as filled in.
(() => {
  // Riot gives both boxes the id "rememberme" (the first also data-testid="input-remember"). If that changes, fall back
  // to the only checkbox in a form that has a password field.
  function findBox() {
    const marked = document.querySelector('[data-testid="input-remember"], #rememberme');
    const input = marked && (marked.matches("input") ? marked : marked.querySelector('input[type="checkbox"]'));
    if (input) return input;
    const password = document.querySelector('input[type="password"]');
    const boxes = password?.closest("form")?.querySelectorAll('input[type="checkbox"]');
    return boxes && boxes.length === 1 ? boxes[0] : null;
  }

  const seen = new WeakSet();   // boxes that were ticked already, or were ticked when they appeared
  function tick() {
    const box = findBox();
    if (!box || seen.has(box)) return;
    seen.add(box);
    if (!box.checked) box.click();
  }
  // The sign-in page draws itself after load and swaps screens (password, then a code), so keep watching.
  new MutationObserver(tick).observe(document.documentElement, { childList: true, subtree: true });
  tick();

  // ---------- Username and linked sign-ins ----------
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

  const send = (type) => chrome.runtime.sendMessage({ type }).catch(() => null);
  chrome.storage.local.get("relogin").then(async ({ relogin }) => {
    const asked = relogin && Date.now() - relogin.at < 15 * 60 * 1000;
    const username = asked ? relogin.username : (await send("signInName"))?.username;
    let tries = 0;
    const timer = setInterval(() => {
      const user = userField();
      if (!user && ++tries < 40) return;
      clearInterval(timer);
      if (!user) return;
      tick();
      // A username Chrome has filled in is left alone: until a key is pressed the page sees it as empty.
      if (username && !user.value && !filled(user)) setValue(user, username);
      // Without a known username, the field gets the focus, where Chrome offers the sign-ins it has saved.
      if (username) passwordField()?.focus(); else if (asked) user.focus();
      if (!asked) return;
      if (username) oneEnter(relogin);
      if (relogin.method && !relogin.pressed) press(relogin.method);
    }, 250);
  });
  // The button of a linked sign-in ("google", "xbox" and so on), in the Riot tab the user is looking at.
  function press(method) {
    let tries = 0, asking = false;
    const timer = setInterval(async () => {
      if (asking || document.visibilityState !== "visible") return;
      const button = document.querySelector(`button[data-testid="${CSS.escape(method)}"]`);
      if (!button || button.disabled) { if (++tries > 40) clearInterval(timer); return; }
      asking = true;
      clearInterval(timer);
      tick();   // Riot takes "Stay signed in" along to the other company's page
      if ((await send("signInClaim"))?.go) button.click();
    }, 250);
  }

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
})();
