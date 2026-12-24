// SwapPass background service worker.
// All work happens here so that switching and "check all" keep running after the popup closes.
// Cookies are kept in chrome.storage.local (this device only) and are never sent anywhere else.
// User-facing text is not built here. Handlers return [messageKey, ...args] and the popup localizes it (popup.js tr()).
// An argument of the form { k: messageKey } is replaced by the message for that key.

const DOMAIN = "riotgames.com";
const ACCOUNT_PAGE = "https://account.riotgames.com/";
const API = "https://account.riotgames.com/api";
const SIGN_IN_PAGE = "https://account.riotgames.com/log-in";

// ---------- Storage ----------
async function getAccounts() {
  const { accounts = [] } = await chrome.storage.local.get("accounts");
  return accounts;
}
const saveAccounts = (accounts) => chrome.storage.local.set({ accounts });

// ---------- Cookies ----------
const getRiotCookies = () => chrome.cookies.getAll({ domain: DOMAIN });

function cookieUrl(c) {
  return `http${c.secure ? "s" : ""}://${c.domain.replace(/^\./, "")}${c.path}`;
}
function subOf(cookies) {
  const c = cookies.find((x) => x.name === "sub" && x.domain.includes("auth.riotgames.com"));
  return c ? c.value : null;
}
const isLoggedIn = (cookies) => cookies.some((x) => x.name === "ssid");

function pack(cookies) {
  return cookies.map(({ name, value, domain, path, secure, httpOnly, sameSite, hostOnly, session, expirationDate }) =>
    ({ name, value, domain, path, secure, httpOnly, sameSite, hostOnly, session, expirationDate }));
}

// Cookies that belong to the browser, not to an account, stay as they are when the account changes. tdid is the
// device id behind "remember this browser": Riot renews it from time to time, and putting back an older one with
// each account made Riot see a new device at every switch, ask for verification again and end saved sessions.
// The others are a load balancer and the cookie consent banner.
const DEVICE_COOKIES = new Set(["tdid", "__cflb", "osano_consentmanager", "osano_consentmanager_uuid"]);
const isDeviceCookie = (c) => DEVICE_COOKIES.has(c.name);

async function clearRiotCookies() {
  const cs = (await getRiotCookies()).filter((c) => !isDeviceCookie(c));
  await Promise.all(cs.map((c) =>
    chrome.cookies.remove({ url: cookieUrl(c), name: c.name, storeId: c.storeId }).catch(() => {})));
}

async function restoreCookies(list) {
  const now = Date.now() / 1000;
  for (const c of list) {
    if (isDeviceCookie(c)) continue;   // the browser keeps its own (see DEVICE_COOKIES)
    const d = { url: cookieUrl(c), name: c.name, value: c.value, path: c.path,
                secure: c.secure, httpOnly: c.httpOnly, sameSite: c.sameSite };
    if (!c.hostOnly) d.domain = c.domain;
    if (!c.session && c.expirationDate) {
      if (c.expirationDate < now) continue;
      d.expirationDate = c.expirationDate;
    }
    try { await chrome.cookies.set(d); } catch (e) { console.warn("Failed to restore cookie:", c.name, e); }
  }
}

// Puts a saved session into the browser. Returns false if the session cookie did not come back
// (a cookie was rejected, or the site wrote over it in the meantime); it then tries once more.
async function loadSession(cookies) {
  for (let attempt = 0; attempt < 2; attempt++) {
    await clearRiotCookies();
    await restoreCookies(cookies);
    const now = await getRiotCookies();
    if (ssidOf(now) === ssidOf(cookies) && subOf(now) === subOf(cookies)) return true;
  }
  return false;
}

const ssidOf = (cookies) => cookies.find((c) => c.name === "ssid")?.value || null;

// Stores a newer cookie set for an account. The set it replaces is kept as a fallback: if the newer
// one turns out not to work (it was captured at a bad moment), probe() tries the previous one.
function setCookies(acc, cookies) {
  if (acc.cookies && ssidOf(acc.cookies) !== ssidOf(cookies)) acc.prev = acc.cookies;
  acc.cookies = cookies;
  acc.updated = Date.now();
}

// ---------- Account details ----------
async function getJson(path) {
  const r = await fetch(API + path, { credentials: "include", cache: "no-store" });
  if (!r.ok) { const e = new Error(`HTTP ${r.status}`); e.status = r.status; throw e; }
  return r.json();
}

// Fetches the details of the account that the current cookies are signed in to.
async function fetchInfo() {
  let user;
  try {
    user = await getJson("/account/v1/user");
  } catch (e) {
    // Only the account site session has expired: load its main page once to get a new session, then retry.
    if (e.status !== 401 && e.status !== 403) throw e;
    await fetch(ACCOUNT_PAGE, { credentials: "include", cache: "no-store" }).catch(() => {});
    user = await getJson("/account/v1/user");
  }
  let gamePass = null;
  try { gamePass = (await getJson("/subscriptions/v1/game-pass-status")).status; } catch {}
  // Region arrives as a three-letter country code (KOR, SGP, ...). An { id, tag } object is accepted too; country is the fallback.
  const region = typeof user.region === "string" ? user.region : user.region?.id || user.region?.tag;
  return {
    ok: true,
    region: region ? String(region).toUpperCase() : null,
    country: typeof user.country === "string" ? user.country.toUpperCase() : null,
    sub: user.sub || null,
    username: user.username || null,
    riotId: user.alias ? `${user.alias.game_name}#${user.alias.tag_line}` : null,
    xbox: Array.isArray(user.federated_identities) && user.federated_identities.includes("xbox"),
    gamertag: user.namesets?.xbox?.name || null,
    gamePass,
    checked: Date.now(),
  };
}

