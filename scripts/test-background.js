#!/usr/bin/env node
// Runs extension/background.js against a small fake of the chrome APIs and of Riot's account endpoint.
// It checks the logic that cannot be seen by reading the popup: saving on sign-in, and what "check all"
// leaves in the browser. It does not talk to Riot, so it cannot prove how Riot's real sign-in behaves.
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const assert = require("assert");

const SOURCE = fs.readFileSync(path.join(__dirname, "..", "extension", "background.js"), "utf8");

// One fake browser: a cookie jar, extension storage, and a Riot that knows which session belongs to whom.
function browser({ sessions, rotate = false, activeTab = null, unlinkWorks = true, tabs = [] }) {
  let lateWrite = null;   // a cookie that an old request writes back on the next account call (see setLateWrite)
  const jar = new Map();                       // "domain|name" -> cookie
  const local = {}, session = {};
  const listeners = { cookies: [], tabs: [], message: [], installed: [] };
  const opened = [];
  const injected = [];                         // tabs that were given notice.js
  const badge = { text: "", title: "" };
  const commands = [];
  let serial = 0;
  const key = (c) => `${c.domain}|${c.name}`;
  const put = (c, notify = true) => {
    jar.set(key(c), c);
    if (notify) listeners.cookies.forEach((f) => f({ cookie: c, removed: false }));
  };
  const changed = [];   // storage.onChanged listeners
  const menu = { items: [], duplicates: 0, clicked: [] };   // the toolbar menu; it outlives the worker
  const store = (bag, area) => ({
    get: async (k) => (typeof k === "string" ? { [k]: bag[k] } : Array.isArray(k) ? Object.fromEntries(k.filter((x) => x in bag).map((x) => [x, bag[x]])) : { ...bag }),
    set: async (v) => {
      Object.assign(bag, JSON.parse(JSON.stringify(v)));
      const changes = Object.fromEntries(Object.keys(v).map((k) => [k, { newValue: bag[k] }]));
      changed.forEach((f) => f(changes, area));
    },
    remove: async (k) => { for (const x of [k].flat()) delete bag[x]; },
  });
  const chrome = {
    cookies: {
      getAll: async () => [...jar.values()].map((c) => ({ ...c })),
      remove: async ({ url, name }) => { for (const [k, c] of jar) if (c.name === name && url.includes(c.domain.replace(/^\./, ""))) jar.delete(k); },
      set: async (d) => put({ name: d.name, value: d.value, domain: d.domain || new URL(d.url).hostname, path: d.path || "/",
                              secure: !!d.secure, httpOnly: !!d.httpOnly, sameSite: d.sameSite, hostOnly: !d.domain,
                              session: !d.expirationDate, expirationDate: d.expirationDate }),
      onChanged: { addListener: (f) => listeners.cookies.push(f) },
    },
    storage: { local: store(local, "local"), session: store(session, "session"), onChanged: { addListener: (f) => changed.push(f) } },
    contextMenus: {
      removeAll: async () => { await null; menu.items.length = 0; },
      create: (item, done) => {
        if (menu.items.some((x) => x.id === item.id)) menu.duplicates++; else menu.items.push(item);
        setImmediate(done);
      },
      onClicked: { addListener: (f) => menu.clicked.push(f) },
    },
    commands: { onCommand: { addListener: (f) => commands.push(f) } },
    i18n: { getMessage: (key, args = []) => [key, ...args].join(":") },
    tabs: {
      query: async (q) => (q?.active ? (activeTab ? [activeTab] : []) : tabs.map((t) => ({ ...t }))),
      create: (t) => { opened.push(t.url); },
      update: async (id, { url }) => { const t = tabs.find((x) => x.id === id); if (t && url) { t.url = url; t.visited = [...(t.visited || []), url]; } },
      onUpdated: { addListener: (f) => listeners.tabs.push(f) },
    },
    scripting: {
      executeScript: async ({ target, files }) => {
        if (activeTab?.restricted) throw new Error("Cannot access a chrome:// URL");
        injected.push([target.tabId, ...files]);
      },
    },
    action: {
      openPopup: async () => { opened.push("popup"); },
      setBadgeText: async ({ text }) => { badge.text = text; },
      setBadgeBackgroundColor: async () => {},
      setTitle: async ({ title }) => { badge.title = title; },
    },
    runtime: {
      getURL: (p) => `chrome-extension://test/${p}`,
      onMessage: { addListener: (f) => listeners.message.push(f) },
      onInstalled: { addListener: (f) => listeners.installed.push(f) },
    },
  };
  // Riot: the ssid cookie decides who is signed in. With rotate, every answer issues a new ssid for that account.
  const unlinks = [];
  const fetches = [];
  const fetch = async (url, opts = {}) => {
    fetches.push(url);
    const ssid = [...jar.values()].find((c) => c.name === "ssid");
    const who = ssid && sessions[ssid.value];
    if (lateWrite) { const c = lateWrite; lateWrite = null; put(c, false); }   // the old request lands after the restore
    if (!who) return { ok: false, status: 401, json: async () => ({}), text: async () => "" };
    // The account page carries a csrf token; the unlink request must send it back.
    if (url === "https://account.riotgames.com/") return { ok: true, status: 200, text: async () => "<meta name='csrf-token' content='tok-1' />" };
    if (url.endsWith("/links/v1/federated-identities/xbox") && opts.method === "DELETE") {
      unlinks.push({ sub: who.sub, csrf: opts.headers?.["csrf-token"] });
      if (!unlinkWorks || opts.headers?.["csrf-token"] !== "tok-1") return { ok: false, status: 403, json: async () => ({}) };
      who.xbox = false;
      return { ok: true, status: 200, json: async () => ({}) };
    }
    if (rotate) {
      delete sessions[ssid.value];
      const value = `${who.sub}-s${++serial}`;
      sessions[value] = who;
      put({ ...ssid, value }, false);
    }
    if (url.includes("game-pass-status")) return { ok: true, status: 200, json: async () => ({ status: who.gamePass || null }) };
    return { ok: true, status: 200, json: async () => ({ sub: who.sub, username: who.username, alias: { game_name: who.name, tag_line: "T1" },
                                                           region: "KOR", federated_identities: [...(who.xbox ? ["xbox"] : []), ...(who.social || [])] }) };
  };
  // Timers run at once: the delays in background.js only wait for cookies to settle. Only the end of the time to
  // undo a delete waits for endUndo().
  const timers = [];
  let undoEnd = null;
  const start = () => vm.createContext({
    chrome, fetch, console, URL, crypto: { randomUUID: () => `id-${++serial}` },
    setTimeout: (f, ms) => { if (ms > 9000) { undoEnd = f; return null; } const t = setImmediate(f); timers.push(t); return t; },
    clearTimeout: (t) => clearImmediate(t),
  });
  let context = start();
  vm.runInContext(SOURCE, context);
  // The browser is closed and opened again: cookies and storage.local stay, everything else starts anew.
  // With keepSession only the worker stopped, not the browser.
  const restart = ({ keepSession = false } = {}) => {
    for (const list of Object.values(listeners)) list.length = 0;
    commands.length = 0;
    menu.clicked.length = 0;
    changed.length = 0;
    if (!keepSession) for (const k of Object.keys(session)) delete session[k];
    context = start();
    vm.runInContext(SOURCE, context);
  };
  const send = (req) => new Promise((resolve) => listeners.message.forEach((f) => f(req, null, resolve)));
  const settle = async () => { for (let i = 0; i < 40; i++) await new Promise((r) => setImmediate(r)); };
  const signIn = (value, { sub = true } = {}) => {
    const who = sessions[value];
    if (sub) put({ name: "sub", value: who.sub, domain: "auth.riotgames.com", path: "/", secure: true, httpOnly: true, hostOnly: true, session: true });
    put({ name: "ssid", value, domain: "auth.riotgames.com", path: "/", secure: true, httpOnly: true, hostOnly: true,
          session: false, expirationDate: Date.now() / 1000 + 86400 * 30 });
  };
  const ssid = () => [...jar.values()].find((c) => c.name === "ssid")?.value;
  // Signing out on Riot's site: the cookies go (background.js ignores removals), then the sign-in page loads.
  const signOut = () => { for (const [k, c] of jar) if (c.name === "ssid" || c.name === "sub") jar.delete(k); };
  const pageLoad = (url = "https://authenticate.riotgames.com/") => listeners.tabs.forEach((f) => f(1, { status: "complete" }, { url }));
  const setDevice = (value) => put({ name: "tdid", value, domain: ".riotgames.com", path: "/", secure: true, httpOnly: true, hostOnly: false, session: false, expirationDate: Date.now() / 1000 + 86400 * 365 }, false);
  const device = () => [...jar.values()].find((c) => c.name === "tdid")?.value;
  const setLateWrite = (value) => { lateWrite = { ...[...jar.values()].find((c) => c.name === "ssid"), value }; };
  const alarm = () => context.keepFresh().then(settle);
  const press = async (name) => { commands.forEach((f) => f(name)); await settle(); await settle(); };
  const setLocal = (v) => chrome.storage.local.set(v);
  const endUndo = async () => { undoEnd?.(); await settle(); };
  const clickMenu = async (id) => { menu.clicked.forEach((f) => f({ menuItemId: id })); await settle(); await settle(); };
  const rebuildMenu = (n) => { for (let i = 0; i < n; i++) { vm.runInContext("menuShown = null; updateMenu()", context); } return settle(); };
  const install = async (reason) => { listeners.installed.forEach((f) => f({ reason })); await settle(); };
  const noSession = () => { delete chrome.storage.session; };
  return { install, menu, endUndo, clickMenu, rebuildMenu, noSession, press, setLocal, local, session, badge, opened, injected, unlinks, fetches, tabs, alarm, restart, send, signOut, pageLoad, setLateWrite, setDevice, device, settle, signIn, ssid, sessions };
}

