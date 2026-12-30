#!/usr/bin/env node
// Tests the keyboard in the popup's account list: the real extension in a test browser with a throwaway profile,
// made-up accounts, no network, and real key presses. Not part of `tools check`, because it needs a browser.
//   node scripts/test-keyboard.js      needs Playwright and its Chromium (Chrome itself takes no test extensions)
// PART=1/3 runs the first of three parts, so that the parts can run side by side.
// CHROMIUM=<path> uses another Chromium, EXTENSION=<folder> tests another copy of extension/.
let chromium;
try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require("playwright-core")); }
const assert = require("assert"), fs = require("fs"), os = require("os"), path = require("path");
const ext = path.resolve(process.env.EXTENSION || path.join(__dirname, "../extension"));

const until = Date.now() / 1000 + 86400 * 30;
const cookie = (name, value) => ({ name, value, domain: "auth.riotgames.com", path: "/", secure: true, httpOnly: name === "ssid", sameSite: "no_restriction", hostOnly: true, session: false, expirationDate: until });
const account = (id, riotId, name, info = {}) => ({ id, sub: `sub-${id}`, name, updated: Date.now(), cookies: [cookie("ssid", `fake-${id}`), cookie("sub", `sub-${id}`)], info: { ok: true, riotId, region: "KR", username: `test_${id}`, ...info } });
// In the order the list shows them. a has the Game Pass link, b is signed in, d needs a new sign-in.
const A = () => [
  account("a", "TestAlpha#A1", "main", { xbox: true, gamePass: "ACTIVE", gamertag: "TestTag" }),
  account("b", "TestBravo#B2", "practice"),
  account("c", "TestCharlie#C3", "note c"),
  account("d", "TestDelta#D4", "", { ok: false, error: "expired" }),
  account("e", "TestEcho#E5", "note e"),
];
const MANY = () => [...A(), ..."fghijkl".split("").map((x, i) => account(x, `TestMore${i}#${x}`, `note ${x}`))];