function applyInfo(acc, info) {
  acc.info = info;
  if (info.sub) acc.sub = info.sub;
}
function failInfo(acc, e) {
  const rejected = e.status === 401 || e.status === 403;
  // A sign-in Riot ended because the Game Pass link moved keeps saying so (see moveCheck).
  const error = rejected && acc.info?.error === "signedOut" ? "signedOut" : rejected ? "expired" : "failed";
  acc.info = { ...(acc.info || {}), ok: false, error, checked: Date.now() };
}

// If the current browser session belongs to a saved account, refresh its saved cookies. Riot renews the session
// cookie now and then (a sign-in to link Xbox does), and only the newest one keeps working, so this runs before
// every switch. The account is the one whose saved session cookie this is; for a session cookie SwapPass has not
// seen, Riot is asked (the sub cookie is not proof: see checkLogin).
async function refreshCurrent(accounts) {
  const cookies = await getRiotCookies();
  if (!isLoggedIn(cookies)) return;
  let acc = accounts.find((a) => a.cookies && ssidOf(a.cookies) === ssidOf(cookies));
  if (!acc) {
    const sub = (await fetchInfo().catch(() => null))?.sub;
    acc = sub && accounts.find((a) => a.sub === sub);
  }
  if (acc) setCookies(acc, pack(await getRiotCookies()));   // read again: asking may have renewed them
}

// ---------- Riot tabs while the account changes ----------
// Before the browser changes account, open Riot tabs are put on SwapPass's own "switching" page, so no request of
// the old session is still on its way when the new one is restored. Afterwards they go to Riot's account page
// (reloadRiotTabs) or, after "check all", back to where they were (returnRiotTabs).
const SWITCHING_PAGE = chrome.runtime.getURL("switching.html");
const isRiotUrl = (url) => { try { const h = new URL(url).hostname; return h === DOMAIN || h.endsWith("." + DOMAIN); } catch { return false; } };
const urlOf = (t) => t.url || t.pendingUrl || "";
let parked = [];   // [{ id, url }] tabs on the switching page and where they were before

async function riotTabs({ withParked = false } = {}) {
  const tabs = await chrome.tabs.query({});
  return tabs.filter((t) => isRiotUrl(urlOf(t)) || (withParked && urlOf(t).startsWith(SWITCHING_PAGE)));
}

async function parkRiotTabs() {
  const tabs = await riotTabs();
  if (!tabs.length) return;
  parked = [...parked.filter((p) => !tabs.some((t) => t.id === p.id)), ...tabs.map((t) => ({ id: t.id, url: urlOf(t) }))];
  await Promise.all(tabs.map((t) => chrome.tabs.update(t.id, { url: SWITCHING_PAGE }).catch(() => {})));
  await new Promise((r) => setTimeout(r, 400));
}

// Sends the parked tabs back to the pages they were on.
async function returnRiotTabs() {
  const back = parked;
  parked = [];
  const open = await riotTabs({ withParked: true });
  for (const p of back) if (open.some((t) => t.id === p.id && urlOf(t).startsWith(SWITCHING_PAGE))) chrome.tabs.update(p.id, { url: p.url }).catch(() => {});
}

// Puts every open Riot tab on the account page and shows `page` in the window the user is looking at: in its Riot
// tab if it has one, otherwise in a new tab there (a Riot tab in another window is only reloaded, so the result
// never happens out of sight).
async function reloadRiotTabs(page = ACCOUNT_PAGE) {
  parked = [];
  const tabs = await riotTabs({ withParked: true });
  const [here] = await chrome.tabs.query({ active: true, lastFocusedWindow: true }).catch(() => []);
  const win = here?.windowId;
  const front = tabs.find((t) => t.windowId === win && t.active) || tabs.find((t) => t.windowId === win);
  for (const t of tabs) if (t !== front) chrome.tabs.update(t.id, { url: ACCOUNT_PAGE }).catch(() => {});
  if (front) chrome.tabs.update(front.id, { url: page, active: true }).catch(() => {});
  else chrome.tabs.create({ url: page, ...(win !== undefined ? { windowId: win } : {}) });
}

// Loads one account session, checks its details and stores the refreshed cookies.
// A request that a Riot page sent with the previous session can come back after the restore and write that
// session's cookies over it. So the cookies are stored only once they are shown to belong to this account; if they
// changed meanwhile, Riot is asked again, and if they now belong to someone else the set is restored once more.
// With renew, the account site is first asked to sign in again (its sign-in address always goes through Riot's
// sign-in), which renews the saved sign-in the way a visit to Riot's site does.
async function probe(acc, { renew = false } = {}) {
  // The latest cookie set first; if Riot rejects it, the one it replaced.
  for (const set of [acc.cookies, acc.prev].filter(Boolean)) {
    for (let attempt = 0; attempt < 3; attempt++) {
      await loadSession(set);
      if (renew) await fetch(SIGN_IN_PAGE, { credentials: "include", cache: "no-store" }).catch(() => {});
      try {
        const info = await fetchInfo();
        if (acc.sub && info.sub && acc.sub !== info.sub) throw Object.assign(new Error("account mismatch"), { mismatch: true });
        let now = pack(await getRiotCookies());
        if (ssidOf(now) !== ssidOf(set)) {
          // Renewed by Riot, or written over by an old request: ask whose they are (Riot may renew them again
          // while answering, so the cookies are read after the answer).
          const again = await fetchInfo().catch(() => null);
          if (!again || (acc.sub && again.sub !== acc.sub)) throw Object.assign(new Error("overwritten"), { mismatch: true });
          now = pack(await getRiotCookies());
        }
        applyInfo(acc, info);
        setCookies(acc, now);
        return;
      } catch (e) {
        if (e.mismatch && attempt < 2) continue;   // another session got in the way: restore and look again
        failInfo(acc, e);
        // A rejected set, or one that keeps turning out to be another account's: the older set may still work.
        if (!e.mismatch && e.status !== 401 && e.status !== 403) return;
        break;
      }
    }
  }
}