const A = { sub: "sub-a", username: "alpha", name: "Alpha", xbox: true, gamePass: "ACTIVE" };
const B = { sub: "sub-b", username: "bravo", name: "Bravo" };

const tests = {
  async "a sign-in saves a new account and leaves a notice and a badge"() {
    const b = browser({ sessions: { "a-1": A } });
    b.signIn("a-1");
    await b.settle();
    assert.strictEqual(b.local.accounts.length, 1);
    assert.strictEqual(b.local.accounts[0].info.riotId, "Alpha#T1");
    assert.deepStrictEqual(b.opened, []);
    assert.deepStrictEqual(b.local.notice.msg, ["msgSaved", "Alpha#T1"]);
    assert.strictEqual(b.local.notice.kind, "ok");
    assert.strictEqual(b.session.lastSaved.id, b.local.accounts[0].id);
    assert.strictEqual(b.badge.text, "+1");
    assert.strictEqual((await b.send({ type: "status" })).lastSaved.id, b.local.accounts[0].id);
    await b.send({ type: "seenSaved" });
    assert.strictEqual(b.badge.text, "");
    assert.strictEqual((await b.send({ type: "status" })).lastSaved, null);
  },
  async "a sign-in is saved even when there is no sub cookie"() {
    const b = browser({ sessions: { "a-1": A } });
    b.signIn("a-1", { sub: false });
    await b.settle();
    assert.strictEqual(b.local.accounts.length, 1);
    assert.strictEqual(b.local.accounts[0].sub, "sub-a");
    assert.strictEqual(b.badge.text, "+1");
  },
  async "opening the popup saves an unsaved sign-in that was missed"() {
    const b = browser({ sessions: { "a-1": A } });
    b.local.autoSave = false;
    b.signIn("a-1");
    await b.settle();
    assert.strictEqual(b.local.accounts, undefined);
    await b.send({ type: "setAutoSave", on: true });
    await b.send({ type: "status" });
    await b.settle();
    assert.strictEqual(b.local.accounts.length, 1);
  },
  async "an account that is already saved is refreshed silently"() {
    const b = browser({ sessions: { "a-1": A, "a-2": A } });
    b.signIn("a-1");
    await b.settle();
    const first = b.local.notice.n;
    b.signIn("a-2");
    await b.settle();
    assert.strictEqual(b.local.accounts.length, 1);
    assert.strictEqual(b.local.accounts[0].cookies.find((c) => c.name === "ssid").value, "a-2");
    assert.deepStrictEqual(b.local.notice.msg, ["msgSaved", "Alpha#T1"], "the second sign-in adds no new notice");
    assert.strictEqual(first, b.local.notice.n);
  },
  async "signing in again to a saved account says the sign-in was saved"() {
    const b = browser({ sessions: { "a-1": A, "a-2": A } });
    b.signIn("a-1");
    await b.settle();
    await b.send({ type: "seenSaved" });
    b.signOut();
    b.pageLoad();
    await b.settle();
    b.signIn("a-2");
    await b.settle();
    assert.strictEqual(b.local.accounts.length, 1);
    assert.strictEqual(b.local.accounts[0].cookies.find((c) => c.name === "ssid").value, "a-2");
    assert.strictEqual(JSON.stringify(b.local.notice.msg), JSON.stringify(["msgSignInSaved", "Alpha#T1"]));
    assert.strictEqual(b.badge.text, "", "only a new account gets the badge");
    assert.strictEqual(b.session.lastSaved.id, b.local.accounts[0].id, "the row is marked in the popup");
  },
  async "after Add account a sign-in to a saved account is announced"() {
    const b = browser({ sessions: { "a-1": A, "a-2": A } });
    b.signIn("a-1");
    await b.settle();
    await b.send({ type: "newLogin" });
    b.signIn("a-2");
    await b.settle();
    assert.strictEqual(JSON.stringify(b.local.notice.msg), JSON.stringify(["msgSignInSaved", "Alpha#T1"]));
  },
  async "a browser that starts signed in does not announce anything"() {
    const b = browser({ sessions: { "a-1": A, "a-2": A } });
    b.signIn("a-1");
    await b.settle();
    const first = b.local.notice.n;
    delete b.session.lastSub;   // the browser restarted: storage.session is empty again
    b.signIn("a-2");
    b.pageLoad("https://account.riotgames.com/");
    await b.settle();
    assert.strictEqual(b.local.notice.n, first);
  },
  async "moving the link walks through unlink, pick and link, checked against Riot"() {
    const a = { ...A }, b = { ...B };
    const br = browser({ sessions: { "a-1": a, "b-1": b } });
    br.signIn("a-1");
    await br.settle();
    await br.send({ type: "newLogin" });
    br.signIn("b-1");
    await br.settle();
    const [accA, accB] = ["sub-a", "sub-b"].map((s) => br.local.accounts.find((x) => x.sub === s));
    assert.ok(accA.info.xbox && !accB.info.xbox);

    await br.send({ type: "moveStart" });
    assert.strictEqual(br.ssid(), "a-1", "the account that has the link is signed in for the unlink step");
    assert.strictEqual(br.local.move.step, "unlink");
    await br.send({ type: "moveCheck" });
    assert.strictEqual(br.local.move.step, "unlink", "nothing changes until Riot says the link is gone");

    a.xbox = false;   // the user pressed (-) on Riot's page
    await br.send({ type: "moveCheck" });
    assert.strictEqual(br.local.move.step, "pick");
    assert.strictEqual(br.local.accounts.find((x) => x.sub === "sub-a").info.xbox, false, "the popup sees the unlink at once");
    assert.strictEqual(br.local.accounts.find((x) => x.sub === "sub-a").info.ok, true, "the old account's sign-in was renewed and kept");
    const { targets } = await br.send({ type: "moveTargets" });
    assert.deepStrictEqual(targets.map((x) => x.id), [accB.id], "the account that just lost the link is not offered");

    await br.send({ type: "movePick", id: accB.id });
    assert.strictEqual(br.ssid(), "b-1");
    assert.strictEqual(br.local.move.step, "link");
    b.xbox = true;   // linked on Riot's Xbox page
    await br.send({ type: "moveCheck" });
    assert.strictEqual(br.local.move.step, "done");
    assert.strictEqual(br.local.move.label, "Bravo#T1");
    assert.strictEqual(br.local.accounts.find((x) => x.sub === "sub-b").info.xbox, true);
    await br.send({ type: "moveStop" });
    assert.strictEqual(br.local.move, undefined);
  },
  async "one choice moves the link: the page unlinks, then the Xbox link address opens as the target"() {
    const a = { ...A }, b = { ...B };
    const br = browser({ sessions: { "a-1": a, "b-1": b } });
    br.signIn("a-1");
    await br.settle();
    await br.send({ type: "newLogin" });
    br.signIn("b-1");
    await br.settle();
    const accB = br.local.accounts.find((x) => x.sub === "sub-b");

    await br.send({ type: "moveTo", to: accB.id });
    assert.strictEqual(br.ssid(), "a-1", "signed in as the account that has the link");
    assert.strictEqual(br.local.move.step, "unlinking");
    assert.ok(br.opened.includes("https://account.riotgames.com/?swappass=unlink"), "the page that unlinks is marked");
    // guide.js on Riot's page: claims the unlink once, sends Riot's request, then asks for a check
    assert.strictEqual((await br.send({ type: "moveClaim" })).go, true);
    assert.strictEqual((await br.send({ type: "moveClaim" })).go, false, "a second Riot tab does not send it again");
    a.xbox = false;
    await br.send({ type: "moveCheck" });
    assert.strictEqual(br.local.accounts.find((x) => x.sub === "sub-a").info.xbox, false, "the popup sees the unlink at once");
    assert.strictEqual(br.ssid(), "b-1", "then signed in as the account that gets the link");
    assert.strictEqual(br.local.move.step, "link");
    assert.ok(br.opened.includes("https://account.riotgames.com/?swappass=link"), "the page that opens the link address is marked");
    // guide.js on the account page opens Riot's Xbox link address, once
    const open1 = await br.send({ type: "moveOpenLink" });
    assert.deepStrictEqual([open1.go, open1.url], [true, "https://account.riotgames.com/api/links/v1/redirects/xbox"]);
    assert.strictEqual((await br.send({ type: "moveOpenLink" })).go, false, "not again when the page comes back from Microsoft");

    b.xbox = true;   // Microsoft's sign-in went by and Riot linked it
    await br.send({ type: "moveCheck" });
    assert.strictEqual(br.local.move.step, "done");
    assert.strictEqual(br.local.accounts.find((x) => x.sub === "sub-b").info.xbox, true);
  },
  async "when Riot refuses the unlink the guide takes over and then goes on by itself"() {
    const a = { ...A }, b = { ...B };
    const br = browser({ sessions: { "a-1": a, "b-1": b } });
    br.signIn("a-1");
    await br.settle();
    await br.send({ type: "newLogin" });
    br.signIn("b-1");
    await br.settle();
    const accB = br.local.accounts.find((x) => x.sub === "sub-b");
    await br.send({ type: "moveTo", to: accB.id });
    await br.send({ type: "moveClaim" });
    await br.send({ type: "moveManual" });
    assert.strictEqual(br.local.move.step, "unlink", "the guide points at the (-) button");
    a.xbox = false;   // the user pressed it
    await br.send({ type: "moveCheck" });
    assert.strictEqual(br.local.move.step, "link", "no second choice: it goes on to the account picked in the popup");
    assert.strictEqual(br.ssid(), "b-1");
  },
  async "a cookie written back by the old session during a switch is not saved under the new account"() {
    const br = browser({ sessions: { "a-1": A } });
    br.signIn("a-1");
    await br.settle();
    br.sessions["b-1"] = B;
    await br.send({ type: "newLogin" });
    br.signIn("b-1");
    await br.settle();
    const accA = br.local.accounts.find((x) => x.sub === "sub-a");
    br.setLateWrite("b-1");   // a request the B page sent lands right after A's cookies are restored
    await br.send({ type: "switch", id: accA.id });
    const ssidOfSaved = (sub) => br.local.accounts.find((x) => x.sub === sub).cookies.find((c) => c.name === "ssid").value;
    assert.strictEqual(ssidOfSaved("sub-a"), "a-1", "A keeps its own session");
    assert.strictEqual(ssidOfSaved("sub-b"), "b-1");
    assert.strictEqual(br.ssid(), "a-1", "and the browser ends on A");
  },
  async "without a sub cookie, switching away keeps the renewed session of the account that was signed in"() {
    const br = browser({ sessions: { "a-1": A } });
    br.signIn("a-1", { sub: false });
    await br.settle();
    br.sessions["b-1"] = B;
    await br.send({ type: "newLogin" });
    br.signIn("b-1", { sub: false });
    await br.settle();
    // Riot renews B's session while it is signed in (as the Xbox link sign-in does); the old one stops working
    delete br.sessions["b-1"]; br.sessions["b-2"] = B;
    br.signIn("b-2", { sub: false });
    const accA = br.local.accounts.find((x) => x.sub === "sub-a");
    await br.send({ type: "switch", id: accA.id });
    const ssidOfSaved = (sub) => br.local.accounts.find((x) => x.sub === sub).cookies.find((c) => c.name === "ssid").value;
    assert.strictEqual(ssidOfSaved("sub-b"), "b-2", "B's newest session is what gets saved");
    const accB = br.local.accounts.find((x) => x.sub === "sub-b");
    const r = await br.send({ type: "switch", id: accB.id });
    assert.strictEqual(r.msg[0], "msgSwitched", "so switching back to B works");
  },
  async "switching keeps the browser's device cookie instead of putting back an old one"() {
    const br = browser({ sessions: { "a-1": A } });
    br.setDevice("device-1");
    br.signIn("a-1");
    await br.settle();
    br.sessions["b-1"] = B;
    await br.send({ type: "newLogin" });
    assert.strictEqual(br.device(), "device-1", "adding an account does not clear it");
    br.setDevice("device-2");   // Riot renewed it during the next sign-in
    br.signIn("b-1");
    await br.settle();
    const accA = br.local.accounts.find((x) => x.sub === "sub-a");
    await br.send({ type: "switch", id: accA.id });
    assert.strictEqual(br.ssid(), "a-1");
    assert.strictEqual(br.device(), "device-2", "A's session is restored, the browser keeps its newest device id");
  },
  async "with no account linked, moving starts at picking the account"() {
    const br = browser({ sessions: { "b-1": B } });
    br.signIn("b-1");
    await br.settle();
    await br.send({ type: "moveStart" });
    assert.strictEqual(br.local.move.step, "pick");
  },
  async "the signed-in account is recognized without a sub cookie"() {
    const br = browser({ sessions: { "a-1": A } });
    br.signIn("a-1", { sub: false });
    await br.settle();
    const st = await br.send({ type: "status" });
    assert.strictEqual(st.currentSub, "sub-a");
  },
  async "nothing is saved while the switch is off"() {
    const b = browser({ sessions: { "a-1": A } });
    b.local.autoSave = false;
    b.signIn("a-1");
    await b.settle();
    assert.strictEqual(b.local.accounts, undefined);
    assert.strictEqual(b.opened.length, 0);
  },
  async "check all leaves the browser on the renewed session, not the one captured before"() {
    const b = browser({ sessions: { "a-1": A }, rotate: true });
    b.signIn("a-1");
    await b.settle();
    b.sessions["b-1"] = B;
    await b.send({ type: "newLogin" });
    b.signIn("b-1");
    await b.settle();
    assert.strictEqual(b.local.accounts.length, 2);
    await b.send({ type: "scanAll" });
    await b.settle();
    const saved = Object.fromEntries(b.local.accounts.map((a) => [a.sub, a.cookies.find((c) => c.name === "ssid").value]));
    assert.strictEqual(b.ssid(), saved["sub-b"], "the browser holds the saved, renewed session of the signed-in account");
    for (const value of Object.values(saved)) assert.ok(b.sessions[value], "every saved session is one Riot still accepts");
    assert.ok(b.local.accounts.every((a) => a.info.ok));
  },
  async "switching puts the browser on the chosen account"() {
    const b = browser({ sessions: { "a-1": A } });
    b.signIn("a-1");
    await b.settle();
    b.sessions["b-1"] = B;
    await b.send({ type: "newLogin" });
    b.signIn("b-1");
    await b.settle();
    const a = b.local.accounts.find((x) => x.sub === "sub-a");
    const r = await b.send({ type: "switch", id: a.id });
    await b.settle();
    assert.strictEqual(r.msg[0], "msgSwitched");
    assert.strictEqual(r.kind, "ok");
    assert.strictEqual(JSON.stringify(b.local.notice.msg), JSON.stringify(r.msg));
    assert.strictEqual(b.ssid(), "a-1");
    b.pageLoad("https://account.riotgames.com/");
    await b.settle();
    assert.strictEqual(JSON.stringify(b.local.notice.msg), JSON.stringify(r.msg), "a switch is not taken for a sign-in");
    assert.strictEqual(r.onPage, false, "with no tab to draw on, the popup is told to show the text itself");
  },
  async "while switching, Riot tabs show the switching page, then Riot's account page"() {
    const tabs = [{ id: 3, url: "https://account.riotgames.com/" }, { id: 4, url: "https://example.com/" }];
    const b = browser({ sessions: { "a-1": A, "b-1": B }, tabs });
    b.signIn("a-1");
    await b.settle();
    await b.send({ type: "newLogin" });
    b.signIn("b-1");
    await b.settle();
    tabs[0].visited = [];
    const a = b.local.accounts.find((x) => x.sub === "sub-a");
    await b.send({ type: "switch", id: a.id });
    assert.deepStrictEqual(tabs[0].visited, ["chrome-extension://test/switching.html", "https://account.riotgames.com/"]);
    assert.strictEqual(tabs[1].visited, undefined, "other sites are left alone");
    assert.strictEqual(b.session.progress, "", "the switching text is cleared");
  },
  async "when Riot ends the old account's sign-in after the unlink, its row says so"() {
    const a = { ...A }, b = { ...B };
    const br = browser({ sessions: { "a-1": a, "b-1": b } });
    br.signIn("a-1");
    await br.settle();
    await br.send({ type: "newLogin" });
    br.signIn("b-1");
    await br.settle();
    const accB = br.local.accounts.find((x) => x.sub === "sub-b");
    await br.send({ type: "moveTo", to: accB.id });
    await br.send({ type: "moveClaim" });
    a.xbox = false;
    const checking = br.send({ type: "moveCheck" });
    await new Promise((r) => setImmediate(r));
    delete br.sessions["a-1"];   // Riot ends A's sign-in while SwapPass waits on it
    await checking;
    assert.strictEqual(br.local.accounts.find((x) => x.sub === "sub-a").info.error, "signedOut");
    assert.strictEqual(br.local.move.step, "link", "and the move goes on to B");
  },
  async "a switch Riot refuses opens that account's sign-in page"() {
    const b = browser({ sessions: { "a-1": { ...A, xbox: false }, "b-1": B } });
    b.signIn("a-1");
    await b.settle();
    await b.send({ type: "newLogin" });
    b.signIn("b-1");
    await b.settle();
    delete b.sessions["a-1"];
    const r = await b.send({ type: "switch", id: b.local.accounts.find((x) => x.sub === "sub-a").id });
    assert.strictEqual(r.msg[0], "reloginPagePick", "an account Riot refused goes to its sign-in page");
  },
  async "signing in again to a signed-out account saves it and goes back to the account the browser was on"() {
    const b = browser({ sessions: { "a-1": { ...A, xbox: false }, "b-1": B } });
    b.signIn("a-1");
    await b.settle();
    await b.send({ type: "newLogin" });
    b.signIn("b-1");
    await b.settle();
    const a = b.local.accounts.find((x) => x.sub === "sub-a");
    a.info = { ...a.info, ok: false, error: "signedOut" };
    delete b.sessions["a-1"];
    const r = await b.send({ type: "reloginStart", id: a.id });
    assert.strictEqual(r.msg[0], "reloginPagePick");
    assert.strictEqual(b.local.relogin.username, "", "Riot shows usernames only in part: none known yet");
    assert.strictEqual(b.ssid(), undefined, "signed out for the sign-in");
    b.sessions["a-2"] = { ...A, xbox: false };
    b.signIn("a-2");   // the user enters the password on Riot's page
    await b.settle();
    const saved = b.local.accounts.find((x) => x.sub === "sub-a");
    assert.strictEqual(saved.info.ok, true);
    assert.strictEqual(saved.cookies.find((c) => c.name === "ssid").value, "a-2");
    assert.strictEqual(b.ssid(), "b-1", "back on the account it was on");
    assert.strictEqual(b.local.notice.msg[0], "msgReloginDone");
    assert.strictEqual(b.local.relogin, undefined);
  },
  async "finding the linked account: Xbox signs in to it, the others lose the mark, and the browser goes back"() {
    const C = { sub: "sub-c", username: "charlie", name: "Charlie" };
    const [a, x] = [{ ...A }, { ...C }];
    const b = browser({ sessions: { "a-1": a, "b-1": B } });
    b.signIn("a-1");
    await b.settle();
    await b.send({ type: "newLogin" });
    b.signIn("b-1");
    await b.settle();
    assert.strictEqual((await b.send({ type: "xboxFind" })).msg[0], "msgXboxFind");
    assert.strictEqual(b.ssid(), undefined, "signed out for the sign-in");
    const claims = await Promise.all([b.send({ type: "signInClaim" }), b.send({ type: "signInClaim" })]);
    assert.deepStrictEqual(claims.map((r) => r.go).sort(), [false, true], "only one tab presses the button");
    assert.strictEqual(claims.find((r) => r.go).method, "xbox");
    assert.strictEqual((await b.send({ type: "signInClaim" })).go, false, "and only once");
    a.xbox = false; x.xbox = true;   // moved outside SwapPass, to an account that is not saved here
    b.sessions["c-1"] = x;
    b.signIn("c-1");
    await b.settle();
    assert.strictEqual(b.local.accounts.filter((y) => y.info.xbox).map((y) => y.sub).join(), "sub-c");
    assert.strictEqual(b.ssid(), "b-1", "back on the account it was on");
    b.pageLoad("https://account.riotgames.com/");   // the Riot tab comes back: not a new sign-in
    await b.settle();
    assert.deepStrictEqual(b.local.notice.msg, ["msgXboxFound", "Charlie#T1"]);
    assert.strictEqual(b.local.relogin, undefined);
  },
  async "finding the linked account does not save a new one while automatic saving is off"() {
    const b = browser({ sessions: { "a-1": A, "b-1": B } });
    b.signIn("b-1");
    await b.settle();
    await b.send({ type: "setAutoSave", on: false });
    await b.send({ type: "xboxFind" });
    b.signIn("a-1");
    await b.settle();
    assert.strictEqual(b.local.accounts.map((a) => a.sub).join(), "sub-b");
    assert.deepStrictEqual(b.local.notice.msg, ["msgXboxFound", "Alpha#T1"]);
    assert.strictEqual(b.ssid(), "b-1");
  },
  async "signing in again goes through a linked sign-in, and switching gives it up"() {
    const b = browser({ sessions: { "a-1": { ...A, xbox: false, social: ["google"] }, "b-1": B } });
    b.signIn("a-1");
    await b.settle();
    await b.send({ type: "newLogin" });
    b.signIn("b-1");
    await b.settle();
    const [idA, idB] = ["sub-a", "sub-b"].map((sub) => b.local.accounts.find((a) => a.sub === sub).id);
    const r = await b.send({ type: "reloginStart", id: idA });
    assert.strictEqual(json(r.msg), json(["reloginSocial", "Alpha#T1", "Google"]));
    assert.strictEqual(b.local.relogin.method, "google");
    await b.send({ type: "switch", id: idB });
    assert.strictEqual(b.local.relogin, undefined);
    assert.strictEqual((await b.send({ type: "signInClaim" })).go, false);
  },
  async "the typed username is kept only with the account it fits, and filled in when Riot ends the sign-in"() {
    const a = { ...A, username: "al*ha" };
    const b = browser({ sessions: { "a-1": a, "b-1": { ...B, username: "br**o" } } });
    b.setLocal({ typedName: { value: "Alpha", at: Date.now() } });
    b.signIn("a-1");
    await b.settle();
    assert.strictEqual(b.local.accounts[0].loginName, "Alpha");
    assert.strictEqual(b.local.typedName, undefined);
    b.signOut();
    b.pageLoad();
    await b.settle();
    assert.strictEqual((await b.send({ type: "signInName" })).username, "Alpha", "Riot ended the sign-in");
    await b.send({ type: "newLogin" });
    assert.strictEqual((await b.send({ type: "signInName" })).username, "", "not when another account is added");
    b.setLocal({ typedName: { value: "alpha", at: Date.now() } });   // typed, then signed in to another with Google
    b.signIn("b-1");
    await b.settle();
    assert.strictEqual(b.local.accounts.find((x) => x.sub === "sub-b").loginName, undefined);
    assert.strictEqual(b.local.typedName, undefined);
  },
  async "a session cookie of another account next to this account's sub cookie is not saved under this account"() {
    const b = browser({ sessions: { "a-1": A, "b-1": B } });
    b.signIn("a-1");
    await b.settle();
    await b.send({ type: "newLogin" });
    b.signIn("b-1");
    await b.settle();
    const a = b.local.accounts.find((x) => x.sub === "sub-a");
    await b.send({ type: "switch", id: a.id });
    await b.settle();
    b.signIn("b-1", { sub: false });   // a late request of B writes B's session cookie; the sub cookie still says A
    await b.settle();
    const ssidOf = (acc) => acc.cookies.find((c) => c.name === "ssid").value;
    assert.strictEqual(ssidOf(b.local.accounts.find((x) => x.sub === "sub-a")), "a-1");
    assert.strictEqual(ssidOf(b.local.accounts.find((x) => x.sub === "sub-b")), "b-1");
  },
  async "the account page opens in the window the user is looking at"() {
    const tabs = [{ id: 3, windowId: 2, url: "https://authenticate.riotgames.com/" }];
    const b = browser({ sessions: { "a-1": A }, tabs, activeTab: { id: 7, windowId: 1, url: "https://example.com/" } });
    b.signIn("a-1");
    await b.settle();
    await b.send({ type: "newLogin" });
    assert.deepStrictEqual(b.opened, ["https://account.riotgames.com/"], "a new tab here, not only the Riot tab in the other window");
    assert.strictEqual(tabs[0].url, "https://account.riotgames.com/", "the other window's Riot tab is reloaded");
  },
  async "after check all, Riot tabs go back to the pages they were on"() {
    const tabs = [{ id: 3, url: "https://account.riotgames.com/security" }];
    const b = browser({ sessions: { "a-1": A, "b-1": B }, tabs });
    b.signIn("a-1");
    await b.settle();
    await b.send({ type: "newLogin" });
    b.signIn("b-1");
    await b.settle();
    tabs[0].url = "https://account.riotgames.com/security";
    tabs[0].visited = [];
    await b.send({ type: "scanAll" });
    assert.deepStrictEqual(tabs[0].visited, ["chrome-extension://test/switching.html", "https://account.riotgames.com/security"]);
    assert.strictEqual(b.ssid(), "b-1");
  },
  async "saved sign-ins are renewed in the background and the browser stays on its account"() {
    const b = browser({ sessions: { "a-1": A, "b-1": B }, rotate: true });
    b.signIn("a-1");
    await b.settle();
    await b.send({ type: "newLogin" });
    b.signIn("b-1");
    await b.settle();
    const current = b.ssid();
    for (const acc of b.local.accounts) acc.updated = 0;
    b.fetches.length = 0;
    const notice = b.local.notice.n;
    await b.alarm();
    assert.ok(b.fetches.filter((u) => u.endsWith("/log-in")).length >= 2, "each account went through Riot's sign-in");
    const a = b.local.accounts.find((x) => x.sub === "sub-a");
    assert.ok(a.updated > 0 && a.info.ok, "the renewed sign-in is saved");
    assert.strictEqual(b.sessions[b.ssid()].sub, "sub-b", "the browser is back on the account it was on");
    assert.notStrictEqual(b.ssid(), current, "with the renewed session of that account");
    assert.strictEqual(b.local.notice.n, notice, "no notice of its own");
  },
  async "background renewal waits while a Riot page is open"() {
    const tabs = [{ id: 3, url: "https://account.riotgames.com/" }];
    const b = browser({ sessions: { "a-1": A }, tabs });
    b.signIn("a-1");
    await b.settle();
    b.local.accounts[0].updated = 0;
    b.fetches.length = 0;
    await b.alarm();
    assert.deepStrictEqual(b.fetches, []);
  },
  async "a result is drawn on the page the user is looking at"() {
    const b = browser({ sessions: { "a-1": A }, activeTab: { id: 7, url: "https://example.com/" } });
    b.signIn("a-1");
    await b.settle();
    assert.deepStrictEqual(b.injected.at(-1), [7, "notice.js"], "the automatic save is announced on the active tab");
    const r = await b.send({ type: "remove", id: b.local.accounts[0].id, label: "Alpha#T1" });
    assert.strictEqual(JSON.stringify(r.msg), JSON.stringify(["deleted", "Alpha#T1"]));
    assert.strictEqual(b.local.notice.msg[0], "msgSaved", "a delete that can be undone is shown in the popup, with the button to undo it");
    const saved = await b.send({ type: "save", memo: "" });
    assert.strictEqual(saved.onPage, true);
    assert.strictEqual(b.local.notice.popup, true);
    assert.strictEqual(JSON.stringify(b.local.notice.msg), JSON.stringify(saved.msg));
  },
  async "on a browser page that takes no script the popup shows the result"() {
    const b = browser({ sessions: { "a-1": A }, activeTab: { id: 7, url: "chrome://newtab/", restricted: true } });
    b.signIn("a-1");
    await b.settle();
    const r = await b.send({ type: "save", memo: "" });
    assert.strictEqual(r.onPage, false);
  },
};