let failed = 0, passed = 0, count = 0;
const [part, parts] = (process.env.PART || "1/1").split("/").map(Number);
(async () => {
  const dir = fs.mkdtempSync(path.join(process.env.TEST_TMP || os.tmpdir(), "swappass-"));
  const ctx = await chromium.launchPersistentContext(dir, {
    ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : { channel: "chromium" }),
    headless: true, viewport: { width: 380, height: 600 },
    args: [`--disable-extensions-except=${ext}`, `--load-extension=${ext}`, "--host-resolver-rules=MAP * ~NOTFOUND"],
  });
  const sw = ctx.serviceWorkers()[0] || await ctx.waitForEvent("serviceworker");
  const id = sw.url().split("/")[2];
  // The first start of a new install turns on the guide; only then can a test put its own settings there.
  await sw.evaluate(async () => { for (let i = 0; i < 100 && !(await chrome.storage.local.get("intro")).intro; i++) await new Promise((r) => setTimeout(r, 50)); });
  const stored = () => sw.evaluate(async () => (await chrome.storage.local.get("accounts")).accounts);
  const noteOf = async (x) => (await stored()).find((a) => a.id === x).name;
  const idsOf = async () => (await stored()).map((a) => a.id).join("");

  // Opens the popup page with these accounts. Messages to background.js are noted in window.sent; a type named in
  // `answer` gets that answer instead of the real one, and `null` never answers.
  // `local` is put into storage.local as well.
  async function open(accounts, answer = {}, local = {}) {
    await sw.evaluate(async ([accounts, local]) => {
      await queue;   // a switch the test before started may still be saving its accounts
      await chrome.storage.local.clear(); await chrome.storage.session.clear(); await clearRiotCookies();
      await chrome.storage.session.set({ lastSub: accounts.find((a) => a.id === "b")?.sub || "" });
      await chrome.storage.local.set({ accounts, ...local });
      const b = accounts.find((a) => a.id === "b");
      if (b) await restoreCookies(b.cookies);
      // A made-up Riot that knows these accounts by their session cookie, so that switching works without a network.
      self.fetch = async (url) => {
        const ssid = ssidOf(await getRiotCookies()), a = accounts.find((x) => `fake-${x.id}` === ssid);
        if (!a || !String(url).endsWith("/account/v1/user")) return new Response("{}", { status: 404 });
        const [game_name, tag_line] = a.info.riotId.split("#");
        return Response.json({ sub: a.sub, username: a.info.username, region: "KOR", alias: { game_name, tag_line }, federated_identities: a.info.xbox ? ["xbox"] : [] });
      };
    }, [accounts, local]);
    const p = await ctx.newPage();
    p.errors = [];
    p.setDefaultTimeout(10000);
    p.on("pageerror", (e) => p.errors.push(String(e)));
    await p.addInitScript((answer) => {
      const send = chrome.runtime.sendMessage.bind(chrome.runtime);
      window.sent = [];
      chrome.runtime.sendMessage = (m) => {
        if (m.type !== "status" && m.type !== "seenSaved") window.sent.push([m.type, m.id || m.to].filter(Boolean).join(" "));
        return m.type in answer ? (answer[m.type] ? Promise.resolve(answer[m.type]) : new Promise(() => {})) : send(m);
      };
    }, answer);
    await p.goto(`chrome-extension://${id}/popup.html`);
    await p.waitForFunction((n) => document.querySelectorAll(".acc").length === n && !document.body.classList.contains("opening"), accounts.length);
    return p;
  }
  // Where the focus is: "c.more" is the menu button of account c, "menu.del" is Delete in the open menu.
  const here = (p) => p.evaluate(() => {
    const el = document.activeElement, li = el.closest(".acc");
    const what = ["go", "more", "ok", "no", "relogin", "pickbtn", "pin", "ren", "copy", "up", "down", "del"].find((c) => el.classList.contains(c)) || el.tagName.toLowerCase();
    if (el.closest(".menu")) return `menu.${what}`;
    return li ? `${li.dataset.id}.${what}` : el.id || (el === document.body ? "nothing" : what);
  });
  const at = async (p, want) => {
    for (let i = 0; i < 60; i++) { if (await here(p) === want) return; await p.waitForTimeout(50); }
    assert.equal(await here(p), want);
  };
  const press = async (p, ...keys) => { for (const k of keys) await p.keyboard.press(k); };
  const hold = async (p, key, times = 6) => { for (let i = 0; i < times; i++) await p.keyboard.down(key); await p.waitForTimeout(250); await p.keyboard.up(key); };
  // Goes to a button of a row the way a person does: with Tab from the start of the popup.
  const go = async (p, want) => { for (let i = 0; i < 60; i++) { if (await here(p) === want) return; await press(p, "Tab"); } assert.fail(`Tab does not reach ${want}`); };
  // Opens the menu of a row and presses one of its entries.
  const ENTRIES = ["pin", "ren", "copy", "up", "down", "del"];
  const pick = async (p, x, entry, key = "Enter") => {
    await go(p, `${x}.more`); await press(p, key); await at(p, "menu.pin");
    for (let i = 0; i < ENTRIES.indexOf(entry); i++) await press(p, "ArrowDown");
    await at(p, `menu.${entry}`); await press(p, key);
  };
  const rowsOf = (p) => p.evaluate(() => [...document.querySelectorAll(".acc")].map((x) => x.dataset.id).join(""));
  const rowsAre = async (p, want) => { await p.waitForFunction((want) => [...document.querySelectorAll(".acc")].map((x) => x.dataset.id).join("") === want, want); await settle(p); };
  const menus = (p) => p.locator(".menu").count();
  const sent = (p) => p.evaluate(() => window.sent.join(","));
  const settle = (p) => p.waitForTimeout(350);   // longer than the redraw after a change (150 ms)
  // Name and description as the browser hands them to a screen reader.
  async function spoken(p, selector) {
    const cdp = await ctx.newCDPSession(p);
    const { result } = await cdp.send("Runtime.evaluate", { expression: `document.querySelector(${JSON.stringify(selector)})` });
    const { nodes } = await cdp.send("Accessibility.getPartialAXTree", { objectId: result.objectId, fetchRelatives: false });
    await cdp.detach();
    return { role: nodes[0].role?.value, name: nodes[0].name?.value, description: nodes[0].description?.value, ignored: nodes[0].ignored };
  }
  async function test(name, accounts, f, answer, local) {
    if (count++ % parts !== part - 1) return;
    let p;
    try {
      p = await open(accounts, answer, local);
      await f(p);
      assert.deepEqual(p.errors, []);
      passed++; console.log("ok  ", name);
    } catch (e) { failed++; console.log("FAIL", name, "\n     ", String(e.message || e).split("\n").slice(0, 8).join("\n      ")); }
    await p?.close().catch(() => {});
  }

  // ---------- Reaching and leaving ----------
  const order = ["scanBtn", "settingsBtn", "heroMove", ..."abcde".split("").flatMap((x) => [x === "d" ? "d.relogin" : `${x}.go`, `${x}.more`]), "newBtn"];
  await test("Tab goes through every row and on to the footer, Shift+Tab goes back", A(), async (p) => {
    const there = [], back = [];
    for (const _ of order) { await press(p, "Tab"); there.push(await here(p)); }
    assert.deepEqual(there, order);
    for (const _ of order.slice(1)) { await press(p, "Shift+Tab"); back.push(await here(p)); }
    assert.deepEqual(back, order.slice(0, -1).reverse());
    assert.equal(await sent(p), "");
  });
  await test("every button in a row is visible with a focus ring that is not cut off", MANY(), async (p) => {
    for (const x of MANY()) for (const b of [x.id === "d" ? "relogin" : "go", "more"]) {
      await go(p, `${x.id}.${b}`);
      const s = await p.evaluate(() => {
        const el = document.activeElement, c = getComputedStyle(el), r = el.getBoundingClientRect(), list = document.querySelector("#list").getBoundingClientRect();
        const out = parseFloat(c.outlineWidth) + parseFloat(c.outlineOffset);
        return { ring: `${c.outlineStyle} ${c.outlineWidth}`, inside: r.top - out >= list.top - 1 && r.bottom + out <= list.bottom + 1 && r.right + out <= list.right, width: r.width };
      });
      assert(s.ring === "solid 2px" && s.inside && s.width > 20, `${x.id}.${b} ${JSON.stringify(s)}`);
    }
  });
  await test("arrow keys go to the same button of the next row and stop at the ends", A(), async (p) => {
    await go(p, "a.go");
    await press(p, "ArrowUp"); await at(p, "a.go");
    await press(p, "ArrowDown", "ArrowDown"); await at(p, "c.go");
    await press(p, "ArrowDown"); await at(p, "d.relogin");
    await press(p, "ArrowDown", "ArrowDown"); await at(p, "e.go");
    await press(p, "Tab", "ArrowUp"); await at(p, "d.more");
    await press(p, "ArrowUp"); await at(p, "c.more");
    assert.equal(await sent(p), "");
  });

  // ---------- Switching ----------
  for (const key of ["Enter", "Space"]) await test(`${key} switches to the row, once, and the focus stays on it`, A(), async (p) => {
    await go(p, "c.go");
    await press(p, key);
    await p.waitForFunction(() => document.querySelector(".acc.now")?.dataset.id === "c" && !document.querySelector("button:disabled"));
    await settle(p); await at(p, "c.go");
    assert.equal(await sent(p), "switch c");
    assert.equal(await p.evaluate(() => document.querySelector('[aria-current="true"]').closest(".acc").dataset.id), "c");
  });
  await test("Enter held down switches once; nothing starts while work runs", A(), async (p) => {
    await go(p, "c.go");
    await hold(p, "Enter");
    await press(p, "ArrowUp", "Enter");
    assert.equal(await sent(p), "switch c");
    assert.equal(await p.evaluate(() => document.activeElement.getAttribute("aria-disabled")), "true");
  }, { switch: null });
  await test("a row whose sign-in ended signs in again with Enter, and keeps the focus if that fails", A(), async (p) => {
    await go(p, "d.relogin");
    await press(p, "Enter");
    await settle(p); await at(p, "d.relogin");
    assert.equal(await sent(p), "reloginStart d");
  }, { reloginStart: { msg: ["errFailed"], kind: "warn" } });

  // ---------- The menu of a row ----------
  for (const key of ["Enter", "Space"]) await test(`menu: ${key} opens it on its first entry, the arrows, Home and End go through it`, A(), async (p) => {
    await go(p, "c.more"); await press(p, key); await at(p, "menu.pin");
    assert.equal(await p.getAttribute('[data-id="c"] .more', "aria-expanded"), "true");
    await press(p, "ArrowDown"); await at(p, "menu.ren");
    await press(p, "End"); await at(p, "menu.del"); await press(p, "ArrowDown"); await at(p, "menu.pin");
    await press(p, "ArrowUp"); await at(p, "menu.del"); await press(p, "Home"); await at(p, "menu.pin");
    assert.equal(await sent(p), "");
  });
  for (const key of ["Escape", "Tab", "Shift+Tab"]) await test(`menu: ${key} closes it and goes back to its button`, A(), async (p) => {
    await go(p, "c.more"); await press(p, "Enter"); await at(p, "menu.pin");
    await press(p, key); await at(p, "c.more");
    assert.equal(await menus(p), 0); assert.equal(await p.getAttribute('[data-id="c"] .more', "aria-expanded"), "false");
    assert.equal(await sent(p), "");
  });
  await test("menu: Enter held down opens it and presses nothing in it", A(), async (p) => {
    await go(p, "c.more"); await hold(p, "Enter"); await at(p, "menu.pin");
    assert.equal(await sent(p), "");
  });
  await test("menu: a click next to it only closes it; it is inside the popup for every row", MANY(), async (p) => {
    for (const x of MANY()) {
      await p.locator(`[data-id="${x.id}"] .more`).click();
      const s = await p.evaluate(() => { const r = document.querySelector(".menu").getBoundingClientRect(); return r.top >= 0 && r.left >= 0 && r.right <= 380 && r.bottom <= document.body.clientHeight; });
      assert(s, x.id);
      await p.mouse.click(60, 300); assert.equal(await menus(p), 0);
    }
    assert.equal(await sent(p), "");
  });
  await test("menu: a change from elsewhere waits until it is closed", A(), async (p) => {
    await go(p, "c.more"); await press(p, "Enter"); await at(p, "menu.pin");
    await sw.evaluate(async () => { const { accounts } = await chrome.storage.local.get("accounts"); accounts[4].name = "from elsewhere"; await chrome.storage.local.set({ accounts }); });
    await settle(p); await at(p, "menu.pin");
    await press(p, "Escape"); await p.waitForFunction(() => document.querySelector('[data-id="e"] .sub').textContent.includes("from elsewhere"));
    await at(p, "c.more");
  });

  // ---------- Pinning and the order ----------
  for (const key of ["Enter", "Space"]) await test(`pin: ${key} moves the row to the top and back, the focus stays on its menu button`, A(), async (p) => {
    await pick(p, "c", "pin", key);
    await rowsAre(p, "cabde"); await at(p, "c.more");
    assert.equal((await stored()).find((x) => x.id === "c").pinned, true);
    assert.equal(await p.locator('[data-id="c"] .pinmark').count(), 1);
    await press(p, key); await at(p, "menu.pin");
    assert.equal(await p.textContent(".menu .pin"), await p.evaluate(() => t("unpin")));
    await press(p, key);
    await rowsAre(p, "abcde"); await at(p, "c.more");
    assert.equal(await p.locator(".pinmark").count(), 0);
    assert.equal(await sent(p), "pin c,pin c");
  });
  await test("pin: the mark is seen on the row, also in choose mode, where the menu is not", A().map((x) => (x.id === "e" ? { ...x, pinned: true } : x)), async (p) => {
    const seen = (sel) => p.evaluate((sel) => { const r = document.querySelector(sel)?.getBoundingClientRect(); return !!r && r.width > 8 && r.height > 8; }, sel);
    assert.equal(await rowsOf(p), "eabcd");
    assert(await seen('[data-id="e"] .pinmark'));
    await go(p, "heroMove"); await press(p, "Enter"); await p.waitForSelector(".acc.pickable");
    assert(await seen('[data-id="e"] .pinmark'));
    assert.equal(await p.locator(".acc .more").count(), 0);
    assert((await spoken(p, '[data-id="e"] .pickbtn')).name.endsWith("TestEcho#E5"));
  });
  await test("order: up and down move the row, the focus goes with it, and the list stays that way", A(), async (p) => {
    await pick(p, "c", "up"); await rowsAre(p, "acbde"); await at(p, "c.more");
    await pick(p, "c", "up"); await rowsAre(p, "cabde"); await at(p, "c.more");   // also above the account with the link
    await pick(p, "d", "down"); await rowsAre(p, "cabed"); await at(p, "d.more");
    await p.reload(); await rowsAre(p, "cabed");
  });
  await test("order: the ends and the line below the pinned accounts cannot be crossed", A().map((x) => (x.id === "c" ? { ...x, pinned: true } : x)), async (p) => {
    const off = async (x) => {
      await go(p, `${x}.more`); await press(p, "Enter"); await at(p, "menu.pin");
      const list = await p.evaluate(() => [...document.querySelectorAll(".menu [aria-disabled]")].map((b) => b.className).join(" "));
      await press(p, "Escape"); return list;
    };
    assert.equal(await rowsOf(p), "cabde");
    assert.equal(await off("c"), "up down"); assert.equal(await off("a"), "up"); assert.equal(await off("b"), ""); assert.equal(await off("e"), "down");
    await pick(p, "a", "up"); await at(p, "menu.up");   // greyed out: nothing happens
    assert.equal(await sent(p), "");
  });
  await test("order: after a search the row goes past the next one that is seen", MANY(), async (p) => {
    await go(p, "search"); await p.keyboard.type("testmore"); await p.waitForFunction(() => document.querySelector('[data-id="a"]').hidden);
    await pick(p, "f", "down"); await rowsAre(p, "abcdegfhijkl");
  });

  await test("menu: the Riot ID is copied, and the row says so for a moment", A(), async (p) => {
    await p.evaluate(() => { navigator.clipboard.writeText = async (x) => { window.copied = x; }; });
    await pick(p, "c", "copy"); await at(p, "c.more");
    const sub = () => p.textContent('[data-id="c"] .sub');
    assert.equal(await p.evaluate(() => window.copied), "TestCharlie#C3"); assert.equal(await sub(), await p.evaluate(() => t("copied")));
    await p.waitForTimeout(1800); assert.equal(await sub(), "note c"); assert.equal(await sent(p), "");
  });

  // ---------- Dragging ----------
  // From the middle of one row to the middle of another, as a hand does it.
  async function dragRow(p, from, to, drop = true) {
    const mid = async (x) => { const r = await p.locator(`[data-id="${x}"]`).boundingBox(); return r.y + r.height / 2; };
    const [y0, y1] = [await mid(from), await mid(to)];
    await p.mouse.move(120, y0); await p.mouse.down(); await p.mouse.move(120, y1 + Math.sign(y1 - y0) * 4, { steps: 12 });
    if (drop) await p.mouse.up();
  }
  await test("drag: a row goes where it is dropped, and dropping does not switch to it", A(), async (p) => {
    await dragRow(p, "e", "b"); await rowsAre(p, "aebcd"); assert.equal(await idsOf(), "aebcd");
    await dragRow(p, "a", "d"); await rowsAre(p, "ebcda");
    await dragRow(p, "e", "a"); await rowsAre(p, "bcdae");   // to the very end, and back to the top
    await dragRow(p, "e", "b"); await rowsAre(p, "ebcda");
    assert.equal(await sent(p), "reorder,reorder,reorder,reorder");
    await p.locator('[data-id="c"]').click({ position: { x: 100, y: 20 } }); await settle(p);
    assert.equal(await sent(p), "reorder,reorder,reorder,reorder,switch c", "a click still switches");
  });
  await test("drag: pinned rows and the others do not mix; a small movement is a click", A().map((x) => (x.id === "c" ? { ...x, pinned: true } : x)), async (p) => {
    assert.equal(await rowsOf(p), "cabde");
    await dragRow(p, "e", "c"); await rowsAre(p, "ceabd");
    await dragRow(p, "c", "b"); await settle(p); assert.equal(await rowsOf(p), "ceabd"); assert.equal(await sent(p), "reorder");
    const r = await p.locator('[data-id="a"]').boundingBox();
    await p.mouse.move(120, r.y + 20); await p.mouse.down(); await p.mouse.move(121, r.y + 22); await p.mouse.up(); await settle(p);
    assert.equal(await sent(p), "reorder,switch a");
  });
  await test("drag: a change from elsewhere does not redraw under the row, and a search leaves the order alone", MANY(), async (p) => {
    await dragRow(p, "c", "e", false);
    await sw.evaluate(async () => { const { accounts } = await chrome.storage.local.get("accounts"); accounts[4].name = "from elsewhere"; await chrome.storage.local.set({ accounts }); });
    await settle(p); assert.equal(await p.locator(".acc.dragging").count(), 1);
    await p.mouse.up(); await rowsAre(p, "abdecfghijkl"); assert((await p.textContent('[data-id="e"] .sub')).includes("from elsewhere"));
    await go(p, "search"); await p.keyboard.type("testmore"); await p.waitForFunction(() => document.querySelector('[data-id="a"]').hidden);
    await dragRow(p, "g", "i", false); assert.equal(await p.locator(".acc.dragging").count(), 0);
  });
  await test("Link Xbox with a single account starts at once", A().slice(1, 2), async (p) => {
    await go(p, "heroMove"); await press(p, "Enter"); await settle(p); assert.equal(await sent(p), "moveTo b");
  }, { moveTo: null });
  await test("drag: letting go outside the list ends it, and the flag picture is not dragged by itself", A(), async (p) => {
    const r = await p.locator('[data-id="c"]').boundingBox();
    await p.evaluate(() => {   // pressed on a row, then back over the list without the button: the release was elsewhere
      const li = document.querySelector('[data-id="c"]'), y = li.getBoundingClientRect().top + 20;
      li.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, clientX: 120, clientY: y, buttons: 1, pointerId: 1, pointerType: "mouse" }));
    });
    await p.mouse.move(120, r.y + 60, { steps: 4 });
    assert.equal(await p.locator(".acc.dragging").count(), 0);
    assert.equal(await p.evaluate(() => document.querySelector('[data-id="c"]').dispatchEvent(new DragEvent("dragstart", { bubbles: true, cancelable: true }))), false);
  });
  await test("the right mouse button opens the menu of the row", A(), async (p) => {
    await p.locator('[data-id="c"]').click({ button: "right", position: { x: 100, y: 20 } });
    assert.equal(await p.getAttribute('[data-id="c"] .more', "aria-expanded"), "true"); assert.equal(await sent(p), "");
  });

  // ---------- Editing a note ----------
  for (const key of ["Enter", "Space"]) await test(`note: ${key} opens it, Enter saves, the focus is back on the button`, A(), async (p) => {
    await pick(p, "c", "ren", key); await at(p, "c.input");
    assert.equal(await p.inputValue(".memo-edit input"), "note c");
    await p.keyboard.type("new note"); await press(p, "Enter");
    await at(p, "c.more"); await settle(p); await at(p, "c.more");
    assert.equal(await noteOf("c"), "new note");
    assert.equal(await p.locator(".memo-edit").count(), 0);
    assert.equal(await sent(p), "rename c");
  });
  await test("note: Escape keeps the old one, from the field and from its buttons", A(), async (p) => {
    for (const tabs of [0, 1, 2]) {
      await pick(p, "c", "ren"); await at(p, "c.input"); await p.keyboard.type("zzz");
      for (let i = 0; i < tabs; i++) await press(p, "Tab");
      await press(p, "Escape"); await at(p, "c.more");
    }
    assert.equal(await sent(p), "");
  });
  await test("note: the save and cancel buttons", A(), async (p) => {
    await pick(p, "c", "ren"); await at(p, "c.input"); await p.keyboard.type("no");
    await press(p, "Tab"); await at(p, "c.ok"); await press(p, "Tab"); await at(p, "c.no"); await press(p, "Enter"); await at(p, "c.more");
    assert.equal(await noteOf("c"), "note c");
    await pick(p, "c", "ren"); await at(p, "c.input"); await p.keyboard.type("yes"); await press(p, "Tab", "Space"); await at(p, "c.more");
    assert.equal(await noteOf("c"), "yes");
  });
  await test("note: leaving it with Tab or Shift+Tab keeps what was typed and the focus goes on", A(), async (p) => {
    await pick(p, "b", "ren"); await at(p, "b.input"); await p.keyboard.type("one");
    await press(p, "Tab", "Tab", "Tab"); await settle(p); await at(p, "c.go");
    assert.equal(await noteOf("b"), "one");
    await pick(p, "c", "ren"); await at(p, "c.input"); await p.keyboard.type("two");
    await press(p, "Shift+Tab"); await settle(p); await at(p, "b.more");
    assert.equal(await noteOf("c"), "two");
  });
  await test("note: arrow keys stay in the field", A(), async (p) => {
    await pick(p, "c", "ren"); await at(p, "c.input"); await press(p, "ArrowDown", "ArrowUp"); await at(p, "c.input");
    await press(p, "Tab", "ArrowDown"); await at(p, "c.ok");
  });
  await test("note: Enter that ends a composed character does not save yet", A(), async (p) => {
    await pick(p, "c", "ren"); await at(p, "c.input");
    await p.evaluate(() => document.activeElement.addEventListener("keydown", (e) => { (window.composing ||= []).push(e.isComposing); }));
    const cdp = await ctx.newCDPSession(p);
    await cdp.send("Input.imeSetComposition", { text: "한", selectionStart: 1, selectionEnd: 1 });
    const seen = await p.evaluate(() => { const e = new KeyboardEvent("keydown", { key: "Enter", isComposing: true, bubbles: true, cancelable: true }); document.activeElement.dispatchEvent(e); return document.querySelectorAll(".memo-edit").length; });
    assert.equal(seen, 1); await settle(p); await at(p, "c.input");
    await cdp.send("Input.insertText", { text: "한" }); await press(p, "Enter"); await at(p, "c.more");
    assert.equal(await noteOf("c"), "한");
  });

  // ---------- Deleting ----------
  for (const key of ["Enter", "Space"]) await test(`delete: ${key} in the menu deletes at once, the focus goes to the next row, and it can be undone`, A(), async (p) => {
    await pick(p, "c", "del", key); await rowsAre(p, "abde"); await at(p, "d.more");
    assert.equal(await idsOf(), "abde"); assert.equal(await menus(p), 0);
    assert.equal(await sent(p), "remove c");
    await p.focus("#undo button"); await press(p, key); await rowsAre(p, "abcde"); await at(p, "c.go");
    assert.equal(await idsOf(), "abcde"); assert.equal(await sent(p), "remove c,undoRemove");
  });
  await test("delete: Enter held down deletes one account and opens no other menu", A(), async (p) => {
    await go(p, "c.more"); await press(p, "Enter", "End"); await at(p, "menu.del");
    await hold(p, "Enter"); await settle(p);
    assert.equal(await idsOf(), "abde"); await at(p, "d.more"); assert.equal(await menus(p), 0);
  });
  await test("delete: after the last row the focus goes to the row above", A(), async (p) => {
    await pick(p, "e", "del"); await rowsAre(p, "abcd"); await at(p, "d.more");
  });
  await test("delete: after the only account the focus is on the first-run title", A().slice(2, 3), async (p) => {
    await pick(p, "c", "del"); await at(p, "h2"); await press(p, "Enter"); await settle(p);
    assert.equal(await sent(p), "remove c");
  });
  await test("delete: the only match of a search leads back to the search field", MANY(), async (p) => {
    await go(p, "search"); await p.keyboard.type("testmore3"); await press(p, "Tab"); await at(p, "i.go");
    await pick(p, "i", "del"); await at(p, "search"); await settle(p); await at(p, "search");
    assert.equal((await stored()).length, 11);
  });

  // Chrome closes the popup on an Escape the page did not handle. The popup is open as a page here, so this looks at
  // whether the key was handled.
  await test("Escape is handled while a note is edited or a menu is open, and left to Chrome otherwise", A(), async (p) => {
    await p.evaluate(() => addEventListener("keydown", (e) => { window.handled = e.defaultPrevented; }, true));
    await p.evaluate(() => { const stop = Event.prototype.preventDefault; Event.prototype.preventDefault = function () { if (this.type === "keydown") window.handled = true; return stop.call(this); }; });
    const escape = async () => { await press(p, "Escape"); return p.evaluate(() => window.handled); };
    await go(p, "c.more"); assert.equal(await escape(), false);
    await press(p, "Enter"); await at(p, "menu.pin"); assert.equal(await escape(), true); await at(p, "c.more");
    await pick(p, "c", "ren"); await at(p, "c.input"); assert.equal(await escape(), true); await at(p, "c.more");
    assert.equal(await escape(), false);
  });

  // ---------- Choosing where Game Pass goes ----------
  await test("choose mode: Tab and arrows reach only rows that can take the link, Enter picks one", A(), async (p) => {
    await go(p, "heroMove"); await press(p, "Enter"); await p.waitForSelector(".acc.pickable");
    await go(p, "b.pickbtn"); await press(p, "Tab"); await at(p, "c.pickbtn"); await press(p, "ArrowDown"); await at(p, "e.pickbtn");
    await press(p, "ArrowUp"); await at(p, "c.pickbtn"); await hold(p, "Enter");
    await at(p, "pageTitle");   // asked first; Enter held down does not answer
    assert.equal(await sent(p), "");
    await go(p, "moveGo"); await press(p, "Enter");
    await settle(p); await at(p, "c.go");   // it did not work: the list is back, on the same row
    assert.equal(await sent(p), "moveTo c");
  }, { moveTo: { msg: ["errFailed"], kind: "warn" } });

  await test("the question before a move: Escape goes back to the row, Cancel to the start, and the switch is kept", A(), async (p) => {
    await go(p, "heroMove"); await press(p, "Enter"); await p.waitForSelector(".acc.pickable");
    await go(p, "c.pickbtn"); await press(p, "Enter"); await at(p, "pageTitle");
    const text = await p.textContent("#confirmPage");
    assert(text.includes("TestAlpha") && text.includes("TestCharlie"), text);
    await press(p, "Escape"); await at(p, "c.pickbtn");
    await press(p, "Enter"); await at(p, "pageTitle"); await press(p, "Tab", "Space"); await settle(p);
    assert.equal(await sw.evaluate(async () => (await chrome.storage.local.get("reloginAuto")).reloginAuto), true);
    await go(p, "moveNo"); await press(p, "Enter"); await at(p, "heroMove");
    assert.equal(await p.locator(".acc.pickable").count(), 0);
    assert.equal(await sent(p), "setReloginAuto");
  });
  await test("with one place to go the question comes at once", A().slice(0, 2), async (p) => {
    await go(p, "heroMove"); await press(p, "Enter"); await at(p, "pageTitle"); await press(p, "Escape"); await at(p, "heroMove");
    assert.equal(await sent(p), "");
  });

  const past = [{ at: 1, from: "TestCharlie#C3", to: "TestAlpha#A1" }];
  await test("the account the link was on before: one press to the question, Escape goes back to the button", A(), async (p) => {
    assert.equal(await p.textContent(".backline span"), await p.evaluate(() => t("backFrom", "TestCharlie")));
    await go(p, "moveBack"); await press(p, "Enter"); await at(p, "pageTitle");
    assert((await p.textContent("#confirmPage .to")).includes("TestCharlie"));
    await press(p, "Escape"); await at(p, "moveBack"); await press(p, "Enter"); await go(p, "moveGo"); await press(p, "Enter");
    await at(p, "c.go"); assert.equal(await sent(p), "moveTo c");
  }, { moveTo: { msg: ["errFailed"], kind: "warn" } }, { moves: past });

  // ---------- A move under way, undo, renewing ----------
  const move = (step, more = {}) => ({ move: { step, from: "a", to: "b", fromLabel: "TestAlpha#A1", label: "TestBravo#B2", at: Date.now(), ...more } });
  await test("a move under way shows its step instead of the Game Pass card", A(), async (p) => {
    assert.equal(await p.textContent('.steps [aria-current="step"]'), `2${await p.evaluate(() => t("stepLink"))}`);
    assert.equal(await p.locator(".steps .d").count(), 1);
    await go(p, "heroMove");
  }, {}, move("link"));
  await test("a finished move asks whether to sign in again; Later ends it", A(), async (p) => {
    await go(p, "moveLater"); await press(p, "Enter"); await p.waitForSelector(".steps", { state: "detached" });
    assert.equal(await sent(p), "moveStop");
    assert.equal(await sw.evaluate(async () => (await chrome.storage.local.get("move")).move), undefined);
  }, {}, move("done", { kept: false }));
  await test("a finished move that signed nobody out leaves the popup as it is", A(), async (p) => {
    assert.equal(await p.locator(".steps").count(), 0); await go(p, "heroMove");
  }, {}, move("done", { kept: true }));
  await test("undo puts the deleted account back and the focus on its row", A(), async (p) => {
    await pick(p, "c", "del"); await at(p, "d.more");
    assert.equal(await idsOf(), "abde");
    await p.focus("#undo button"); await press(p, "Enter"); await at(p, "c.go");
    assert.equal(await idsOf(), "abcde");
    assert.equal(await p.locator(".undo").count(), 0);
    assert.equal(await sent(p), "remove c,undoRemove");
  });
  const ending = () => A().map((a) => (a.id === "c" ? { ...a, cookies: a.cookies.map((c) => ({ ...c, expirationDate: Date.now() / 1000 + 86400 * 2 })) } : a));
  await test("sign-ins that end soon are named and renewed with one button", ending(), async (p) => {
    assert.equal(await p.textContent("#soonText"), await p.evaluate(() => t("soonOne", "TestCharlie", 1)));
    await go(p, "renewBtn"); await press(p, "Enter"); await settle(p);
    assert.equal(await sent(p), "renewExpiring");
  }, { renewExpiring: { renewed: 1, failed: 0, msg: [["msgRenewed", 1]], kind: "ok" } });

  // ---------- Settings, past moves, first use ----------
  await test("settings: opened and left with the keyboard, switches and theme take effect", A(), async (p) => {
    await go(p, "settingsBtn"); await hold(p, "Enter"); await at(p, "pageTitle");
    await press(p, "Escape"); await at(p, "settingsBtn"); await press(p, "Enter"); await at(p, "pageTitle");
    for (const [value, want] of [["light", "light"], ["dark", "dark"]]) {
      await p.focus(`[data-theme-value="${value}"]`); await press(p, "Enter");
      await p.waitForFunction((want) => document.documentElement.dataset.theme === want, want);
      await p.waitForFunction((value) => document.querySelector(`[data-theme-value="${value}"]`).getAttribute("aria-pressed") === "true", value);
    }
    await go(p, "autoSave"); await press(p, "Space"); await settle(p);
    assert.equal(await sw.evaluate(async () => (await chrome.storage.local.get("autoSave")).autoSave), false);
    assert.equal(await sent(p), "setTheme,setTheme,setAutoSave");
    await sw.evaluate(() => chrome.storage.local.set({ theme: "system" }));
  });
  await test("past moves: listed, cleared after a second press, and Escape goes back to the settings", A(), async (p) => {
    await go(p, "settingsBtn"); await press(p, "Enter"); await go(p, "historyBtn"); await press(p, "Enter"); await at(p, "pageTitle");
    assert.equal(await p.locator(".moves li").count(), 2);
    await go(p, "historyClear"); await press(p, "Enter"); assert.equal(await p.locator(".moves li").count(), 2);
    await press(p, "Enter"); await p.waitForSelector(".moves", { state: "detached" });
    await press(p, "Escape"); await at(p, "historyBtn"); await press(p, "Escape"); await at(p, "settingsBtn");
    assert.equal(await sent(p), "history,historyClear,history");
  }, {}, { moves: [{ at: Date.now(), from: "TestAlpha#A1", to: "TestBravo#B2" }, { at: Date.now() - 864e5 * 40, from: null, to: "TestAlpha#A1" }] });
  await test("notes: a file that is not from SwapPass is refused and changes nothing", A(), async (p) => {
    const before = JSON.stringify(await stored());
    await p.setInputFiles("#importFile", { name: "x.json", mimeType: "application/json", buffer: Buffer.from("{}") });
    await p.waitForSelector(".toast.warn");
    assert.equal(JSON.stringify(await stored()), before);
  });
  for (const [n, go1] of [[0, "newLogin"], [1, "newLogin"]]) await test(`first use with ${n} saved: only the guide, and its button adds an account`, A().slice(0, n), async (p) => {
    assert.equal(await p.locator(".todo .d").count(), n);
    assert.equal(await p.locator("#list:visible, #newBtn:visible, #settingsBtn:visible").count(), 0);
    await go(p, "introGo"); await press(p, "Enter"); await settle(p);
    assert.equal(await sent(p), go1);
  }, { newLogin: {} }, { intro: true });
  await test("first use with two saved leads to the question; skipping ends it for good", A().slice(0, 2), async (p) => {
    await go(p, "introGo"); await press(p, "Enter"); await at(p, "pageTitle"); await press(p, "Escape");
    await go(p, "introSkip"); await press(p, "Enter"); await p.waitForSelector("#list:visible");
    assert.equal(await sw.evaluate(async () => (await chrome.storage.local.get("intro")).intro), undefined);
  }, {}, { intro: true });

  await test("the button after a move is white on green in both themes", A(), async (p) => {
    for (const theme of ["dark", "light"]) {
      await p.evaluate((theme) => { document.documentElement.dataset.theme = theme; }, theme);
      assert.equal(await p.evaluate(() => getComputedStyle(document.querySelector("#moveSignIn")).color), "rgb(255, 255, 255)", theme);
    }
  }, {}, move("done", { kept: false }));

  // ---------- What a screen reader gets ----------
  await test("names say what happens and to which account", A(), async (p) => {
    const t = (...a) => p.evaluate((a) => t(...a), a);
    const is = async (sel, name, description) => {
      const s = await spoken(p, sel);
      assert.equal(s.role, "button"); assert.equal(s.name, name);
      if (description) assert.equal(s.description, description);
    };
    await is('[data-id="a"] .go', await t("rowSwitch", "TestAlpha#A1"), "main Game Pass");
    await is('[data-id="b"] .go', await t("rowSwitch", "TestBravo#B2"), `practice · ${await t("subNow")}`);
    await is('[data-id="c"] .more', `${await t("more")} TestCharlie#C3`);
    await is('[data-id="d"] .relogin', `${await t("rowSignIn")} TestDelta#D4`, await t("reloginHint", "TestDelta#D4"));
    assert.notEqual(await t("rowSwitch", "x"), "rowSwitch");
    await go(p, "c.more"); await press(p, "Enter"); await at(p, "menu.pin");
    const box = await spoken(p, ".menu"), entry = await spoken(p, ".menu .del");
    assert.deepEqual([box.role, box.name, entry.role, entry.name], ["menu", `${await t("more")} TestCharlie#C3`, "menuitem", await t("delete")]);
    await press(p, "ArrowDown", "Enter"); await at(p, "c.input");
    const field = await spoken(p, ".memo-edit input");
    assert.equal(field.name, await t("memoEditPlaceholder")); assert.equal(field.description, "TestCharlie#C3");
  });

  await test("the tag of a Riot ID is never cut, the name is", A().map((a) => ({ ...a, info: { ...a.info, riotId: `AVeryLongRiotNameIndeedYes#${a.id}9999` } })), async (p) => {
    const cut = await p.evaluate(() => [...document.querySelectorAll(".rid")].map((x) => { const tag = x.querySelector(".tag").getBoundingClientRect(), box = x.getBoundingClientRect(); return tag.right <= box.right + 0.5 && x.querySelector(".tag").scrollWidth <= Math.ceil(tag.width); }));
    assert(cut.length > 5 && cut.every(Boolean), String(cut));
  });

  // ---------- Redraws, and the mouse as before ----------
  await test("a redraw from elsewhere keeps the focus where it is, and does not take it from the footer", A(), async (p) => {
    const change = () => sw.evaluate(async () => { const { accounts } = await chrome.storage.local.get("accounts"); accounts[4].name = `changed ${Math.random()}`; await chrome.storage.local.set({ accounts }); });
    for (const where of ["c.more", "newBtn"]) {
      await go(p, where);
      await p.evaluate(() => { document.querySelector(".acc").old = true; });
      await change(); await p.waitForFunction(() => !document.querySelector(".acc").old);
      await at(p, where);
    }
  });
  await test("mouse: the menu is there without hovering, clicks work, and no focus ring or focus jump appears", A(), async (p) => {
    const ring = () => p.evaluate(() => document.querySelectorAll("#list :focus-visible, .menu :focus-visible").length);
    const row = p.locator('[data-id="c"]');
    await p.mouse.move(5, 5); assert((await row.locator(".more").boundingBox()).width > 20);
    await row.locator(".more").click(); assert.equal(await ring(), 0);
    await p.locator(".menu .del").click(); await rowsAre(p, "abde");
    assert.equal(await ring(), 0); assert.equal(await here(p), "nothing"); assert.equal(await idsOf(), "abde");
    await p.locator('[data-id="e"]').click({ position: { x: 100, y: 20 } });
    await p.waitForFunction(() => document.querySelector(".acc.now")?.dataset.id === "e" && !document.querySelector("button:disabled"));
    assert.equal(await ring(), 0); assert.equal(await sent(p), "remove c,switch e");
  });

  await ctx.close();
  fs.rmSync(dir, { recursive: true, force: true });
  console.log(failed ? `${failed} failed, ${passed} passed` : `all ${passed} passed`);
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