// The account that was signed in before SwapPass went through other accounts. Its own check may have renewed its
// session, so the saved copy is used when there is one: the cookies captured before can be out of date by now.
// Found by the sub cookie, or (when Riot set none) by the session cookie it had before.
function cookiesToReturnTo(accounts, original) {
  const ssid = ssidOf(original);
  const back = accounts.find((a) => a.sub && a.sub === subOf(original))
    || (ssid && accounts.find((a) => [a.cookies, a.prev].some((set) => set && ssidOf(set) === ssid)));
  return back ? back.cookies : original;
}

// Progress text is also [messageKey, ...args]. It is cleared with "" when done.
function progress(msg) {
  chrome.storage.session?.set({ progress: msg }).catch(() => {});
}

// ---------- Commands ----------
const handlers = {
  async status() {
    const cookies = await getRiotCookies();
    const { progress: p = "", lastSaved = null } = (await chrome.storage.session?.get(["progress", "lastSaved"])) || {};
    const accounts = await getAccounts();
    // Riot does not always set the sub cookie, so the signed-in account is also recognized by its session cookie.
    const ssid = ssidOf(cookies);
    const currentSub = !isLoggedIn(cookies) ? null
      : accounts.find((a) => a.cookies && ssidOf(a.cookies) === ssid)?.sub || subOf(cookies) || null;
    // Opening the popup while signed in to an unsaved account is one more chance to save it (see checkLogin).
    const unsaved = isLoggedIn(cookies) && !accounts.some((a) => a.sub && a.sub === currentSub);
    if (unsaved && !p) scheduleCheck(0);
    await forgetDeletedIfSignedOut();
    // Signed in to an account the user deleted: it is not saved by itself, so the popup offers to (see "Deleted accounts").
    const deleted = await getDeleted();
    const currentDeleted = unsaved && deleted.length > 0 && (!currentSub || deleted.includes(currentSub));
    return { accounts, currentSub, loggedIn: isLoggedIn(cookies), busy: !!p, progress: p, autoSave: await autoSaveOn(), lastSaved,
             currentDeleted, move: await getMove(), showCurrent: await showCurrentOn(), askReview: await reviewDue() };
  },

  // The popup has shown the account that was just saved.
  async seenSaved() {
    await chrome.storage.session?.remove(["lastSaved", "newSaved"]).catch(() => {});
    await updateIcon();
    return {};
  },

  async setAutoSave({ on }) {
    await chrome.storage.local.set({ autoSave: !!on });
    if (on) scheduleCheck(0);
    return {};
  },

  async setShowCurrent({ on }) {
    await chrome.storage.local.set({ showCurrent: !!on });
    await updateIcon();
    return {};
  },

  // Asking for a store review (see "Asking for a review"): the user's answer.
  async review({ answer }) {
    const { review = {} } = await chrome.storage.local.get("review");
    // "Later" twice is taken as no: the question is asked at most twice.
    await chrome.storage.local.set({ review: answer === "later" && !review.later ? { later: Date.now() } : { done: true } });
    return {};
  },

  // The keyboard shortcut "switch back": the account the browser was on before the last switch.
  async switchBack() {
    const { prevAccount } = await chrome.storage.local.get("prevAccount");
    const acc = prevAccount && (await getAccounts()).find((a) => a.id === prevAccount);
    if (!acc) return { msg: ["msgNoPrevious"] };
    return handlers.switch({ id: acc.id });
  },

  async save({ memo }) {
    const cookies = await getRiotCookies();
    if (!isLoggedIn(cookies)) return { msg: ["msgNotLoggedIn"] };
    const accounts = await getAccounts();
    let info = null;
    try { info = await fetchInfo(); } catch {}
    const sub = info?.sub || subOf(cookies);
    let acc = sub && accounts.find((a) => a.sub === sub);
    const isNew = !acc;
    if (isNew) { acc = { id: crypto.randomUUID(), name: "", sub }; accounts.push(acc); }
    if (memo) acc.name = memo;
    setCookies(acc, pack(await getRiotCookies()));
    if (info) applyInfo(acc, info);
    await saveAccounts(accounts);
    await forgetDeleted();
    const label = info?.riotId || acc.name || { k: "accountFallback" };
    return { msg: [isNew ? "msgSaved" : "msgRefreshed", label] };
  },

  async switch({ id, page, again = false }) {
    const accounts = await getAccounts();
    const target = accounts.find((a) => a.id === id);
    if (!target) return { msg: ["msgNotFound"] };
    let from = null;   // the saved account the browser was on
    progress(["guideSwitching", labelOf(target)]);   // also shown on the switching page
    try {
      await parkRiotTabs();   // nothing of this session still on its way while it is saved and replaced
      await refreshCurrent(accounts);
      const before = pack(await getRiotCookies());
      from = isLoggedIn(before) ? accounts.find((a) => a.cookies && ssidOf(a.cookies) === ssidOf(before)) : null;
      await probe(target); // switch + refresh details
      // A sign-in Riot refused leaves the browser where it was, not on a session that no longer works.
      if (!target.info?.ok) await loadSession(cookiesToReturnTo(accounts, before));
      await saveAccounts(accounts);
      await reloadRiotTabs(page);
    } finally {
      progress("");
    }
    if (target.info?.ok && !again && !page) {   // not during a move: Riot's own pages take over
      verifySwitch(target);
      // The shortcut "switch back" goes to the account before this one; each switch counts toward asking for a review.
      if (from && from.id !== target.id) await chrome.storage.local.set({ prevAccount: from.id });
      await countUse("switches");
    }
    // A plain switch to an account whose sign-in Riot no longer accepts goes straight to signing in to it again.
    if (!target.info?.ok && !page && !again && ["expired", "signedOut"].includes(target.info?.error)) return handlers.reloginStart({ id });
    const label = target.info?.riotId || target.name || { k: "accountFallback" };
    return { msg: target.info?.ok ? ["msgSwitched", label]
      : ["msgSwitchFailed", label, { k: target.info.error === "expired" ? "errExpired" : "errFailed" }] };
  },

  async scanAll() {
    const accounts = await getAccounts();
    await parkRiotTabs();
    await refreshCurrent(accounts);
    const original = pack(await getRiotCookies());
    try {
      for (let i = 0; i < accounts.length; i++) {
        progress(["progressScan", i + 1, accounts.length]);
        await probe(accounts[i], { renew: true });
      }
    } finally {
      await loadSession(cookiesToReturnTo(accounts, original));
      progress("");
      await returnRiotTabs();
    }
    await saveAccounts(accounts);
    const linked = accounts.filter((a) => a.info?.ok && a.info.xbox);
    const failed = accounts.filter((a) => a.info && !a.info.ok).length;
    const msg = [linked.length ? ["msgXboxLinked", linked.map((a) => a.info.riotId).join(", ")] : ["msgNoXbox"]];
    if (failed) msg.push(["msgFailedCount", failed]);
    return { msg }; // the popup joins several messages with " · "
  },

  // Sign in again to a saved account Riot signed out: the sign-in page opens with its username filled in (hint.js),
  // and once it is saved the browser goes back to the account it was on (checkLogin).
  async reloginStart({ id }) {
    const accounts = await getAccounts();
    const acc = accounts.find((a) => a.id === id);
    if (!acc) return { msg: ["msgNotFound"] };
    const cookies = await getRiotCookies();
    const cur = isLoggedIn(cookies) ? accounts.find((a) => a.cookies && ssidOf(a.cookies) === ssidOf(cookies)) : null;
    await chrome.storage.local.set({ relogin: { id, username: acc.loginName || "", back: cur && cur.id !== id ? cur.id : null, at: Date.now() } });
    await parkRiotTabs();
    await refreshCurrent(accounts);
    await saveAccounts(accounts);
    await clearRiotCookies();
    await reloadRiotTabs();
    return { msg: [acc.loginName ? "reloginPage" : "reloginPagePick", labelOf(acc)] };
  },

  async newLogin() {
    const accounts = await getAccounts();
    await parkRiotTabs();
    await refreshCurrent(accounts);
    await saveAccounts(accounts);
    await clearRiotCookies();
    await reloadRiotTabs();
    return { msg: ["msgNewLogin"] };
  },

  // ---- Moving the Game Pass link (see "Moving the link" below) ----
  // One choice in the popup moves the link: unlink from the account that has it, link to `to`.
  async moveTo({ to }) {
    const accounts = await getAccounts();
    if (!accounts.some((a) => a.id === to)) return { msg: ["msgNotFound"] };
    const linked = accounts.find((a) => a.info?.ok !== false && a.info?.xbox && a.id !== to);
    const base = { from: linked?.id, fromLabel: linked && labelOf(linked), to };
    if (!linked) return startLink(base, to);
    // Signed in as the account that has the link, the Riot tab opens the account page, where guide.js unlinks.
    await setMove({ ...base, step: "unlinking", label: labelOf(linked) });
    const r = await handlers.switch({ id: linked.id, page: UNLINK_START });
    if (r.msg[0] !== "msgSwitched") { await setMove(null); return r; }
    return {};
  },

  // guide.js asks before it sends the unlink, so only one Riot tab sends it.
  async moveClaim() {
    const move = await getMove();
    if (move?.step !== "unlinking" || move.claimed) return { go: false };
    await setMove({ ...move, claimed: true });
    return { go: true };
  },

  // guide.js asks before it opens the Xbox link address, so it is opened once (not again on the way back).
  async moveOpenLink() {
    const move = await getMove();
    if (move?.step !== "link" || move.opened) return { go: false };
    await setMove({ ...move, opened: true });
    return { go: true, url: LINK_PAGE };
  },

  // The unlink request was refused: the guide points at the (-) button instead.
  async moveManual() {
    const move = await getMove();
    if (move?.step === "unlinking") await setMove({ ...move, step: "unlink" });
    return {};
  },

  // Opens the Xbox link address again (the user cancelled at Microsoft, or it failed).
  async moveRetry() {
    const move = await getMove();
    return move?.to ? startLink(move, move.to) : {};
  },

  async moveStart() {
    const going = await getMove();
    if (going) {   // already under way: bring the guide back (in the link step it opens the link address again)
      if (going.step === "link") await setMove({ ...going, opened: false });
      await reloadRiotTabs(going.step === "link" ? LINK_START : ACCOUNT_PAGE);
      return {};
    }
    const accounts = await getAccounts();
    const linked = accounts.find((a) => a.info?.ok !== false && a.info?.xbox);
    if (!linked) {
      await setMove({ step: "pick" });
      await reloadRiotTabs();
      return {};
    }
    await setMove({ step: "unlink", from: linked.id, label: labelOf(linked) });
    const r = await handlers.switch({ id: linked.id });
    if (r.msg[0] !== "msgSwitched") { await setMove(null); return r; }
    return {};
  },

  async moveTargets() {
    const move = await getMove();
    const accounts = await getAccounts();
    return { targets: accounts.filter((a) => a.id !== move?.from && a.info?.ok !== false)
      .map((a) => ({ id: a.id, label: labelOf(a), note: a.name || "" })) };
  },

  async movePick({ id }) {
    const accounts = await getAccounts();
    const target = accounts.find((a) => a.id === id);
    if (!target) return { msg: ["msgNotFound"] };
    const move = (await getMove()) || {};
    return startLink(move, target.id);
  },

  // Called by guide.js while a step waits for the user: asks Riot whether the link is gone or there.
  async moveCheck() {
    const move = await getMove();
    if (!move || !["unlinking", "unlink", "link"].includes(move.step)) return { move };
    let info;
    try { info = await fetchInfo(); } catch { return { move }; }
    const accounts = await getAccounts();
    const acc = info.sub && accounts.find((a) => a.sub === info.sub);
    if (acc) { applyInfo(acc, info); await saveAccounts(accounts); }
    if ((move.step === "unlink" || move.step === "unlinking") && !info.xbox) {
      // Riot ends the sign-ins the account the link was taken from had, but not at once: the browser is still signed
      // in right after the unlink. So SwapPass stays on that account a few seconds, renews its sign-in and keeps the
      // new one. Only if Riot refuses that is the row marked "signed out", with a way to sign in again.
      const from = accounts.find((a) => a.id === move.from);
      if (from) {
        await setMove({ ...move, step: "keeping" });
        const kept = await keepSignedIn(from);
        if (!kept) from.info = { ...(from.info || {}), ok: false, error: "signedOut", xbox: false, checked: Date.now() };
        await saveAccounts(accounts);
        move.kept = kept;
      }
      // Unlinked by hand: go on to the account chosen in the popup, or let the user pick one.
      if (move.to) { await startLink(move, move.to); return { move: await getMove() }; }
      await setMove({ ...move, step: "pick" });
    }
    if (move.step === "link" && info.xbox) {
      await setMove({ ...move, step: "done", label: info.riotId || move.label });
      await countUse("moves");
    }
    return { move: await getMove() };
  },

  async moveStop() {
    await setMove(null);
    return {};
  },

  // Pinned accounts stay at the top of the popup's list (account.pinned, kept with the account like its note).
  async pin({ id, on }) {
    const accounts = await getAccounts();
    const acc = accounts.find((a) => a.id === id);
    if (acc) {
      if (on) acc.pinned = true; else delete acc.pinned;
      await saveAccounts(accounts);
    }
    return {};
  },

  async rename({ id, memo }) {
    const accounts = await getAccounts();
    const acc = accounts.find((a) => a.id === id);
    if (acc) { acc.name = memo; await saveAccounts(accounts); }
    return {};
  },

  async remove({ id, label }) {
    const all = await getAccounts();
    const accounts = all.filter((a) => a.id !== id);
    await rememberDeleted(all.find((a) => a.id === id), accounts);
    await saveAccounts(accounts);
    return { msg: ["deleted", label || { k: "accountFallback" }] };
  },
};