// ---------- Deleting the account the browser is signed in to ----------
const subs = (b) => (b.local.accounts || []).map((a) => a.sub).sort().join(" ");
// Everything that makes SwapPass look at the sign-in: the popup opens, a Riot page loads, Riot renews the session.
const look = async (b) => {
  await b.send({ type: "status" });
  await b.settle();
  b.pageLoad("https://account.riotgames.com/");
  await b.settle();
};
// B is saved too, A is signed in and then deleted.
async function deletedA({ rotate = false, sub = true, sessions = {}, tabs = [] } = {}) {
  const b = browser({ sessions: { "a-1": A, "b-1": B, ...sessions }, rotate, tabs });
  b.signIn("b-1", { sub });
  await b.settle();
  await b.send({ type: "newLogin" });
  b.signIn("a-1", { sub });
  await b.settle();
  assert.strictEqual(subs(b), "sub-a sub-b");
  await b.send({ type: "remove", id: b.local.accounts.find((x) => x.sub === "sub-a").id });
  assert.strictEqual(subs(b), "sub-b");
  return b;
}
Object.assign(tests, {
  async "a deleted account stays away while its sign-in continues, and the browser stays signed in"() {
    for (const sub of [true, false]) {
      const b = await deletedA({ sub, sessions: { "a-2": A } });
      await look(b);
      assert.strictEqual(subs(b), "sub-b");
      b.signIn("a-2", { sub });   // Riot renews the session
      await b.settle();
      await look(b);
      assert.strictEqual(subs(b), "sub-b", "a renewed session is the same sign-in");
      assert.strictEqual(b.ssid(), "a-2");
    }
  },
  async "a deleted account stays away after the browser is opened again"() {
    const b = await deletedA();
    for (let i = 0; i < 2; i++) {
      b.restart();
      await look(b);
      assert.strictEqual(subs(b), "sub-b");
    }
    assert.strictEqual(b.ssid(), "a-1");
  },
  async "a deleted account stays away after check all and background renewal, with the popup open meanwhile"() {
    for (const work of ["scanAll", "alarm"]) {
      const b = await deletedA({ rotate: true });
      for (const a of b.local.accounts) a.updated = 0;
      let done = false;
      const running = (work === "alarm" ? b.alarm() : b.send({ type: work })).then(() => { done = true; });
      while (!done) { await b.send({ type: "status" }); await new Promise((r) => setImmediate(r)); }   // the popup asks again and again
      await running;
      await look(b);
      assert.strictEqual(subs(b), "sub-b", work);
      assert.strictEqual(b.sessions[b.ssid()].sub, "sub-a", `${work}: the browser is back on the sign-in it had`);
      assert.ok(b.local.accounts[0].info.ok);
    }
  },
  async "a deleted account stays away when automatic saving is switched off and on"() {
    const b = await deletedA();
    await b.send({ type: "setAutoSave", on: false });
    await b.send({ type: "setAutoSave", on: true });
    await look(b);
    assert.strictEqual(subs(b), "sub-b");
  },
  async "deleting another account as well does not bring the first one back"() {
    const b = await deletedA();
    await b.send({ type: "remove", id: b.local.accounts[0].id });
    b.restart();
    await look(b);
    assert.strictEqual(subs(b), "");
  },
  async "a deleted account that was saved without its Riot id stays away too"() {
    const b = await deletedA({ sub: false });
    await b.send({ type: "save", memo: "" });
    delete b.local.accounts.find((x) => x.sub === "sub-a").sub;
    await b.send({ type: "remove", id: b.local.accounts.find((x) => !x.sub).id });
    b.restart();
    await look(b);
    assert.strictEqual(subs(b), "sub-b");
  },
  async "Save current account saves a deleted account again, and the popup offers it"() {
    const b = await deletedA();
    assert.strictEqual((await b.send({ type: "status" })).currentDeleted, true);
    const r = await b.send({ type: "save", memo: "" });
    assert.strictEqual(r.msg[0], "msgSaved");
    b.restart();
    await look(b);
    assert.strictEqual(subs(b), "sub-a sub-b");
    assert.strictEqual((await b.send({ type: "status" })).currentDeleted, false);
    assert.strictEqual(b.local.deleted, undefined, "nothing is remembered any more");
  },
  async "a new sign-in saves a deleted account again: after signing out at Riot, or with Add account"() {
    for (const autoSave of [true, false]) for (const how of ["Riot", "newLogin"]) {
      const b = await deletedA({ sessions: { "a-2": A } });
      await look(b);
      if (!autoSave) await b.send({ type: "setAutoSave", on: false });
      if (how === "Riot") { b.signOut(); b.pageLoad(); } else await b.send({ type: "newLogin" });
      await b.settle();
      assert.strictEqual(b.local.deleted, undefined, "nothing is remembered once the sign-in is over");
      b.signIn("a-2");
      await b.settle();
      if (!autoSave) { assert.strictEqual(subs(b), "sub-b"); await b.send({ type: "setAutoSave", on: true }); await b.settle(); }
      assert.strictEqual(subs(b), "sub-a sub-b", how);
    }
  },
  async "after switching away from a deleted account, a late request of it does not save it"() {
    const b = await deletedA();
    await b.send({ type: "switch", id: b.local.accounts[0].id });
    await b.settle();
    assert.strictEqual(b.ssid(), "b-1");
    b.signIn("a-1", { sub: false });
    await b.settle();
    await look(b);
    assert.strictEqual(subs(b), "sub-b");
  },
  async "other accounts are saved as before after a delete, and only the account id is remembered"() {
    const C = { sub: "sub-c", username: "charlie", name: "Charlie" };
    const b = await deletedA({ sessions: { "c-1": C } });
    assert.strictEqual(JSON.stringify(b.local.deleted), '["sub-a"]');
    b.signIn("c-1");
    await b.settle();
    assert.strictEqual(subs(b), "sub-b sub-c");
    const one = browser({ sessions: { "a-1": A, "b-1": B } });
    one.signIn("a-1");
    await one.settle();
    await one.send({ type: "newLogin" });
    one.signIn("b-1");
    await one.settle();
    await one.send({ type: "remove", id: one.local.accounts.find((x) => x.sub === "sub-a").id });
    assert.strictEqual(one.local.deleted, undefined, "an account the browser is not signed in to needs no remembering");
  },
  async "the icon shows the signed-in account once there are two, and a mark when a sign-in has ended"() {
    const b = browser({ sessions: { "a-1": A, "b-1": B } });
    b.signIn("a-1");
    await b.settle();
    await b.send({ type: "seenSaved" });
    await b.settle();
    assert.strictEqual(b.badge.text, "", "one account needs no telling apart");
    await b.send({ type: "newLogin" });
    b.signIn("b-1");
    await b.settle();
    assert.strictEqual(b.badge.text, "+1", "a new account comes first");
    await b.send({ type: "seenSaved" });
    await b.settle();
    assert.strictEqual(b.badge.text, "Br");
    assert.ok(b.badge.title.includes("currentIs:Bravo#T1"), b.badge.title);
    await b.send({ type: "setShowCurrent", on: false });
    await b.settle();
    assert.strictEqual(b.badge.text, "");
    await b.send({ type: "setShowCurrent", on: true });
    const accounts = b.local.accounts;
    accounts.find((a) => a.sub === "sub-a").info = { ok: false, error: "expired" };
    await b.setLocal({ accounts });
    await b.settle();
    assert.strictEqual(b.badge.text, "!");
    assert.ok(b.badge.title.includes("iconAttention:1"), b.badge.title);
  },
  async "the shortcut switches back to the account before the last switch"() {
    const b = browser({ sessions: { "a-1": A, "b-1": B } });
    await b.press("switch-back");
    assert.deepStrictEqual(b.local.notice.msg, ["msgNoPrevious"]);
    b.signIn("a-1");
    await b.settle();
    await b.send({ type: "newLogin" });
    b.signIn("b-1");
    await b.settle();
    const idA = b.local.accounts.find((a) => a.sub === "sub-a").id;
    await b.send({ type: "switch", id: idA });
    await b.settle();
    assert.strictEqual(b.ssid(), "a-1");
    await b.press("switch-back");
    assert.strictEqual(b.ssid(), "b-1");
    await b.press("switch-back");
    assert.strictEqual(b.ssid(), "a-1", "pressing again goes back and forth");
  },
  async "a review is asked for after fifteen switches, again two weeks after later, then never"() {
    const b = browser({ sessions: { "a-1": A, "b-1": B } });
    b.signIn("a-1");
    await b.settle();
    await b.send({ type: "newLogin" });
    b.signIn("b-1");
    await b.settle();
    const [x, y] = b.local.accounts;
    for (let i = 0; i < 14; i++) await b.send({ type: "switch", id: i % 2 ? x.id : y.id });
    assert.strictEqual((await b.send({ type: "status" })).askReview, false);
    await b.send({ type: "switch", id: x.id });
    assert.strictEqual((await b.send({ type: "status" })).askReview, true);
    await b.send({ type: "review", answer: "later" });
    assert.strictEqual((await b.send({ type: "status" })).askReview, false);
    b.local.review.later -= 15 * 864e5;
    assert.strictEqual((await b.send({ type: "status" })).askReview, true);
    await b.send({ type: "review", answer: "later" });
    assert.strictEqual(JSON.stringify(b.local.review), '{"done":true}', "asked at most twice");
  },
  async "a pinned account stays pinned through switching, check all and a new sign-in, until it is unpinned"() {
    const b = browser({ sessions: { "a-1": A, "b-1": B, "b-2": B } });
    b.signIn("a-1");
    await b.settle();
    await b.send({ type: "newLogin" });
    b.signIn("b-1");
    await b.settle();
    const idA = b.local.accounts.find((a) => a.sub === "sub-a").id;
    await b.send({ type: "pin", id: idA, on: true });
    const pinned = () => b.local.accounts.filter((a) => a.pinned).map((a) => a.sub).join(" ");
    assert.strictEqual(pinned(), "sub-a");
    await b.send({ type: "switch", id: idA });
    await b.send({ type: "scanAll" });
    await b.send({ type: "newLogin" });
    b.signIn("b-2");
    await b.settle();
    assert.strictEqual(pinned(), "sub-a");
    assert.strictEqual((await b.send({ type: "status" })).accounts.find((a) => a.id === idA).pinned, true, "the popup sees it");
    await b.send({ type: "pin", id: idA, on: false });
    assert.strictEqual(pinned(), "");
    assert.ok(!("pinned" in b.local.accounts.find((a) => a.id === idA)));
  },
});

