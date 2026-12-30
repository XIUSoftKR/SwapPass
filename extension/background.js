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

// Sign-ins of other companies that can be linked to a Riot account, by the names Riot gives them. The buttons on its
// sign-in page carry the same names. In the order SwapPass prefers them.
const SOCIAL = ["xbox", "google", "apple", "facebook", "playstation"];
// Details of an account that needs a new sign-in can be old: when a working account has the same Xbox profile by now,
// signing in with Xbox would end up there.
const xboxElsewhere = (acc, accounts) => accounts.some((a) => a.id !== acc.id && a.info?.ok !== false && a.info?.xbox
  && (!a.info.gamertag || !acc.info?.gamertag || a.info.gamertag === acc.info.gamertag));
const socialOf = (acc, accounts) => SOCIAL.find((x) => (x === "xbox" ? acc.info?.xbox && !xboxElsewhere(acc, accounts) : acc.info?.social?.includes(x))) || "";
const SOCIAL_NAMES = { xbox: "Xbox", google: "Google", apple: "Apple", facebook: "Facebook", playstation: "PlayStation" };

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
    social: Array.isArray(user.federated_identities) ? user.federated_identities.filter((x) => SOCIAL.includes(x)) : [],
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
    await dropOldUndo();
    const { theme = "system", reloginAuto = false, intro = false } = await chrome.storage.local.get(["theme", "reloginAuto", "intro"]);
    // Signed in to an account the user deleted: it is not saved by itself, so the popup offers to (see "Deleted accounts").
    const deleted = await getDeleted();
    const currentDeleted = unsaved && deleted.length > 0 && (!currentSub || deleted.includes(currentSub));
    return { accounts, currentSub, loggedIn: isLoggedIn(cookies), busy: !!p, progress: p, autoSave: await autoSaveOn(), lastSaved,
             currentDeleted, move: await getMove(), showCurrent: await showCurrentOn(), askReview: await reviewDue(),
             expiring: accounts.filter(isExpiring).map((a) => a.id), theme, reloginAuto: reloginAuto === true, intro: intro === true,
             ordered: await isOrdered(), back: moveBackTo(accounts, await getMoves()) };
  },

  // The first-use guide in the popup was skipped (see "First use").
  async introEnd() {
    await endIntro();
    return {};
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

  // The popup's colors: as the system, or always light or dark.
  async setTheme({ theme }) {
    if (["system", "light", "dark"].includes(theme)) await chrome.storage.local.set({ theme });
    return {};
  },

  // Whether the guide opens the old account's sign-in page by itself after a move (guide.js reads storage.local
  // reloginAuto). Off by default: the account is signed in to again when it is needed.
  async setReloginAuto({ on }) {
    await chrome.storage.local.set({ reloginAuto: !!on });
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
    if (info) { applyInfo(acc, info); await takeTypedName(acc); }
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
    if (!again) {   // a sign-in that was asked for and left
      await chrome.storage.local.remove("relogin");
      await chrome.storage.session?.remove("unsaved").catch(() => {});
    }
    progress(["guideSwitching", labelOf(target)]);   // also shown on the switching page
    try {
      await parkRiotTabs();   // nothing of this session still on its way while it is saved and replaced
      await refreshCurrent(accounts);
      const before = pack(await getRiotCookies());
      from = isLoggedIn(before) ? accounts.find((a) => a.cookies && ssidOf(a.cookies) === ssidOf(before)) : null;
      await probe(target); // switch + refresh details
      // A sign-in Riot refused leaves the browser where it was, not on a session that no longer works.
      if (!target.info?.ok) await loadSession(cookiesToReturnTo(accounts, before));
      else {   // for the order of the toolbar menu: the account just left comes first there
        const now = Date.now();
        if (from && from !== target) from.lastUsed = now - 1;
        target.lastUsed = now;
      }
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
    await renewWithProgress(accounts, accounts);
    await saveAccounts(accounts);
    const linked = accounts.filter((a) => a.info?.ok && a.info.xbox);
    const failed = accounts.filter((a) => a.info && !a.info.ok).length;
    const msg = [linked.length ? ["msgXboxLinked", linked.map((a) => a.info.riotId).join(", ")] : ["msgNoXbox"]];
    if (failed) msg.push(["msgFailedCount", failed]);
    return { msg }; // the popup joins several messages with " · "
  },

  // Finds the account Game Pass is linked to by signing in with Xbox: Riot then signs in to exactly that account, saved
  // here or not. The sign-in page opens, hint.js presses its Xbox button, and the user picks the Microsoft account.
  // finishRelogin takes it from there and puts the browser back on the account it was on.
  async xboxFind() {
    await signedOutFor({ find: true, method: "xbox", username: "" });
    return { msg: ["msgXboxFind"] };
  },

  // hint.js asks before it presses the button of a linked sign-in, so it is pressed once: not in a second Riot tab, and
  // not again when the user comes back from Google or Microsoft without signing in.
  async signInClaim() {
    const relogin = await getRelogin();
    if (!relogin?.method || relogin.pressed || pressed === relogin.at) return { go: false };
    pressed = relogin.at;
    await chrome.storage.local.set({ relogin: { ...relogin, pressed: true } });
    await chrome.storage.local.remove("typedName");   // this sign-in goes without a username
    return { go: true, method: relogin.method };
  },

  // The username for a sign-in page SwapPass did not open: that of the account the browser was signed in to until Riot
  // ended it. None after "add account".
  async signInName() {
    const accounts = await getAccounts();
    const ssid = ssidOf(await getRiotCookies());
    let acc = ssid && accounts.find((a) => a.cookies && ssidOf(a.cookies) === ssid);
    if (!acc) {
      const last = await getLastSub();
      const sub = last || (last === "" && (await chrome.storage.session?.get("dropped").catch(() => null))?.dropped);
      acc = last === undefined ? accounts.filter((a) => a.lastUsed).sort((x, y) => y.lastUsed - x.lastUsed)[0]
        : sub && accounts.find((a) => a.sub === sub);
    }
    return { username: acc?.loginName || "" };
  },

  // Renews only the saved sign-ins that end soon (status "expiring").
  async renewExpiring() {
    const accounts = await getAccounts();
    const due = accounts.filter(isExpiring);
    if (!due.length) return { renewed: 0, failed: 0 };
    await renewWithProgress(accounts, due);
    await saveAccounts(accounts);
    const renewed = due.filter((a) => a.info?.ok).length, failed = due.length - renewed;
    const msg = [...(renewed ? [["msgRenewed", renewed]] : []), ...(failed ? [["msgFailedCount", failed]] : [])];
    return { renewed, failed, msg };
  },

  // Sign in again to a saved account Riot signed out: the sign-in page opens with its username filled in, or goes on to
  // Google, Xbox or another sign-in linked to the account (hint.js), and once it is saved the browser goes back to the
  // account it was on (checkLogin).
  async reloginStart({ id }) {
    const accounts = await getAccounts();
    const acc = accounts.find((a) => a.id === id);
    if (!acc) return { msg: ["msgNotFound"] };
    const method = socialOf(acc, accounts);
    await signedOutFor({ id, label: labelOf(acc), username: acc.loginName || "", method });
    if (method) return { msg: ["reloginSocial", labelOf(acc), SOCIAL_NAMES[method]] };
    return { msg: [acc.loginName ? "reloginPage" : "reloginPagePick", labelOf(acc)] };
  },

  async newLogin() {
    await signedOutFor(null);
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
    // Already under way: bring the guide back. The browser may be on another account by now, so each step signs in to
    // its own account again; the link step opens the link address again, and an unlink that got stuck is sent again.
    if (going?.step === "link") return startLink(going, going.to);
    if (going?.step === "unlinking" || going?.step === "unlink") {
      await setMove({ ...going, claimed: false });
      const r = await handlers.switch({ id: going.from, page: going.step === "unlinking" ? UNLINK_START : ACCOUNT_PAGE });
      if (r.msg[0] !== "msgSwitched") { await setMove(null); return r; }
      return {};
    }
    if (going?.step === "keeping") {
      const { move } = await handlers.moveCheck();
      if (move?.step === "pick") await reloadRiotTabs();
      return {};
    }
    if (going) { await reloadRiotTabs(); return {}; }
    const accounts = await getAccounts();
    const linked = accounts.find((a) => a.info?.ok !== false && a.info?.xbox);
    if (!linked) {
      await setMove({ step: "pick" });
      await reloadRiotTabs();
      return {};
    }
    await setMove({ step: "unlink", from: linked.id, fromLabel: labelOf(linked), label: labelOf(linked) });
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
    if (!move || !["unlinking", "unlink", "keeping", "link"].includes(move.step)) return { move };
    let info = null;
    try { info = await fetchInfo(); } catch {}
    if (!info && move.step !== "keeping") return { move };
    const accounts = await getAccounts();
    const acc = info?.sub && accounts.find((a) => a.sub === info.sub);
    if (acc) { applyInfo(acc, info); await saveAccounts(accounts); }
    // The answer is about the account the browser is on. If the user went to another one meanwhile, it says nothing
    // about this step.
    const here = !!acc && acc.id === (move.step === "link" ? move.to : move.from);
    // "keeping" is only seen here when the worker was stopped in the middle of it: it is taken up again.
    if (move.step === "keeping" || (move.step !== "link" && here && !info.xbox)) {
      // Riot ends the sign-ins the account the link was taken from had, but not at once: the browser is still signed
      // in right after the unlink. So SwapPass stays on that account a few seconds, renews its sign-in and keeps the
      // new one. Only if Riot refuses that is the row marked "signed out", with a way to sign in again.
      const from = accounts.find((a) => a.id === move.from);
      if (from) {
        await setMove({ ...move, step: "keeping" });
        if (info && !here) from.info = { ...(from.info || {}), xbox: false };   // on another account: nothing to renew
        else {
          move.kept = await keepSignedIn(from);
          if (!move.kept) from.info = { ...(from.info || {}), ok: false, error: "signedOut", xbox: false, checked: Date.now() };
        }
        await saveAccounts(accounts);
      }
      // Unlinked by hand: go on to the account chosen in the popup, or let the user pick one.
      if (move.to) { await startLink(move, move.to); return { move: await getMove() }; }
      await setMove({ ...move, step: "pick" });
    }
    if (move.step === "link" && here && info.xbox) {
      await setMove({ ...move, step: "done", label: info.riotId || move.label });
      await endIntro();
      await countUse("moves");
      await recordMove(accounts.find((a) => a.id === move.from), move, info);
    }
    return { move: await getMove() };
  },

  async moveStop() {
    await setMove(null);
    return {};
  },

  // The last step of a move: sign in again to the account Riot signed out. The guide may be open in several Riot tabs
  // and the popup asks too, so only the first answer opens the sign-in page.
  async moveRelogin() {
    const move = await getMove();
    if (move?.step !== "done" || !move.from) return { skipped: true };
    await setMove(null);
    return handlers.reloginStart({ id: move.from });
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

  // The order the user put the accounts in. Accounts the list does not name keep their order after it. Until the first
  // time (storage.local "ordered") the popup sorts the list by itself.
  async reorder({ ids }) {
    if (!Array.isArray(ids)) return {};
    const accounts = await getAccounts();
    await chrome.storage.local.set({ ordered: true });
    await saveAccounts(inOrder(accounts, ids.map((id) => accounts.find((a) => a.id === id))));
    return {};
  },

  // ---- Past moves of the link (see "Past moves") ----
  async history() {
    return { items: await getMoves() };
  },
  async historyClear() {
    await chrome.storage.local.remove("moves");
    return {};
  },

  // ---- Notes as a file (see "Notes as a file") ----
  async exportNotes() {
    const accounts = (await getAccounts()).filter((a) => a.sub).map((a) =>
      ({ sub: a.sub, name: a.name || "", pinned: !!a.pinned, riotId: a.info?.riotId || null }));
    return { data: { app: "SwapPass", kind: "notes", version: 1, at: Date.now(), ordered: await isOrdered(), accounts } };
  },
  async importNotes({ data }) {
    if (!isNotes(data)) return { error: "format" };
    const accounts = await getAccounts();
    const found = [];
    for (const n of data.accounts) {
      const acc = accounts.find((a) => a.sub === n.sub);
      if (!acc) continue;
      acc.name = n.name;
      if (n.pinned) acc.pinned = true; else delete acc.pinned;
      found.push(acc);
    }
    if (found.length && data.ordered === true) await chrome.storage.local.set({ ordered: true });
    if (found.length) await saveAccounts(inOrder(accounts, found));
    return { applied: found.length, skipped: data.accounts.length - found.length };
  },

  async rename({ id, memo }) {
    const accounts = await getAccounts();
    const acc = accounts.find((a) => a.id === id);
    if (acc) { acc.name = memo; await saveAccounts(accounts); }
    return {};
  },

  async remove({ id, label }) {
    const all = await getAccounts();
    const index = all.findIndex((a) => a.id === id);
    const accounts = all.filter((a) => a.id !== id);
    const sub = await rememberDeleted(all[index], accounts);
    await saveAccounts(accounts);
    const undo = index >= 0 && await keepUndo({ acc: all[index], index, sub });
    return { msg: ["deleted", label || { k: "accountFallback" }], ...(undo ? { undo } : {}) };
  },

  // Puts the account that was just deleted back where it was (see "Undoing a delete").
  async undoRemove() {
    const undo = await getUndo();
    await dropUndo();
    if (!undo) return { ok: false };
    const { acc, index, sub } = undo;
    let accounts = await getAccounts();
    // Saved again meanwhile: the newer sign-in goes with the note, pin and place it had.
    const newer = accounts.find((a) => a.id === acc.id || (acc.sub && a.sub === acc.sub));
    if (newer) {
      Object.assign(acc, { cookies: newer.cookies, prev: newer.prev, info: newer.info, updated: newer.updated });
      accounts = accounts.filter((a) => a !== newer);
    }
    accounts.splice(index, 0, acc);
    await saveAccounts(accounts);
    const deleted = await getDeleted();
    const left = deleted.filter((x) => x !== sub && x !== acc.sub);
    if (left.length) await chrome.storage.local.set({ deleted: left }); else if (deleted.length) await forgetDeleted();
    return { ok: true };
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
const SESSION_CHANGES = new Set(["switch", "switchBack", "scanAll", "renewExpiring", "save", "moveStart", "movePick", "moveTo", "moveRetry"]);
const SIGNS_OUT = new Set(["newLogin", "reloginStart", "moveRelogin", "xboxFind"]);   // leave the browser signed out for a sign-in
// The last card of a finished move waits for an answer, and results are not shown while a move is there (notify). Going
// on with one of these is an answer too: later.
const LEAVES_MOVE = new Set(["switch", "switchBack", "scanAll", "renewExpiring", "save", "newLogin", "reloginStart", "xboxFind"]);
async function leaveDoneMove() {
  if ((await getMove())?.step === "done") await setMove(null);
}
const READS = new Set(["status", "seenSaved", "history", "exportNotes", "signInClaim", "signInName"]);   // never change cookies, so they do not wait
// Runs one command from the popup, a page script, a keyboard shortcut or the toolbar menu.
function dispatch(req) {
  const reads = READS.has(req.type);
  const run = async () => {
    if (!reads) { working++; lastSwitch = null; }
    let r;
    try {
      if (LEAVES_MOVE.has(req.type)) await leaveDoneMove();
      r = await handlers[req.type](req);
    }
    catch (e) { r = { msg: ["msgError", e.message] }; }
    finally { if (!reads) working--; }
    // SwapPass changed the session itself: the next look must not take that for a sign-in. "Add account" leaves the
    // browser signed out, so the sign-in that follows is a fresh one.
    if (SIGNS_OUT.has(req.type) && !r?.skipped) { await setLastSub(""); await forgetDeletedIfSignedOut(); }
    else if (SESSION_CHANGES.has(req.type)) await forgetLastSub();
    // A result goes to the page the user is on. onPage tells the popup whether that worked; if not, it shows the text
    // itself. A delete that can be undone is always shown in the popup, where the button to undo it is.
    if (r?.msg && !r.undo) { r.kind = kindOf(r.msg); r.onPage = await notify(r.msg, r.kind, true); }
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
// Returns the id that is remembered.
async function rememberDeleted(acc, left) {
  const ssid = ssidOf(await getRiotCookies());
  if (!acc || !ssid || left.some((a) => a.cookies && ssidOf(a.cookies) === ssid)) return;
  // An account saved while Riot did not answer has no id yet
  const sub = acc.sub || (acc.cookies && ssidOf(acc.cookies) === ssid && (await fetchInfo().catch(() => null))?.sub);
  const deleted = await getDeleted();
  if (sub && !deleted.includes(sub)) await chrome.storage.local.set({ deleted: [...deleted, sub] });
  return sub || undefined;
}

// ---------- Undoing a delete ----------
// The account deleted last is kept whole for ten seconds, in storage.session "undo" (memory only, so its cookies never
// stay on the disk), and undoRemove puts it back. It is dropped when the time is up; if the browser stopped this
// worker before that, at its next start or when the popup opens.
const UNDO_MS = 10000;
async function getUndo() {
  const { undo } = (await chrome.storage.session?.get("undo").catch(() => null)) || {};
  return undo && Date.now() - undo.at < UNDO_MS ? undo : null;
}
const dropUndo = async () => { await chrome.storage.session?.remove("undo").catch(() => {}); };
async function dropOldUndo() {
  if (!(await getUndo())) await dropUndo();
}
let undoTimer = null;
function scheduleUndoEnd(delay) {
  clearTimeout(undoTimer);
  undoTimer = setTimeout(dropUndo, delay);
}
// Returns false when it cannot be kept (then the popup offers no undo).
async function keepUndo(undo) {
  if (!chrome.storage.session) return false;
  try { await chrome.storage.session.set({ undo: { ...undo, at: Date.now() } }); } catch { return false; }
  scheduleUndoEnd(UNDO_MS);
  return true;
}
getUndo().then((undo) => (undo ? scheduleUndoEnd(Math.max(0, undo.at + UNDO_MS - Date.now())) : dropUndo()));

// ---------- First use ----------
// A new install starts with a guide in the popup: save an account, save a second one, move Game Pass. It is there while
// storage.local "intro" is true, and ends with the first finished move or when it is skipped. An update never starts it.
const endIntro = () => chrome.storage.local.remove("intro");
chrome.runtime.onInstalled?.addListener(async ({ reason }) => {
  if (reason === "install" && !(await getAccounts()).length) await chrome.storage.local.set({ intro: true });
});

// ---------- Order of the accounts ----------
// `first` in its order (without gaps and repeats), then the others in the order they had.
function inOrder(accounts, first) {
  const named = [...new Set(first.filter(Boolean))];
  return [...named, ...accounts.filter((a) => !named.includes(a))];
}
const isOrdered = async () => (await chrome.storage.local.get("ordered")).ordered === true;

// ---------- Notes as a file ----------
// Notes, pins and the order can be saved to a file and read back, for example on another computer. The file
// never has a sign-in in it, so it only fits accounts that are saved here already, told by their Riot account id.
// A file that is not exactly of this form is refused as a whole.
function isNotes(d) {
  if (!d || d.app !== "SwapPass" || d.kind !== "notes" || d.version !== 1 || !Array.isArray(d.accounts)) return false;
  return d.accounts.every((n) => n && typeof n === "object" && typeof n.sub === "string" && n.sub
      && typeof n.name === "string" && n.name.length <= 500 && typeof n.pinned === "boolean")
    && new Set(d.accounts.map((n) => n.sub)).size === d.accounts.length;
}

async function checkLogin(attempt = 0) {
  if (working) return;
  await forgetDeletedIfSignedOut();
  await getTypedName();   // drops an old one, also when nothing is saved by itself
  const auto = await autoSaveOn();
  if (!auto && !(await getRelogin())) return;   // a sign-in SwapPass asked for is always followed up
  const cookies = await getRiotCookies();
  if (!isLoggedIn(cookies)) {
    const prev = await getLastSub();
    if (prev) await chrome.storage.session?.set({ dropped: prev }).catch(() => {});   // see signInName
    await setLastSub("");
    return;
  }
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
    acc = accounts.find((a) => a.sub === id);
    const isNew = !acc;
    if (isNew && (await getDeleted()).includes(id)) { await setLastSub(id); return; }   // the user deleted it
    if (isNew) acc = { id: crypto.randomUUID(), name: "", sub: id };
    if (isNew && !auto) { await setLastSub(id); acc.info = info; await finishRelogin(acc); return; }   // told, not saved
    if (isNew) accounts.push(acc);
    setCookies(acc, fresh);
    if (info) applyInfo(acc, info);
    await takeTypedName(acc);
    await saveAccounts(accounts);
    const prev = await getLastSub();
    await setLastSub(id);
    if (await finishRelogin(acc)) return;
    if (isNew || isFreshSignIn(prev, id)) await announce(acc, isNew);
  } finally {
    working--;
  }
}

// The username a sign-in was sent with (hint.js, storage.local "typedName"). It waits ten minutes at most for the
// account to be saved.
async function getTypedName() {
  const { typedName } = await chrome.storage.local.get("typedName");
  if (typedName && Date.now() - typedName.at < 10 * 60 * 1000) return typedName.value;
  if (typedName) await chrome.storage.local.remove("typedName");
  return "";
}
// Keeps it with the account, to show it in full and to fill in a later sign-in again.
async function takeTypedName(acc) {
  const name = await getTypedName();
  if (!name) return;
  if (fitsMask(name, acc.info?.username)) acc.loginName = name;
  await chrome.storage.local.remove("typedName");
}

// Riot gives a username only in part ("Jo******56"). A typed one is kept only if it can be that one: the user may have
// typed one account's name and then signed in to another with Google or Xbox.
function fitsMask(name, mask) {
  if (!mask) return false;
  const [a, b] = [[...name.toLowerCase()], [...mask.toLowerCase()]];
  return a.length === b.length && b.every((c, i) => c === "*" || c === a[i]);
}

// ---------- A sign-in SwapPass asked for ----------
// storage.local "relogin", read by hint.js: { id, label, username, method, back, at, pressed } for signing in again to
// a saved account (reloginStart), or { find: true, method: "xbox", ... } for finding the linked one (xboxFind).
const RELOGIN_TTL = 15 * 60 * 1000;
let pressed = null;   // the `at` of the last one whose button was given out (signInClaim)
async function getRelogin() {
  const { relogin } = await chrome.storage.local.get("relogin");
  return relogin && Date.now() - relogin.at < RELOGIN_TTL ? relogin : null;
}
// Keeps the current session, leaves the browser signed out and opens Riot's sign-in page for `relogin` (null: none).
async function signedOutFor(relogin) {
  const accounts = await getAccounts();
  const cookies = await getRiotCookies();
  const cur = isLoggedIn(cookies) ? accounts.find((a) => a.cookies && ssidOf(a.cookies) === ssidOf(cookies)) : null;
  if (relogin) await chrome.storage.local.set({ relogin: { ...relogin, back: cur && cur.id !== relogin.id ? cur.id : null, at: Date.now() } });
  else await chrome.storage.local.remove("relogin");
  await chrome.storage.session?.remove(["dropped", "unsaved"]).catch(() => {});
  await parkRiotTabs();
  await refreshCurrent(accounts);
  await saveAccounts(accounts);
  // Looking for the linked account must not cost a sign-in that is not saved here (automatic saving is off, or the
  // account was deleted): it is kept in memory (storage.session "unsaved") and put back by finishRelogin.
  const now = await getRiotCookies();
  if (relogin?.find && !cur && isLoggedIn(now)) await chrome.storage.session?.set({ unsaved: { cookies: pack(now), deleted: await getDeleted() } }).catch(() => {});
  await clearRiotCookies();
  await reloadRiotTabs();
}

// The sign-in SwapPass asked for is there: go back to the account the browser was on and say both.
async function finishRelogin(acc) {
  const relogin = await getRelogin();
  if (!relogin || (!relogin.find && relogin.id !== acc.id)) return false;
  await chrome.storage.local.remove("relogin");
  const { unsaved } = (await chrome.storage.session?.get("unsaved").catch(() => null)) || {};
  await chrome.storage.session?.remove("unsaved").catch(() => {});
  if (relogin.find && !acc.info?.xbox) return false;   // signed in some other way
  const accounts = await getAccounts();
  if (relogin.find) {
    // One Xbox profile is linked to one Riot account at most, so the others no longer have this one.
    for (const a of accounts) if (a.id !== acc.id && a.info?.xbox && (!a.info.gamertag || a.info.gamertag === acc.info.gamertag)) a.info = { ...a.info, xbox: false };
    await saveAccounts(accounts);
  }
  const back = relogin.back && relogin.back !== acc.id && accounts.find((a) => a.id === relogin.back);
  if (back) {
    await handlers.switch({ id: back.id, again: true });
    await setLastSub(back.sub);   // going back is not a sign-in: the next look must not announce it
  } else if (relogin.find && unsaved && subOf(unsaved.cookies) !== acc.sub) {
    await parkRiotTabs();
    if (unsaved.deleted.length) await chrome.storage.local.set({ deleted: unsaved.deleted });
    await loadSession(unsaved.cookies);
    await forgetLastSub();
    await reloadRiotTabs();
  }
  if (relogin.find) { await notify(["msgXboxFound", labelOf(acc)]); return true; }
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

// ---------- Past moves ----------
// Each finished move is kept in storage.local "moves", newest first: { at, from, to } with the names as they were
// then (from is null when no account had the link).
const MOVES_KEPT = 50;
const getMoves = async () => (await chrome.storage.local.get("moves")).moves || [];
const nameOf = (label) => (label?.k ? msgText(label.k) : label) || null;
async function recordMove(from, move, info) {
  const item = { at: Date.now(), from: nameOf(from ? labelOf(from) : move.fromLabel), to: nameOf(info.riotId || move.label) };
  await chrome.storage.local.set({ moves: [item, ...(await getMoves())].slice(0, MOVES_KEPT) });
}
// The account the link was on before the one that has it now, so that the popup can offer to move it back: its id, or null
// if the last move is not the one that led here, or that account is gone or needs a new sign-in first.
function moveBackTo(accounts, [last]) {
  const linked = accounts.find((a) => a.info?.ok !== false && a.info?.xbox);
  if (!last?.from || !linked || nameOf(labelOf(linked)) !== last.to) return null;
  return accounts.find((a) => a !== linked && a.info?.ok && nameOf(labelOf(a)) === last.from)?.id || null;
}

// ---------- Notices ----------
// A result worth telling the user is stored as storage.local "notice", and notice.js shows it as a bubble on the
// page. Riot pages have that script already. On any other site it is put into the active tab, which the browser
// allows after the user has opened the popup there (activeTab). Browser pages such as the new tab page take no
// script: then notify() answers false and the popup shows the text itself. Text is [key, ...args] as above.
const WARN = new Set(["msgError", "msgNotLoggedIn", "msgNotFound", "msgSwitchFailed", "msgFailedCount"]);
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
// Accounts whose sign-in ends within three days are also listed in the popup, which renews just those on request.
const hasEnded = (a) => a.info?.ok === false && ["expired", "signedOut"].includes(a.info.error);
function endsWithin(a, ms) {
  const c = a.cookies?.find((x) => x.name === "ssid");
  return !!c && !c.session && !!c.expirationDate && c.expirationDate * 1000 - Date.now() < ms;
}
const EXPIRING_MS = 3 * 864e5;
const isExpiring = (a) => !hasEnded(a) && endsWithin(a, EXPIRING_MS);

// Goes through `due` (some of `accounts`) renewing each, then puts the browser back on the account it was on.
// before(i) runs ahead of each account and can answer false to stop there.
async function renewEach(accounts, due, before) {
  await refreshCurrent(accounts);
  const original = pack(await getRiotCookies());
  try {
    for (let i = 0; i < due.length; i++) {
      if ((await before(i)) === false) break;
      await probe(due[i], { renew: true });
    }
  } finally {
    await loadSession(cookiesToReturnTo(accounts, original));
  }
}
// The same on the user's request: open Riot tabs wait on the switching page and the popup shows how far it is.
async function renewWithProgress(accounts, due) {
  await parkRiotTabs();
  try {
    await renewEach(accounts, due, (i) => progress(["progressScan", i + 1, due.length]));
  } finally {
    progress("");
    await returnRiotTabs();
  }
}

const FRESH_ALARM = "keepFresh";
const FRESH_MS = 6 * 3600 * 1000;
chrome.alarms?.get(FRESH_ALARM).then((a) => { if (!a) chrome.alarms.create(FRESH_ALARM, { delayInMinutes: 5, periodInMinutes: FRESH_MS / 60000 }); }).catch(() => {});
chrome.alarms?.onAlarm.addListener((a) => { if (a.name === FRESH_ALARM) queue = queue.then(keepFresh, keepFresh); });

async function keepFresh() {
  if (working || (await getMove())) return;
  const accounts = await getAccounts();
  const due = accounts.filter((a) => a.cookies && !hasEnded(a) && Date.now() - (a.updated || 0) > FRESH_MS - 600000);
  if (!due.length || (await riotTabs({ withParked: true })).length) return;   // not while the user is on a Riot page
  working++;
  try {
    // A Riot page was opened meanwhile: stop and give it its account back
    await renewEach(accounts, due, async () => !(await riotTabs()).length);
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
//   "!"   a saved sign-in has ended or ends within a day (keepFresh and "check all" find those). Not for the account
//         Game Pass was moved away from: that one is expected, and is signed in to again when it is needed,
//   "Al"  the first letters of the signed-in account's Riot ID, when there is more than one saved account to tell
//         apart (the popup switch turns this off: storage.local showCurrent, on by default).
const showCurrentOn = async () => (await chrome.storage.local.get("showCurrent")).showCurrent !== false;
const SOON_MS = 864e5;
const needsAttention = (a) => (hasEnded(a) ? a.info.error !== "signedOut" : endsWithin(a, SOON_MS));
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
  iconTimer = setTimeout(() => { updateIcon().catch(() => {}); updateMenu(); }, delay);
}
chrome.storage.onChanged?.addListener((changes, area) => {
  if (area === "local" && (changes.accounts || changes.showCurrent)) scheduleIcon();
});
scheduleIcon(0);

// ---------- Toolbar menu ----------
// A right click on the icon offers up to five other saved accounts to switch to, the last used first (account
// lastUsed). It is made again whenever the icon is, one after the other, so two rebuilds never add an item twice.
// An item's id carries the account's id, so a click works after the browser has stopped and started this worker.
const MENU_MAX = 5, MENU_ID = "switch:";
let menuQueue = Promise.resolve(), menuShown = null;
function updateMenu() {
  return (menuQueue = menuQueue.then(buildMenu).catch(() => { menuShown = null; }));
}
async function buildMenu() {
  if (!chrome.contextMenus || working) return;   // the icon comes back to it when the work is done
  const accounts = await getAccounts();
  const ssid = ssidOf(await getRiotCookies());
  const items = accounts.filter((a) => a.cookies && !hasEnded(a) && !(ssid && ssidOf(a.cookies) === ssid))
    .sort((a, b) => (b.lastUsed || 0) - (a.lastUsed || 0)).slice(0, MENU_MAX)
    .map((a) => ({ id: MENU_ID + a.id, title: msgText("rowSwitch", nameOf(labelOf(a))).replace(/&/g, "&&"), contexts: ["action"] }));
  const key = JSON.stringify(items);
  if (key === menuShown) return;
  await chrome.contextMenus.removeAll();
  for (const item of items) await new Promise((done) => chrome.contextMenus.create(item, () => { void chrome.runtime.lastError; done(); }));
  menuShown = key;
}
chrome.contextMenus?.onClicked.addListener(({ menuItemId }) => {
  const id = String(menuItemId);
  if (id.startsWith(MENU_ID)) dispatch({ type: "switch", id: id.slice(MENU_ID.length) });
});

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