// A few seconds after a switch, Riot is asked once more who is signed in. A request of the previous account that was
// still on its way can land after the switch and put the browser back on that account; then the switch is done
// again, once. Any other command in between cancels the check.
let lastSwitch = null;
function verifySwitch(acc) {
  const mark = lastSwitch = { id: acc.id };
  setTimeout(() => { queue = queue.then(async () => {
    if (lastSwitch !== mark) return;
    lastSwitch = null;
    const info = await fetchInfo().catch(() => null);
    if (!info?.sub || info.sub === acc.sub) return;
    working++;
    try { await handlers.switch({ id: acc.id, again: true }); } finally { working--; }
  }).catch(() => {}); }, 5000);
}

// Commands run one at a time so they never overlap.
let queue = Promise.resolve();
// Greater than zero while the extension itself is changing cookies (switch, check all, save). Cookie changes in that time are not treated as a sign-in.
let working = 0;
// Commands that put other cookies in the browser.
const SESSION_CHANGES = new Set(["switch", "switchBack", "scanAll", "save", "moveStart", "movePick", "moveTo", "moveRetry"]);
const SIGNS_OUT = new Set(["newLogin", "reloginStart"]);   // leave the browser signed out for a sign-in
// Runs one command from the popup, a page script or a keyboard shortcut.
function dispatch(req) {
  const reads = req.type === "status" || req.type === "seenSaved";   // these never change cookies
  const run = async () => {
    if (!reads) { working++; lastSwitch = null; }
    let r;
    try { r = await handlers[req.type](req); }
    catch (e) { r = { msg: ["msgError", e.message] }; }
    finally { if (!reads) working--; }
    // SwapPass changed the session itself: the next look must not take that for a sign-in. "Add account" leaves the
    // browser signed out, so the sign-in that follows is a fresh one.
    if (SIGNS_OUT.has(req.type)) { await setLastSub(""); await forgetDeletedIfSignedOut(); }
    else if (SESSION_CHANGES.has(req.type)) await forgetLastSub();
    // A result goes to the page the user is on. onPage tells the popup whether that worked; if not, it shows the text itself.
    if (r?.msg) { r.kind = kindOf(r.msg); r.onPage = await notify(r.msg, r.kind, true); }
    return r;
  };
  return reads ? run() : (queue = queue.then(run, run));
}
chrome.runtime.onMessage.addListener((req, _sender, sendResponse) => {
  dispatch(req).then(sendResponse);
  return true;
});