// ---------- 1.0.9 ----------
const json = (v) => JSON.stringify(v);
const order = (b) => b.local.accounts.map((a) => a.sub.slice(4)).join(" ");
// A and B saved, the browser on B.
async function two(options = {}) {
  const b = browser({ sessions: { "a-1": { ...A }, "b-1": { ...B } }, ...options });
  b.signIn("a-1");
  await b.settle();
  await b.send({ type: "newLogin" });
  b.signIn("b-1");
  await b.settle();
  b.id = (sub) => b.local.accounts.find((a) => a.sub === sub)?.id;
  return b;
}
Object.assign(tests, {
  async "a deleted account can be put back where it was, and is no longer remembered as deleted"() {
    const b = await two();
    const [idA, idB] = [b.id("sub-a"), b.id("sub-b")];
    await b.send({ type: "rename", id: idA, memo: "main" });
    assert.strictEqual((await b.send({ type: "remove", id: idA })).undo, true);
    assert.strictEqual(order(b), "b");
    await b.send({ type: "status" });   // the popup draws the list without it
    assert.strictEqual((await b.send({ type: "undoRemove" })).ok, true);
    assert.strictEqual(order(b), "a b");
    assert.strictEqual(b.local.accounts[0].name, "main");
    assert.strictEqual(b.session.undo, undefined);
    await b.send({ type: "remove", id: idB });   // the one the browser is on
    assert.strictEqual(json(b.local.deleted), '["sub-b"]');
    await b.send({ type: "undoRemove" });
    assert.strictEqual(b.local.deleted, undefined);
    assert.strictEqual(order(b), "a b");
    assert.strictEqual((await b.send({ type: "undoRemove" })).ok, false, "only once");
  },
  async "after the time to undo, the deleted account's cookies are gone"() {
    for (const how of ["timer", "status", "worker start", "undoRemove"]) {
      const b = await two();
      await b.send({ type: "remove", id: b.id("sub-a") });
      assert.ok(b.session.undo.acc.cookies.length);
      if (how !== "timer") b.session.undo.at -= 11000;
      if (how === "timer") await b.endUndo();
      if (how === "status") await b.send({ type: "status" });
      if (how === "worker start") { b.restart({ keepSession: true }); await b.settle(); }
      if (how === "undoRemove") assert.strictEqual((await b.send({ type: "undoRemove" })).ok, false);
      assert.strictEqual(b.session.undo, undefined, how);
      assert.strictEqual(order(b), "b");
    }
  },
  async "a worker that starts again within the time still undoes; without session storage there is no undo"() {
    const b = await two();
    await b.send({ type: "remove", id: b.id("sub-a") });
    b.restart({ keepSession: true });
    await b.settle();
    assert.strictEqual((await b.send({ type: "undoRemove" })).ok, true);
    const none = await two();
    none.noSession();
    assert.strictEqual((await none.send({ type: "remove", id: none.id("sub-a") })).undo, undefined);
    assert.strictEqual((await none.send({ type: "undoRemove" })).ok, false);
  },
  async "undoing after the account was saved again does not save it twice"() {
    const b = await two();
    const idB = b.id("sub-b");
    await b.send({ type: "rename", id: idB, memo: "note" });
    await b.send({ type: "remove", id: idB });
    await b.send({ type: "save", memo: "" });
    await b.send({ type: "undoRemove" });
    assert.strictEqual(order(b), "a b");
    assert.strictEqual(b.local.accounts[1].name, "note");
  },
  async "the order is kept as given; unknown ids are ignored and the others follow"() {
    const b = await two();
    const third = { id: "c", sub: "sub-c", name: "", cookies: [] };
    await b.setLocal({ accounts: [...b.local.accounts, third] });
    assert.strictEqual((await b.send({ type: "status" })).ordered, false, "the popup sorts the list until the first time");
    await b.send({ type: "reorder", ids: ["c", "nobody", "c"] });
    assert.strictEqual((await b.send({ type: "status" })).ordered, true);
    assert.strictEqual(order(b), "c a b");
    await b.send({ type: "reorder", ids: [b.id("sub-b"), "c", b.id("sub-a")] });
    assert.strictEqual(order(b), "b c a");
    await b.send({ type: "reorder" });
    assert.strictEqual(order(b), "b c a");
  },
  async "a finished move is recorded with both names, a first link without the old one"() {
    const b = await two();
    await b.send({ type: "moveTo", to: b.id("sub-b") });
    await b.send({ type: "moveClaim" });
    b.sessions["a-1"].xbox = false;
    await b.send({ type: "moveCheck" });
    assert.strictEqual((await b.send({ type: "history" })).items.length, 0, "not before it is done");
    b.sessions["b-1"].xbox = true;
    await b.send({ type: "moveCheck" });
    await b.send({ type: "moveCheck" });
    let { items } = await b.send({ type: "history" });
    assert.strictEqual(items.length, 1, "once");
    assert.deepStrictEqual([items[0].from, items[0].to], ["Alpha#T1", "Bravo#T1"]);
    assert.ok(items[0].at > 0);
    await b.send({ type: "historyClear" });
    assert.strictEqual((await b.send({ type: "history" })).items.length, 0);

    const first = browser({ sessions: { "b-1": { ...B } } });
    first.signIn("b-1");
    await first.settle();
    await first.setLocal({ moves: Array.from({ length: 50 }, (_, i) => ({ at: i, from: null, to: "x" })) });
    await first.send({ type: "moveTo", to: first.local.accounts[0].id });
    first.sessions["b-1"].xbox = true;
    await first.send({ type: "moveCheck" });
    ({ items } = await first.send({ type: "history" }));
    assert.strictEqual(items.length, 50);
    assert.deepStrictEqual([items[0].from, items[0].to], [null, "Bravo#T1"]);
  },
  async "the popup is told which account the link was on before, as long as it can go back there"() {
    const b = await two();
    const back = async () => (await b.send({ type: "status" })).back;
    const [a, c] = b.local.accounts;
    const idOf = (sub) => b.id(sub);
    assert.strictEqual(await back(), null, "no move yet");
    await b.setLocal({ accounts: [{ ...a, info: { ...a.info, ok: true, riotId: "Alpha#T1", xbox: true } }, { ...c, info: { ...c.info, ok: true, riotId: "Bravo#T1", xbox: false } }] });
    await b.setLocal({ moves: [{ at: 1, from: "Bravo#T1", to: "Alpha#T1" }] });
    assert.strictEqual(await back(), idOf("sub-b"));
    for (const moves of [[{ at: 1, from: null, to: "Alpha#T1" }], [{ at: 1, from: "Bravo#T1", to: "Other#T1" }], [{ at: 1, from: "Gone#T1", to: "Alpha#T1" }]]) {
      await b.setLocal({ moves });
      assert.strictEqual(await back(), null, json(moves));
    }
    await b.setLocal({ moves: [{ at: 1, from: "Bravo#T1", to: "Alpha#T1" }] });
    await b.setLocal({ accounts: b.local.accounts.map((x) => (x.sub === "sub-b" ? { ...x, info: { ...x.info, ok: false, error: "signedOut" } } : x)) });
    assert.strictEqual(await back(), null, "it needs a new sign-in first");
  },
  async "theme and signing in again by itself are settings the popup reads back"() {
    const b = await two();
    let st = await b.send({ type: "status" });
    assert.deepStrictEqual([st.theme, st.reloginAuto], ["system", false]);
    await b.send({ type: "setTheme", theme: "dark" });
    await b.send({ type: "setTheme", theme: "pink" });
    await b.send({ type: "setReloginAuto", on: true });
    st = await b.send({ type: "status" });
    assert.deepStrictEqual([st.theme, st.reloginAuto], ["dark", true]);
    assert.strictEqual(b.local.reloginAuto, true, "guide.js reads it from storage.local");
  },
  async "an account chosen by hand in the middle of a move says nothing about its step, and the move can be taken up again"() {
    const b = await two();
    const [idA, idB] = [b.id("sub-a"), b.id("sub-b")];
    const xbox = (id) => b.local.accounts.find((x) => x.id === id).info.xbox;
    await b.send({ type: "moveTo", to: idB });
    await b.send({ type: "moveClaim" });
    await b.send({ type: "switch", id: idB });
    await b.send({ type: "moveCheck" });
    assert.strictEqual(b.local.move.step, "unlinking", "B has no link, but B is not the account to unlink");
    assert.strictEqual(xbox(idA), true);
    b.opened.length = 0;
    await b.send({ type: "moveStart" });
    assert.strictEqual(b.ssid(), "a-1");
    assert.ok(b.opened.includes("https://account.riotgames.com/?swappass=unlink"));
    assert.strictEqual((await b.send({ type: "moveClaim" })).go, true, "the unlink is sent again");
    b.sessions["a-1"].xbox = false;
    await b.send({ type: "moveCheck" });
    assert.strictEqual(b.local.move.step, "link");
    b.sessions["a-1"].xbox = true;   // another Xbox profile was linked to A meanwhile
    await b.send({ type: "switch", id: idA });
    await b.send({ type: "moveCheck" });
    assert.strictEqual(b.local.move.step, "link", "a link on A does not finish the move to B");
    await b.send({ type: "moveStart" });
    assert.strictEqual(b.ssid(), "b-1");
    b.sessions["b-1"].xbox = true;
    await b.send({ type: "moveCheck" });
    assert.strictEqual(b.local.move.step, "done");
  },
  async "a move that stopped while the old account's sign-in was renewed goes on"() {
    const b = await two();
    const [idA, idB] = [b.id("sub-a"), b.id("sub-b")];
    await b.send({ type: "switch", id: idA });
    b.sessions["a-1"].xbox = false;
    await b.setLocal({ move: { step: "keeping", from: idA, fromLabel: "Alpha#T1", to: idB, at: Date.now() } });
    b.restart({ keepSession: true });
    await b.send({ type: "moveCheck" });
    assert.strictEqual(b.local.move.step, "link");
    assert.strictEqual(b.local.move.kept, true);
    assert.strictEqual(b.ssid(), "b-1");
  },
  async "finding the linked account gives back a sign-in that is not saved"() {
    const b = browser({ sessions: { "a-1": { ...A }, "b-1": { ...B } } });
    await b.send({ type: "setAutoSave", on: false });
    b.signIn("b-1");
    await b.settle();
    await b.send({ type: "xboxFind" });
    b.signIn("a-1");
    await b.settle();
    assert.strictEqual(b.ssid(), "b-1");
    assert.strictEqual(b.local.accounts?.length || 0, 0);
    assert.strictEqual(b.session.unsaved, undefined);
    const c = await two();   // a deleted account the browser is still on stays deleted
    await c.send({ type: "remove", id: c.id("sub-b") });
    await c.send({ type: "xboxFind" });
    c.sessions["a-2"] = c.sessions["a-1"];
    c.signIn("a-2");
    await c.settle();
    c.pageLoad("https://account.riotgames.com/");
    await c.settle();
    assert.strictEqual(c.ssid(), "b-1");
    assert.strictEqual(c.id("sub-b"), undefined);
  },
  async "signing in again does not go through Xbox when another account has that link by now"() {
    const b = await two();
    const mark = (info) => b.setLocal({ accounts: b.local.accounts.map((x) => ({ ...x, info: { ...x.info, ...info[x.sub] } })) });
    await mark({ "sub-a": { ok: false, error: "expired", xbox: true }, "sub-b": { xbox: true } });
    await b.send({ type: "reloginStart", id: b.id("sub-a") });
    assert.strictEqual(b.local.relogin.method, "");
    await mark({ "sub-a": { gamertag: "One" }, "sub-b": { gamertag: "Two" } });
    await b.send({ type: "reloginStart", id: b.id("sub-a") });
    assert.strictEqual(b.local.relogin.method, "xbox", "another Xbox profile is no conflict");
  },
  async "with automatic saving off the typed username waits for the save, ten minutes at most"() {
    const b = browser({ sessions: { "a-1": { ...A, username: "al*ha" } } });
    await b.send({ type: "setAutoSave", on: false });
    await b.setLocal({ typedName: { value: "alpha", at: Date.now() } });
    b.signIn("a-1");
    await b.settle();
    await b.send({ type: "save" });
    assert.strictEqual(b.local.accounts[0].loginName, "alpha");
    assert.strictEqual(b.local.typedName, undefined);
    await b.setLocal({ typedName: { value: "alpha", at: Date.now() - 11 * 60 * 1000 } });
    b.pageLoad();
    await b.settle();
    assert.strictEqual(b.local.typedName, undefined);
  },
  async "the last step of a move signs in again once, whoever asks first; later leaves it, and so does going on"() {
    const b = await two();
    const [idA, idB] = [b.id("sub-a"), b.id("sub-b")];
    await b.setLocal({ accounts: b.local.accounts.map((x) => ({ ...x, info: { ...x.info, xbox: x.id === idB } })) });
    const done = () => b.setLocal({ move: { step: "done", from: idA, fromLabel: "Alpha#T1", to: idB, label: "Bravo#T1", kept: false, at: Date.now() } });
    await done();
    assert.ok((await b.send({ type: "moveRelogin" })).msg[0].startsWith("reloginPage"));
    assert.strictEqual(b.local.move, undefined);
    assert.strictEqual(b.local.relogin.id, idA);
    assert.strictEqual(b.local.relogin.back, idB);
    assert.strictEqual(b.ssid(), undefined, "signed out for the sign-in");
    b.signIn("b-1");
    await b.settle();
    assert.strictEqual((await b.send({ type: "moveRelogin" })).skipped, true, "a second tab does nothing");
    assert.strictEqual(b.ssid(), "b-1");
    await done();
    const r = await b.send({ type: "switch", id: idA });
    assert.strictEqual(b.local.move, undefined, "switching is an answer too");
    assert.strictEqual(json(b.local.notice.msg), json(r.msg), "and its result is shown again");
    await b.setLocal({ move: { step: "link", from: idA, to: idB, at: Date.now() } });
    await b.send({ type: "moveRelogin" });
    assert.strictEqual(b.local.move.step, "link", "not before the move is done");
  },
  async "the account Game Pass was moved away from is no alarm on the icon"() {
    const b = await two();
    await b.send({ type: "seenSaved" });
    const accounts = b.local.accounts;
    accounts[0].info = { ok: false, error: "signedOut" };
    await b.setLocal({ accounts });
    await b.settle();
    assert.strictEqual(b.badge.text, "Br");
  },
  async "the first-use guide starts with a new install only, and ends when skipped or with the first move"() {
    const b = browser({ sessions: { "b-1": { ...B } } });
    const intro = async () => (await b.send({ type: "status" })).intro;
    await b.install("update");
    assert.strictEqual(await intro(), false);
    await b.install("install");
    assert.strictEqual(await intro(), true);
    await b.send({ type: "introEnd" });
    assert.strictEqual(await intro(), false);
    await b.install("install");
    b.signIn("b-1");
    await b.settle();
    assert.strictEqual(await intro(), true, "saving an account does not end it");
    await b.send({ type: "moveTo", to: b.local.accounts[0].id });
    b.sessions["b-1"].xbox = true;
    await b.send({ type: "moveCheck" });
    assert.strictEqual(await intro(), false);
    await b.install("install");
    assert.strictEqual(await intro(), false, "not with accounts already saved");
  },
  async "notes go to a file without any sign-in and come back by Riot account id"() {
    const b = await two();
    const [idA, idB] = [b.id("sub-a"), b.id("sub-b")];
    b.local.accounts[0].loginName = "secret-name";
    await b.send({ type: "rename", id: idA, memo: "main" });
    await b.send({ type: "pin", id: idA, on: true });
    await b.send({ type: "reorder", ids: [idB, idA] });
    const { data } = await b.send({ type: "exportNotes" });
    assert.ok(!/cookies|ssid|a-1|b-1|secret-name/.test(json(data)), json(data));
    assert.strictEqual(data.accounts.map((a) => a.sub).join(" "), "sub-b sub-a");
    assert.strictEqual(data.ordered, true);

    const other = await two();
    data.accounts.push({ sub: "sub-z", name: "", pinned: false, riotId: null });
    const file = JSON.parse(json(data));
    assert.strictEqual(json(await other.send({ type: "importNotes", data: file })), '{"applied":2,"skipped":1}');
    assert.strictEqual(order(other), "b a");
    assert.strictEqual((await other.send({ type: "status" })).ordered, true, "the order goes along");
    const [x, y] = other.local.accounts;
    assert.deepStrictEqual([y.name, y.pinned], ["main", true]);
    assert.ok(x.cookies.length && y.cookies.length, "sign-ins are untouched");
  },
  async "a file that is not exactly of the right form changes nothing"() {
    const b = await two();
    const row = { sub: "sub-a", name: "x", pinned: true };
    const good = { app: "SwapPass", kind: "notes", version: 1, at: 1, accounts: [row] };
    const before = json(b.local.accounts);
    const bad = [undefined, null, "text", [], { ...good, app: "Other" }, { ...good, version: 2 }, { ...good, accounts: {} },
      ...[{ sub: "" }, { sub: 5 }, { name: null }, { pinned: "yes" }]
        .map((change) => ({ ...good, accounts: [row, { ...row, sub: "sub-b", ...change }] })),
      { ...good, accounts: [row, row] }, { ...good, accounts: [null] }];
    for (const data of bad) assert.strictEqual(json(await b.send({ type: "importNotes", data })), '{"error":"format"}', json(data));
    assert.strictEqual(json(b.local.accounts), before);
  },
  async "sign-ins that end within three days are listed and only those are renewed"() {
    const b = await two({ rotate: true });
    const ends = (sub, days) => { b.local.accounts.find((a) => a.sub === sub).cookies.find((c) => c.name === "ssid").expirationDate = Date.now() / 1000 + days * 86400; };
    ends("sub-a", 2); ends("sub-b", 4);
    assert.strictEqual(json((await b.send({ type: "status" })).expiring), json([b.id("sub-a")]));
    b.fetches.length = 0;
    const renew = async () => { const { renewed, failed, msg } = await b.send({ type: "renewExpiring" }); return json([renewed, failed, msg]); };
    assert.strictEqual(await renew(), '[1,0,[["msgRenewed",1]]]');
    assert.strictEqual(b.fetches.filter((u) => u.endsWith("/log-in")).length, 1);
    assert.strictEqual(b.sessions[b.ssid()].sub, "sub-b", "the browser is back on its account");
    assert.strictEqual(b.session.progress, "");
    ends("sub-a", 2);
    for (const [value, who] of Object.entries(b.sessions)) if (who.sub === "sub-a") delete b.sessions[value];
    assert.strictEqual(await renew(), '[0,1,[["msgFailedCount",1]]]');
    assert.strictEqual((await b.send({ type: "status" })).expiring.length, 0, "an ended sign-in is not ending soon");
    assert.strictEqual(await renew(), "[0,0,null]");
  },
  async "the toolbar menu offers the other accounts, last used first, and switches also after a worker start"() {
    const b = await two();
    const menu = () => b.menu.items.map((x) => x.id.replace("switch:", ""));
    await b.settle();
    const [idA, idB] = [b.id("sub-a"), b.id("sub-b")];
    assert.deepStrictEqual(menu(), [idA], "not the one the browser is on");
    assert.strictEqual(b.menu.items[0].title, "rowSwitch:Alpha#T1");
    b.restart({ keepSession: true });
    await b.clickMenu(b.menu.items[0].id);
    assert.strictEqual(b.ssid(), "a-1");
    assert.deepStrictEqual(menu(), [idB]);
    const cookies = (n) => [{ name: "ssid", value: `x-${n}`, session: true }];
    const more = Array.from({ length: 7 }, (_, i) => ({ id: `m${i}`, sub: `sub-m${i}`, name: `R&D ${i}`, lastUsed: i, cookies: cookies(i) }));
    more[6].info = { ok: false, error: "expired" };
    await b.setLocal({ accounts: [...b.local.accounts, ...more] });
    await b.settle();
    assert.deepStrictEqual(menu(), [idB, "m5", "m4", "m3", "m2"]);
    assert.strictEqual(b.menu.items[1].title, "rowSwitch:R&&D 5");
  },
  async "menu rebuilds that come together never add an account twice"() {
    const b = await two();
    await b.rebuildMenu(5);
    assert.strictEqual(b.menu.duplicates, 0);
    assert.strictEqual(b.menu.items.length, 1);
  },
});

(async () => {
  let failed = 0;
  for (const [name, test] of Object.entries(tests)) {
    try { await test(); console.log(`ok   ${name}`); }
    catch (e) { failed++; console.log(`FAIL ${name}\n     ${String(e.message).split("\n")[0]}`); }
  }
  process.exit(failed ? 1 : 0);
})();
