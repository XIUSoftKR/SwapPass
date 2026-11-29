// SwapPass background service worker.
// All work happens here so that switching and "check all" keep running after the popup closes.
// Cookies are kept in chrome.storage.local (this device only) and are never sent anywhere else.
// User-facing text is not built here. Handlers return [messageKey, ...args] and the popup localizes it (popup.js tr()).
// An argument of the form { k: messageKey } is replaced by the message for that key.

const DOMAIN = "riotgames.com";
const ACCOUNT_PAGE = "https://account.riotgames.com/";
const API = "https://account.riotgames.com/api";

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

async function clearRiotCookies() {
  const cs = await getRiotCookies();
  await Promise.all(cs.map((c) =>
    chrome.cookies.remove({ url: cookieUrl(c), name: c.name, storeId: c.storeId }).catch(() => {})));
}

async function restoreCookies(list) {
  const now = Date.now() / 1000;
  for (const c of list) {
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
  acc.info = { ...(acc.info || {}), ok: false, error: e.status === 401 || e.status === 403 ? "expired" : "failed", checked: Date.now() };
}

// If the current browser session belongs to a saved account, refresh its saved cookies.
async function refreshCurrent(accounts) {
  const cookies = await getRiotCookies();
  const sub = subOf(cookies);
  if (!sub || !isLoggedIn(cookies)) return;
  const acc = accounts.find((a) => a.sub === sub);
  if (acc) setCookies(acc, pack(cookies));
}

async function reloadRiotTabs() {
  const tabs = await chrome.tabs.query({ url: "*://*.riotgames.com/*" });
  if (tabs.length) {
    for (const t of tabs) chrome.tabs.update(t.id, { url: ACCOUNT_PAGE });
    chrome.tabs.update(tabs[0].id, { active: true });
  } else {
    chrome.tabs.create({ url: ACCOUNT_PAGE });
  }
}

// Loads one account session, checks its details and stores the refreshed cookies.
async function probe(acc) {
  // The latest cookie set first; if Riot rejects it, the one it replaced.
  for (const set of [acc.cookies, acc.prev].filter(Boolean)) {
    await loadSession(set);
    try {
      const info = await fetchInfo();
      if (acc.sub && info.sub && acc.sub !== info.sub) throw new Error("account mismatch");
      applyInfo(acc, info);
      setCookies(acc, pack(await getRiotCookies()));
      return;
    } catch (e) {
      failInfo(acc, e);
      if (e.status !== 401 && e.status !== 403) return;   // not a rejected session: the older set would not help
    }
  }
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
    const currentSub = isLoggedIn(cookies) ? subOf(cookies) : null;
    // Opening the popup while signed in to an unsaved account is one more chance to save it (see checkLogin).
    if (isLoggedIn(cookies) && !p && !accounts.some((a) => a.sub && a.sub === currentSub)) scheduleCheck(0);
    return { accounts, currentSub, loggedIn: isLoggedIn(cookies), busy: !!p, progress: p, autoSave: await autoSaveOn(), lastSaved };
  },

  // The popup has shown the account that was just saved.
  async seenSaved() {
    await chrome.storage.session?.remove("lastSaved").catch(() => {});
    try { await chrome.action.setBadgeText({ text: "" }); } catch {}
    return {};
  },

  async setAutoSave({ on }) {
    await chrome.storage.local.set({ autoSave: !!on });
    if (on) scheduleCheck(0);
    return {};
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
    const label = info?.riotId || acc.name || { k: "accountFallback" };
    return { msg: [isNew ? "msgSaved" : "msgRefreshed", label] };
  },

  async switch({ id }) {
    const accounts = await getAccounts();
    await refreshCurrent(accounts);
    const target = accounts.find((a) => a.id === id);
    if (!target) return { msg: ["msgNotFound"] };
    await probe(target); // switch + refresh details
    await saveAccounts(accounts);
    await reloadRiotTabs();
    const label = target.info?.riotId || target.name || { k: "accountFallback" };
    return { msg: target.info?.ok ? ["msgSwitched", label]
      : ["msgSwitchFailed", label, { k: target.info.error === "expired" ? "errExpired" : "errFailed" }] };
  },

  async scanAll() {
    const accounts = await getAccounts();
    await refreshCurrent(accounts);
    const original = pack(await getRiotCookies());
    try {
      for (let i = 0; i < accounts.length; i++) {
        progress(["progressScan", i + 1, accounts.length]);
        await probe(accounts[i]);
      }
    } finally {
      // Back to the account that was signed in. Its check above may have renewed its session, so use the
      // saved copy when there is one: the cookies captured before the scan can be out of date by now.
      const back = accounts.find((a) => a.sub && a.sub === subOf(original));
      await loadSession(back ? back.cookies : original);
      progress("");
    }
    await saveAccounts(accounts);
    const linked = accounts.filter((a) => a.info?.ok && a.info.xbox);
    const failed = accounts.filter((a) => a.info && !a.info.ok).length;
    const msg = [linked.length ? ["msgXboxLinked", linked.map((a) => a.info.riotId).join(", ")] : ["msgNoXbox"]];
    if (failed) msg.push(["msgFailedCount", failed]);
    return { msg }; // the popup joins several messages with " · "
  },

  async newLogin() {
    const accounts = await getAccounts();
    await refreshCurrent(accounts);
    await saveAccounts(accounts);
    await clearRiotCookies();
    await reloadRiotTabs();
    return { msg: ["msgNewLogin"] };
  },

  async rename({ id, memo }) {
    const accounts = await getAccounts();
    const acc = accounts.find((a) => a.id === id);
    if (acc) { acc.name = memo; await saveAccounts(accounts); }
    return {};
  },

  async remove({ id, label }) {
    const accounts = (await getAccounts()).filter((a) => a.id !== id);
    await saveAccounts(accounts);
    return { msg: ["deleted", label || { k: "accountFallback" }] };
  },
};