// ---------- Keyboard shortcuts ----------
// manifest.json "commands": one opens the popup (Chrome does that itself), "switch-back" goes back to the account
// before the last switch. Pressing a shortcut lets the extension reach the active tab, so its result shows there.
chrome.commands?.onCommand.addListener((name) => { if (name === "switch-back") dispatch({ type: "switchBack" }); });

// ---------- Save automatically on sign-in ----------
// When the browser becomes signed in to an account that is not saved yet, save it and say so with a notice on the
// page (see announce); an account deleted during this sign-in is left alone (see "Deleted accounts"). When the user
// signs in again to an account that is already saved, its cookies are updated and the page says so too. Cookies that
// Riot renews while the user stays signed in are updated silently.
// The popup switch turns this off (storage.local autoSave, on by default).
//
// A sign-in is noticed in three ways, because none of them is reliable alone: a session cookie being set,
// a Riot page finishing loading, and the popup being opened. Each one only schedules checkLogin().
const autoSaveOn = async () => (await chrome.storage.local.get("autoSave")).autoSave !== false;

let lastSeen = null;   // session cookie value that was already handled, so the same sign-in is not checked twice

// The account the browser was on at the last look, kept for the browser session (storage.session lastSub):
// "" after the browser was seen signed out, missing when it is not known (the browser just started, or SwapPass
// itself changed the session). A saved account that shows up after "" or after another account is a fresh sign-in.
const getLastSub = async () => (await chrome.storage.session?.get("lastSub").catch(() => null))?.lastSub;
const setLastSub = (sub) => chrome.storage.session?.set({ lastSub: sub }).catch(() => {});
const forgetLastSub = () => chrome.storage.session?.remove("lastSub").catch(() => {});
const isFreshSignIn = (prev, sub) => prev !== undefined && prev !== sub;

// ---------- Deleted accounts ----------
// Deleting an account does not sign the browser out of it, so without more the next look at the sign-in would save it
// again as a new account. Therefore the Riot account id (sub) of a deleted account the browser may still be signed in
// to is kept in storage.local "deleted" (so that it outlasts the browser), and checkLogin leaves that account alone.
// It is forgotten as soon as the browser is signed out of Riot, because the next sign-in is a new one, or when the
// user saves the current account. Switching accounts does not count: the cookies only change hands, and a late request
// can still bring the deleted account's session back.
const getDeleted = async () => (await chrome.storage.local.get("deleted")).deleted || [];
const forgetDeleted = () => chrome.storage.local.remove("deleted");
// Not while SwapPass itself goes through the accounts: the browser has no session for moments then.
async function forgetDeletedIfSignedOut() {
  if (working || !(await getDeleted()).length) return;
  if (!isLoggedIn(await getRiotCookies()) && !working) await forgetDeleted();
}
// left: the accounts that stay saved. If the session is one of theirs, the browser is not on the deleted account.
async function rememberDeleted(acc, left) {
  const ssid = ssidOf(await getRiotCookies());
  if (!acc || !ssid || left.some((a) => a.cookies && ssidOf(a.cookies) === ssid)) return;
  // An account saved while Riot did not answer has no id yet
  const sub = acc.sub || (acc.cookies && ssidOf(acc.cookies) === ssid && (await fetchInfo().catch(() => null))?.sub);
  const deleted = await getDeleted();
  if (sub && !deleted.includes(sub)) await chrome.storage.local.set({ deleted: [...deleted, sub] });
}

async function checkLogin(attempt = 0) {
  if (working) return;
  await forgetDeletedIfSignedOut();
  if (!(await autoSaveOn())) return;
  const cookies = await getRiotCookies();
  if (!isLoggedIn(cookies)) { await setLastSub(""); return; }
  const accounts = await getAccounts();
  // The same session as a saved account (its other cookies may have been renewed): keep them with it.
  const ssid = ssidOf(cookies);
  let acc = accounts.find((a) => a.cookies && ssidOf(a.cookies) === ssid);
  if (acc) {
    setCookies(acc, pack(cookies));
    await saveAccounts(accounts);
    const prev = await getLastSub();
    await setLastSub(acc.sub);
    if (isFreshSignIn(prev, acc.sub)) await announce(acc, false);
    return;
  }
  if (ssid === lastSeen) return;
  working++;
  try {
    // A session cookie SwapPass has not seen: ask Riot whose it is. The sub cookie is not proof, because a request
    // of the account the browser was on before a switch can land afterwards and write its own session cookie next to
    // the other account's sub cookie; saving that under the sub cookie's account broke that account.
    let info = null;
    try { info = await fetchInfo(); } catch {}
    const id = info?.sub;
    if (!id) {
      // Not identifiable yet (the sign-in may still be finishing): look again a few times, then give up.
      if (attempt < 3) scheduleCheck(4000, attempt + 1);
      return;
    }
    const fresh = pack(await getRiotCookies());
    lastSeen = ssidOf(fresh);
    const { typedName } = await chrome.storage.local.get("typedName");
    acc = accounts.find((a) => a.sub === id);
    const isNew = !acc;
    if (isNew && (await getDeleted()).includes(id)) { await setLastSub(id); return; }   // the user deleted it
    if (isNew) { acc = { id: crypto.randomUUID(), name: "", sub: id }; accounts.push(acc); }
    setCookies(acc, fresh);
    if (info) applyInfo(acc, info);
    // The username this sign-in was sent with (hint.js), for filling in a later sign-in again
    if (typedName && Date.now() - typedName.at < 10 * 60 * 1000) { acc.loginName = typedName.value; chrome.storage.local.remove("typedName"); }
    await saveAccounts(accounts);
    const prev = await getLastSub();
    await setLastSub(id);
    if (await finishRelogin(acc)) return;
    if (isNew || isFreshSignIn(prev, id)) await announce(acc, isNew);
  } finally {
    working--;
  }
}

// A sign-in SwapPass asked for (reloginStart) is saved: go back to the account the browser was on and say both.
async function finishRelogin(acc) {
  const { relogin } = await chrome.storage.local.get("relogin");
  if (!relogin || relogin.id !== acc.id || Date.now() - relogin.at > 15 * 60 * 1000) return false;
  await chrome.storage.local.remove("relogin");
  const accounts = await getAccounts();
  const back = relogin.back && accounts.find((a) => a.id === relogin.back);
  if (back) await handlers.switch({ id: back.id, again: true });
  await notify(back ? ["msgReloginDone", labelOf(acc), labelOf(back)] : ["msgSignInSaved", labelOf(acc)]);
  return true;
}

// Tells the user that a sign-in was saved: a notice on the page they are on and a mark on the row the next time
// the popup opens. A new account also gets a badge on the toolbar icon, which stays until the popup is opened.
async function announce(acc, isNew = true) {
  await chrome.storage.session?.set({ lastSaved: { id: acc.id, at: Date.now() }, ...(isNew ? { newSaved: true } : {}) }).catch(() => {});
  if (isNew) await updateIcon();
  const label = acc.info?.riotId || acc.name || { k: "accountFallback" };
  const saved = [isNew ? "msgSaved" : "msgSignInSaved", label];
  const temporary = acc.cookies.some((c) => c.name === "ssid" && (c.session || !c.expirationDate));
  await notify(temporary ? [saved, ["sessTemp"]] : saved, temporary ? "warn" : "ok");
}