// Commands run one at a time so they never overlap.
let queue = Promise.resolve();
// Greater than zero while the extension itself is changing cookies (switch, check all, save). Cookie changes in that time are not treated as a sign-in.
let working = 0;
const SESSION_CHANGES = new Set(["switch", "scanAll", "save"]);   // commands that put other cookies in the browser
chrome.runtime.onMessage.addListener((req, _sender, sendResponse) => {
  const reads = req.type === "status" || req.type === "seenSaved";   // these never change cookies
  const run = async () => {
    if (!reads) working++;
    let r;
    try { r = await handlers[req.type](req); }
    catch (e) { r = { msg: ["msgError", e.message] }; }
    finally { if (!reads) working--; }
    // SwapPass changed the session itself: the next look must not take that for a sign-in. "Add account" leaves the
    // browser signed out, so the sign-in that follows is a fresh one.
    if (req.type === "newLogin") await setLastSub("");
    else if (SESSION_CHANGES.has(req.type)) await forgetLastSub();
    // A result goes to the page the user is on. onPage tells the popup whether that worked; if not, it shows the text itself.
    if (r?.msg) { r.kind = kindOf(r.msg); r.onPage = await notify(r.msg, r.kind, true); }
    return r;
  };
  const p = reads ? run() : (queue = queue.then(run, run));
  p.then(sendResponse);
  return true;
});

// ---------- Save automatically on sign-in ----------
// When the browser becomes signed in to an account that is not saved yet, save it and say so with a notice on the
// page (see announce). When the user signs in again to an account that is already saved, its cookies are updated and
// the page says so too. Cookies that Riot renews while the user stays signed in are updated silently.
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

async function checkLogin(attempt = 0) {
  if (working || !(await autoSaveOn())) return;
  const cookies = await getRiotCookies();
  if (!isLoggedIn(cookies)) { await setLastSub(""); return; }
  const accounts = await getAccounts();
  const cookieSub = subOf(cookies);
  let acc = cookieSub && accounts.find((a) => a.sub === cookieSub);
  if (acc) {
    setCookies(acc, pack(cookies));
    await saveAccounts(accounts);
    const prev = await getLastSub();
    await setLastSub(acc.sub);
    if (isFreshSignIn(prev, acc.sub)) await announce(acc, false);
    return;
  }
  if (ssidOf(cookies) === lastSeen) return;
  working++;
  try {
    // Ask Riot who this is. The cookie alone does not always say, and the details are shown on the saved account.
    let info = null;
    try { info = await fetchInfo(); } catch {}
    const id = info?.sub || cookieSub;
    if (!id) {
      // Not identifiable yet (the sign-in may still be finishing): look again a few times, then give up.
      if (attempt < 3) scheduleCheck(4000, attempt + 1);
      return;
    }
    const fresh = pack(await getRiotCookies());
    lastSeen = ssidOf(fresh);
    acc = accounts.find((a) => a.sub === id);
    const isNew = !acc;
    if (isNew) { acc = { id: crypto.randomUUID(), name: "", sub: id }; accounts.push(acc); }
    setCookies(acc, fresh);
    if (info) applyInfo(acc, info);
    await saveAccounts(accounts);
    const prev = await getLastSub();
    await setLastSub(id);
    if (isNew || isFreshSignIn(prev, id)) await announce(acc, isNew);
  } finally {
    working--;
  }
}

// Tells the user that a sign-in was saved: a notice on the page they are on and a mark on the row the next time
// the popup opens. A new account also gets a badge on the toolbar icon, which stays until the popup is opened.
async function announce(acc, isNew = true) {
  await chrome.storage.session?.set({ lastSaved: { id: acc.id, at: Date.now() } }).catch(() => {});
  if (isNew) {
    try {
      await chrome.action.setBadgeBackgroundColor({ color: "#2b5bc4" });
      await chrome.action.setBadgeText({ text: "+1" });
    } catch {}
  }
  const label = acc.info?.riotId || acc.name || { k: "accountFallback" };
  const saved = [isNew ? "msgSaved" : "msgSignInSaved", label];
  const temporary = acc.cookies.some((c) => c.name === "ssid" && (c.session || !c.expirationDate));
  await notify(temporary ? [saved, ["sessTemp"]] : saved, temporary ? "warn" : "ok");
}

// ---------- Notices ----------
// A result worth telling the user is stored as storage.local "notice", and notice.js shows it as a bubble on the
// page. Riot pages have that script already. On any other site it is put into the active tab, which the browser
// allows after the user has opened the popup there (activeTab). Browser pages such as the new tab page take no
// script: then notify() answers false and the popup shows the text itself. Text is [key, ...args] as above.
const WARN = new Set(["msgError", "msgNotLoggedIn", "msgNotFound", "msgSwitchFailed"]);
const kindOf = (msg) => (WARN.has(Array.isArray(msg[0]) ? msg[0][0] : msg[0]) ? "warn" : "ok");
async function notify(msg, kind = "ok", popup = false) {
  await chrome.storage.local.set({ notice: { msg, kind, popup, at: Date.now(), n: crypto.randomUUID() } }).catch(() => {});
  try {
    const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    if (!tab?.id) return false;
    await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ["notice.js"] });   // does nothing if it is already there
    return true;
  } catch { return false; }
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

chrome.tabs.onUpdated.addListener((_id, change, tab) => {
  if (working || change.status !== "complete" || !tab.url) return;
  let host = "";
  try { host = new URL(tab.url).hostname; } catch {}
  if (host === DOMAIN || host.endsWith("." + DOMAIN)) scheduleCheck(1000);
});