// ---------- Moving the link ----------
// Moving Game Pass to another account takes two steps on Riot's account site, and the popup starts both with one
// choice ("move it to B"):
//   1. unlink: sign in to the account that has the link; guide.js on Riot's account page then sends the request the
//      (-) button under Connected Accounts sends (DELETE /api/links/v1/federated-identities/xbox with the page's csrf
//      token). Riot accepts it only from its own page, not from the extension, which is why the page script sends it.
//      If that request stops working (Riot changed it), guide.js points at the (-) button instead.
//   2. link: sign in to the account that should get it and open Riot's account page; guide.js then opens Riot's Xbox
//      link address from there, as Riot's own "connect" button does (opened straight from the extension it is
//      refused, because the account site sets up its own session when its page loads). It passes through
//      Microsoft's sign-in, which goes by on its own when the browser is still signed in to Microsoft and has agreed
//      before; otherwise the user signs in there once.
// Whether a step is done is always read back from Riot's account details. guide.js shows each step on the page.
// The state is storage.local "move" (content scripts cannot read storage.session):
//   { step: "unlinking" | "unlink" | "pick" | "link" | "done", from, to, label, fromLabel, claimed, opened, at }.
// It lapses after MOVE_TTL.
const LINK_PAGE = "https://account.riotgames.com/api/links/v1/redirects/xbox";
// The account page SwapPass opens for a step carries a mark, so only that page acts on it: a Riot page that was open
// from before the switch (and is about to be reloaded) must not send the unlink or open the link address.
// A query, not a hash: a tab already on the account page would take a new hash without reloading.
const UNLINK_START = ACCOUNT_PAGE + "?swappass=unlink";
const LINK_START = ACCOUNT_PAGE + "?swappass=link";

// After the unlink: renew the sign-in of the account it was taken from (twice, a few seconds apart) and keep the
// renewed cookies if Riot still says it is that account. Returns whether it is still signed in.
async function keepSignedIn(acc) {
  for (const wait of [0, 3000]) {
    await new Promise((r) => setTimeout(r, wait));
    await fetch(SIGN_IN_PAGE, { credentials: "include", cache: "no-store" }).catch(() => {});
    let info = null;
    try { info = await fetchInfo(); } catch {}
    if (!info || info.sub !== acc.sub) return false;
    applyInfo(acc, info);
    setCookies(acc, pack(await getRiotCookies()));
  }
  return true;
}

// Signs in to `to` and opens Riot's account page, where guide.js goes on to the Xbox link address.
async function startLink(move, to) {
  const accounts = await getAccounts();
  const target = accounts.find((a) => a.id === to);
  if (!target) { await setMove(null); return { msg: ["msgNotFound"] }; }
  await setMove({ ...move, step: "link", to, label: labelOf(target), opened: false });
  const r = await handlers.switch({ id: to, page: LINK_START });
  if (r.msg[0] !== "msgSwitched") { await setMove({ ...move, step: "pick" }); return r; }
  return {};
}
const MOVE_TTL = 30 * 60 * 1000;
const labelOf = (a) => a.info?.riotId || a.name || { k: "accountFallback" };
async function getMove() {
  const { move = null } = await chrome.storage.local.get("move");
  return move && Date.now() - move.at < MOVE_TTL ? move : null;
}
const setMove = (move) => (move ? chrome.storage.local.set({ move: { ...move, at: Date.now() } }) : chrome.storage.local.remove("move"));

// ---------- Notices ----------
// A result worth telling the user is stored as storage.local "notice", and notice.js shows it as a bubble on the
// page. Riot pages have that script already. On any other site it is put into the active tab, which the browser
// allows after the user has opened the popup there (activeTab). Browser pages such as the new tab page take no
// script: then notify() answers false and the popup shows the text itself. Text is [key, ...args] as above.
const WARN = new Set(["msgError", "msgNotLoggedIn", "msgNotFound", "msgSwitchFailed"]);
const kindOf = (msg) => (WARN.has(Array.isArray(msg[0]) ? msg[0][0] : msg[0]) ? "warn" : "ok");
async function notify(msg, kind = "ok", popup = false) {
  // While the Game Pass link moves, the guide on Riot's page is the one voice: no bubble on top of it.
  if (await getMove()) return false;
  await chrome.storage.local.set({ notice: { msg, kind, popup, at: Date.now(), n: crypto.randomUUID() } }).catch(() => {});
  try {
    const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    if (!tab?.id) return false;
    await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ["notice.js"] });   // does nothing if it is already there
    return true;
  } catch { return false; }
}

// ---------- Keeping saved sign-ins fresh ----------
// Riot ends a sign-in that is not used for a while, and every saved account other than the one in use sits unused.
// So every few hours, while no Riot page is open, SwapPass renews each saved account that has not been renewed for
// that long (as "check all" does, without a notice) and then puts the browser back on the account it was on.
const FRESH_ALARM = "keepFresh";
const FRESH_MS = 6 * 3600 * 1000;
chrome.alarms?.get(FRESH_ALARM).then((a) => { if (!a) chrome.alarms.create(FRESH_ALARM, { delayInMinutes: 5, periodInMinutes: FRESH_MS / 60000 }); }).catch(() => {});
chrome.alarms?.onAlarm.addListener((a) => { if (a.name === FRESH_ALARM) queue = queue.then(keepFresh, keepFresh); });

async function keepFresh() {
  if (working || (await getMove())) return;
  const accounts = await getAccounts();
  const due = accounts.filter((a) => a.cookies && !["expired", "signedOut"].includes(a.info?.error) && Date.now() - (a.updated || 0) > FRESH_MS - 600000);
  if (!due.length || (await riotTabs({ withParked: true })).length) return;   // not while the user is on a Riot page
  working++;
  try {
    await refreshCurrent(accounts);
    const original = pack(await getRiotCookies());
    try {
      for (const acc of due) {
        if ((await riotTabs()).length) break;   // a Riot page was opened meanwhile: stop and give it its account back
        await probe(acc, { renew: true });
      }
    } finally {
      await loadSession(cookiesToReturnTo(accounts, original));
    }
    await saveAccounts(accounts);
  } finally {
    working--;
  }
}

// ---------- Toolbar icon ----------
// The icon tells, without opening the popup, who is signed in and whether a saved account needs a new sign-in.
// Its tooltip names the signed-in account and how many saved sign-ins have ended. Its badge shows one thing, the
// first that applies:
//   "+1"  an account was just saved by a sign-in (until the popup is opened, see announce and seenSaved),
//   "!"   a saved sign-in has ended or ends within a day (keepFresh and "check all" find those),
//   "Al"  the first letters of the signed-in account's Riot ID, when there is more than one saved account to tell
//         apart (the popup switch turns this off: storage.local showCurrent, on by default).
const showCurrentOn = async () => (await chrome.storage.local.get("showCurrent")).showCurrent !== false;
const SOON_MS = 864e5;
function needsAttention(a) {
  if (a.info?.ok === false && ["expired", "signedOut"].includes(a.info.error)) return true;
  const c = a.cookies?.find((x) => x.name === "ssid");
  return !!c && !c.session && !!c.expirationDate && c.expirationDate * 1000 - Date.now() < SOON_MS;
}
// Two letters of a Latin name, one of any other (a Korean or Japanese character fills the badge alone).
function initialsOf(a) {
  const name = (a.info?.riotId || a.name || "").replace(/#.*$/, "").trim();
  const chars = [...name];
  if (!chars.length) return "";
  return /^[\x20-\x7e]$/.test(chars[0]) ? chars.slice(0, 2).join("").replace(/^./, (c) => c.toUpperCase()) : chars[0];
}
const msgText = (key, ...args) => chrome.i18n?.getMessage(key, args.map(String)) || key;
async function updateIcon() {
  if (working) { scheduleIcon(1500); return; }   // the cookies change hands for moments then
  const accounts = await getAccounts();
  const cookies = await getRiotCookies();
  const current = isLoggedIn(cookies) ? accounts.find((a) => a.cookies && ssidOf(a.cookies) === ssidOf(cookies)) : null;
  const attention = accounts.filter(needsAttention).length;
  const { newSaved } = (await chrome.storage.session?.get("newSaved").catch(() => null)) || {};
  let text = "", color = "#5f6b76";
  if (newSaved) { text = "+1"; color = "#107c10"; }
  else if (attention) { text = "!"; color = "#c2410c"; }
  else if (current && accounts.length > 1 && (await showCurrentOn())) text = initialsOf(current);
  const lines = ["SwapPass", current ? msgText("currentIs", labelOf(current).k ? msgText("accountFallback") : labelOf(current)) : ""];
  if (attention) lines.push(msgText("iconAttention", attention));
  try {
    await chrome.action.setBadgeBackgroundColor({ color });
    await chrome.action.setBadgeText({ text });
    await chrome.action.setTitle?.({ title: lines.filter(Boolean).join("\n") });
  } catch {}
}
let iconTimer = null;
function scheduleIcon(delay = 300) {
  clearTimeout(iconTimer);
  iconTimer = setTimeout(() => updateIcon().catch(() => {}), delay);
}
chrome.storage.onChanged?.addListener((changes, area) => {
  if (area === "local" && (changes.accounts || changes.showCurrent)) scheduleIcon();
});
scheduleIcon(0);

// ---------- Asking for a review ----------
// Once SwapPass has been useful a few times (the link moved twice, or fifteen switches), the popup asks once for a
// store review; "later" asks again after two weeks, and then never. Counts are storage.local "usage".
const REVIEW_AFTER = { moves: 2, switches: 15 };
const REVIEW_AGAIN_MS = 14 * 864e5;
async function countUse(kind) {
  const { usage = {} } = await chrome.storage.local.get("usage");
  await chrome.storage.local.set({ usage: { ...usage, [kind]: (usage[kind] || 0) + 1 } });
}
async function reviewDue() {
  const { usage = {}, review = {} } = await chrome.storage.local.get(["usage", "review"]);
  if (review.done || (review.later && Date.now() - review.later < REVIEW_AGAIN_MS)) return false;
  return (usage.moves || 0) >= REVIEW_AFTER.moves || (usage.switches || 0) >= REVIEW_AFTER.switches;
}

let checkTimer = null;
function scheduleCheck(delay = 2000, attempt = 0) {
  clearTimeout(checkTimer);   // cookies change several times during sign-in, so look once after they settle
  checkTimer = setTimeout(() => { queue = queue.then(() => checkLogin(attempt), () => checkLogin(attempt)); }, delay);
}

chrome.cookies.onChanged.addListener(({ cookie, removed }) => {
  if (removed || working || !cookie.domain.endsWith(DOMAIN)) return;
  if (cookie.name === "ssid" || cookie.name === "sub") scheduleCheck();
});
chrome.cookies.onChanged.addListener(({ cookie }) => { if (cookie.name === "ssid" && cookie.domain.endsWith(DOMAIN)) scheduleIcon(); });

chrome.tabs.onUpdated.addListener((_id, change, tab) => {
  if (working || change.status !== "complete" || !tab.url) return;
  let host = "";
  try { host = new URL(tab.url).hostname; } catch {}
  if (host === DOMAIN || host.endsWith("." + DOMAIN)) scheduleCheck(1000);
});
