// SwapPass popup: renders the UI only and asks background.js to do the work.
const $ = (s) => document.querySelector(s);
const send = (type, data = {}) => chrome.runtime.sendMessage({ type, ...data });

// ---------- Text (_locales/<locale>/messages.json, generated from scripts/locales.json) ----------
const t = (key, ...args) => chrome.i18n.getMessage(key, args.map(String)) || key;
// A message from background.js: one [key, ...args] or an array of them (joined with " · "). An argument { k } is the message for that key.
function tr(m) {
  if (!m) return "";
  if (typeof m === "string") return m;
  if (Array.isArray(m[0])) return m.map(tr).join(" · ");
  const [key, ...args] = m;
  return t(key, ...args.map((x) => (x && typeof x === "object" ? t(x.k) : x)));
}
document.documentElement.lang = chrome.i18n.getUILanguage();
document.querySelectorAll("[data-i18n]").forEach((el) => (el.textContent = t(el.dataset.i18n)));
document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => (el.placeholder = t(el.dataset.i18nPlaceholder)));
document.querySelectorAll("[data-i18n-aria]").forEach((el) => el.setAttribute("aria-label", t(el.dataset.i18nAria)));
document.querySelectorAll("[data-i18n-title]").forEach((el) => { el.title = t(el.dataset.i18nTitle); el.setAttribute("aria-label", el.title); });

let busy = false;
// Results are shown on the page behind the popup (notice.js), where they are easy to see. The toasts here are only
// the fallback for browser pages that take no script, such as the new tab page. The newest is in front; one that came
// before it waits behind and is in front again if it still has time when the newer one is closed.
const TOAST_MS = 8000;
let toasts = [];   // oldest first: { el, key }
function showToasts() {
  toasts.forEach(({ el }, i) => {
    const front = i === toasts.length - 1;
    el.classList.toggle("behind", !front);
    el.inert = !front;
    el.hidden = i < toasts.length - 2;   // only one is seen behind
  });
}
function closeToast(item) {
  clearTimeout(item.timer);
  item.el.remove();
  toasts = toasts.filter((x) => x !== item);
  showToasts();
}
function toast(text, kind = "ok") {
  if (!text) return;
  const key = `${kind}|${text}`;
  toasts.filter((x) => x.key === key).forEach(closeToast);   // the same result again: show it once, from now
  const el = document.createElement("div");
  el.className = `toast ${kind}`;
  el.innerHTML = `<span class="ic">${icon(kind === "ok" ? "check" : "warn")}</span><span class="text">${esc(text)}</span>
    <button title="${esc(t("memoCancel"))}" aria-label="${esc(t("memoCancel"))}">${icon("x", 14)}</button>`;
  const item = { el, key };
  el.querySelector("button").onclick = () => closeToast(item);
  item.timer = setTimeout(() => closeToast(item), TOAST_MS);
  toasts.push(item);
  $("#toasts").append(el);
  showToasts();
  if (kind === "ok" && el.querySelector(".text").offsetHeight < 30) el.classList.add("brief");   // success on one line
}
// Said by screen readers only. A result shown on the page behind the popup would otherwise not be heard here.
const say = (text) => { $("#say").textContent = text; };
const tell = (r) => { if (r?.msg) (r.onPage ? say : toast)(tr(r.msg), r.kind); };
// Progress of running work is written in the header line; render() puts the usual text back.
const progress = (text) => { if (text) $("#current").textContent = text; };
// While work runs, nothing else can be started. The button that started it (from) shows a spinner.
function setBusy(b, from) {
  busy = b;
  document.querySelectorAll("header button, footer button, #hero button, #soon button, .set button, .set input, .pickbtn").forEach((x) => (x.disabled = b));
  document.querySelectorAll(".go").forEach((x) => x.setAttribute("aria-disabled", b));   // not disabled: it keeps the focus
  if (from) from.setAttribute("aria-busy", "true");
  if (!b) document.querySelectorAll("button[aria-busy]").forEach((x) => x.removeAttribute("aria-busy"));
  $("#scanBtn").classList.toggle("spin", b);
  $("#progress").classList.toggle("on", b);
}

async function run(type, data, busyKey, from) {
  setBusy(true, from);
  if (busyKey) progress(t(busyKey));
  try { tell(await send(type, data)); }
  finally { setBusy(false); render(); }
}

// ---------- Pages over the home screen ----------
// Settings, past moves and the question before a move each take the whole popup, with a back button and their own title.
// The home screen stays drawn underneath. Escape goes back too, instead of closing the popup.
const PAGES = {
  settings: { title: "settings", back: () => closePage("#settingsBtn") },
  history: { title: "historyTitle", back: () => { openPage("settings"); $("#historyBtn").focus(); } },
  confirm: { title: "moveTitle", back: () => { closePage("#heroMove"); if (picking) focusRow({ ids: [asked.to], at: MAIN }); } },
};
let page = null;
function openPage(name) {
  page = name;
  document.body.classList.add("on-page");
  document.querySelectorAll(".pagebody").forEach((x) => (x.hidden = x.id !== `${name}Page`));
  $("#pageFoot").hidden = name !== "confirm";
  $("#pageTitle").textContent = t(PAGES[name].title);
  $("#page").scrollTop = 0;
  $("#pageTitle").focus();   // not a button, so that Enter held down does not press one
}
function closePage(focus) {
  page = null;
  document.body.classList.remove("on-page");
  document.activeElement.blur();   // it was on the page that is gone
  if (focus) $(focus)?.focus();
}
$("#pageBack").onclick = () => PAGES[page].back();
document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape" || !page || e.isComposing) return;
  e.preventDefault();
  if (!busy) PAGES[page].back();
});

// Phosphor Icons (Regular, MIT), 256 x 256 paths. pinned is the Fill weight of PushPin: a pinned account shows its pin
// filled, so the state reads at a glance and the button that takes it back looks pressed.
const ICONS = {
  pin: "M235.32,81.37,174.63,20.69a16,16,0,0,0-22.63,0L98.37,74.49c-10.66-3.34-35-7.37-60.4,13.14a16,16,0,0,0-1.29,23.78L85,159.71,42.34,202.34a8,8,0,0,0,11.32,11.32L96.29,171l48.29,48.29A16,16,0,0,0,155.9,224c.38,0,.75,0,1.13,0a15.93,15.93,0,0,0,11.64-6.33c19.64-26.1,17.75-47.32,13.19-60L235.33,104A16,16,0,0,0,235.32,81.37ZM224,92.69h0l-57.27,57.46a8,8,0,0,0-1.49,9.22c9.46,18.93-1.8,38.59-9.34,48.62L48,100.08c12.08-9.74,23.64-12.31,32.48-12.31A40.13,40.13,0,0,1,96.81,91a8,8,0,0,0,9.25-1.51L163.32,32,224,92.68Z",
  pinned: "M235.33,104l-53.47,53.65c4.56,12.67,6.45,33.89-13.19,60A15.93,15.93,0,0,1,157,224c-.38,0-.75,0-1.13,0a16,16,0,0,1-11.32-4.69L96.29,171,53.66,213.66a8,8,0,0,1-11.32-11.32L85,159.71l-48.3-48.3A16,16,0,0,1,38,87.63c25.42-20.51,49.75-16.48,60.4-13.14L152,20.7a16,16,0,0,1,22.63,0l60.69,60.68A16,16,0,0,1,235.33,104Z",
  warn: "M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm0,192a88,88,0,1,1,88-88A88.1,88.1,0,0,1,128,216Zm16-40a8,8,0,0,1-8,8,16,16,0,0,1-16-16V128a8,8,0,0,1,0-16,16,16,0,0,1,16,16v40A8,8,0,0,1,144,176ZM112,84a12,12,0,1,1,12,12A12,12,0,0,1,112,84Z",
  arrow: "M221.66,133.66l-72,72a8,8,0,0,1-11.32-11.32L196.69,136H40a8,8,0,0,1,0-16H196.69L138.34,61.66a8,8,0,0,1,11.32-11.32l72,72A8,8,0,0,1,221.66,133.66Z",
  out: "M224,104a8,8,0,0,1-16,0V59.32l-66.33,66.34a8,8,0,0,1-11.32-11.32L196.68,48H152a8,8,0,0,1,0-16h64a8,8,0,0,1,8,8Zm-40,24a8,8,0,0,0-8,8v72H48V80h72a8,8,0,0,0,0-16H48A16,16,0,0,0,32,80V208a16,16,0,0,0,16,16H176a16,16,0,0,0,16-16V136A8,8,0,0,0,184,128Z",
  pencil: "M227.31,73.37,182.63,28.68a16,16,0,0,0-22.63,0L36.69,152A15.86,15.86,0,0,0,32,163.31V208a16,16,0,0,0,16,16H92.69A15.86,15.86,0,0,0,104,219.31L227.31,96a16,16,0,0,0,0-22.63ZM92.69,208H48V163.31l88-88L180.69,120ZM192,108.68,147.31,64l24-24L216,84.68Z",
  trash: "M216,48H176V40a24,24,0,0,0-24-24H104A24,24,0,0,0,80,40v8H40a8,8,0,0,0,0,16h8V208a16,16,0,0,0,16,16H192a16,16,0,0,0,16-16V64h8a8,8,0,0,0,0-16ZM96,40a8,8,0,0,1,8-8h48a8,8,0,0,1,8,8v8H96Zm96,168H64V64H192ZM112,104v64a8,8,0,0,1-16,0V104a8,8,0,0,1,16,0Zm48,0v64a8,8,0,0,1-16,0V104a8,8,0,0,1,16,0Z",
  check: "M229.66,77.66l-128,128a8,8,0,0,1-11.32,0l-56-56a8,8,0,0,1,11.32-11.32L96,188.69,218.34,66.34a8,8,0,0,1,11.32,11.32Z",
  plus: "M224,128a8,8,0,0,1-8,8H136v80a8,8,0,0,1-16,0V136H40a8,8,0,0,1,0-16h80V40a8,8,0,0,1,16,0v80h80A8,8,0,0,1,224,128Z",
  next: "M181.66,133.66l-80,80a8,8,0,0,1-11.32-11.32L164.69,128,90.34,53.66a8,8,0,0,1,11.32-11.32l80,80A8,8,0,0,1,181.66,133.66Z",
  x: "M205.66,194.34a8,8,0,0,1-11.32,11.32L128,139.31,61.66,205.66a8,8,0,0,1-11.32-11.32L116.69,128,50.34,61.66A8,8,0,0,1,61.66,50.34L128,116.69l66.34-66.35a8,8,0,0,1,11.32,11.32L139.31,128Z",
};
const icon = (n, size = 16) => `<svg width="${size}" height="${size}" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="${ICONS[n]}"/></svg>`;

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function splitId(a) {
  const rid = a.info?.riotId;
  if (!rid) return { name: a.name || t("noInfo"), tag: "" };
  const i = rid.lastIndexOf("#");
  return { name: rid.slice(0, i), tag: rid.slice(i) };
}
const ridHtml = (a) => { const { name, tag } = splitId(a); return `${esc(name)}<span class="tag">${esc(tag)}</span>`; };
const labelOf = (a) => a.info?.riotId || a.name || t("accountFallback");

// Flag icon. Riot gives two values: the country the account is registered in, and a region that for some
// accounts is a game server (BR1) rather than a country. The country is shown when it has a flag, because the
// server of one game says little about the account. Codes without a flag (AP, ...) are shown as text.
function serverBadge(a) {
  const { country, region } = a.info || {};
  const code = (country && flagOf(country) ? country : null) || region || country;
  if (!code) return "";
  const flag = flagOf(code);
  const title = t("regionTitle", code);
  return flag
    ? `<img class="flag" src="flags/${flag}.svg" alt="${esc(code)}" title="${esc(title)}">`
    : `<span class="flag code" title="${esc(title)}">${esc(code)}</span>`;
}

// A hint when the saved sign-in will not last: the session cookie expires within three days, or it has no
// expiry date at all (a browser-session cookie, set when "Stay signed in" was not checked at sign-in).
const sessionCookie = (a) => a.cookies?.find((x) => x.name === "ssid");
const isTemporary = (a) => { const c = sessionCookie(a); return !!c && (c.session || !c.expirationDate); };

function sessionNote(a) {
  const c = sessionCookie(a);
  if (!c || a.info?.ok === false) return null;
  if (isTemporary(a)) return { text: t("sessTemp"), hint: t("sessTempHint") };
  const days = Math.floor((c.expirationDate * 1000 - Date.now()) / 864e5);
  if (days > 3) return null;
  return { text: days <= 0 ? t("sessToday") : t("sessDays", days), hint: t("sessDaysHint") };
}

// A saved sign-in Riot no longer accepts (ended, or signed out when Game Pass moved): its row signs in again.
const needsSignIn = (a) => a.info?.ok === false && (a.info.error === "expired" || a.info.error === "signedOut");

// Why a check failed.
const errorText = (e) => t(e === "expired" ? "errExpired" : "errFailed");

// Only a Game Pass link gets a chip; the other states are words (and a dot) on the second line.
const gpChip = (a) => (a.info?.ok !== false && a.info?.xbox ? '<span class="chip"><span class="dot" aria-hidden="true"></span>Game Pass</span>' : "");

// The second line of a row: the account's details, then its state.
function sublineHtml(a, isNow, note) {
  const inf = a.info;
  if (inf && !inf.ok) {
    const msg = inf.error === "signedOut" ? t("errSignedOut") : inf.error === "expired" ? t("errExpiredLong") : errorText(inf.error);
    return `<div class="sub warn"><span class="d" aria-hidden="true"></span><span>${esc(msg)}</span></div>`;
  }
  const parts = [a.name || a.loginName || inf?.username || (inf ? "" : t("tapToLoad"))];
  if (isNow) parts.push(t("subNow"));
  else if (!inf && a.name) parts.push(t("pillUnknown"));
  const text = parts.filter(Boolean).join(" · ");
  const soon = note ? `<span class="soon">${text ? " · " : ""}${esc(note.text)}</span>` : "";
  return `<div class="sub${isNow ? " now" : ""}">${isNow ? '<span class="d" aria-hidden="true"></span>' : ""}<span>${esc(text)}${soon}</span></div>`;
}

// From SEARCH_AT accounts the popup turns dense (one line per account, a tighter footer) and shows a search field.
const SEARCH_AT = 10;

let moving = null;    // a move of the Game Pass link under way (status.move), or a finished one that still asks something
let asked = null;     // the move the confirm page asks about: { to: account id }
let picking = false;  // choose mode: the account list picks where the link goes
// Where the link can go: every account but the one that has it, if its saved sign-in still works.
const targetsOf = (accounts, linked) => accounts.filter((a) => a !== linked && a.info?.ok !== false);

const linkedOf = (accounts) => accounts.find((a) => a.info?.ok !== false && a.info?.xbox);

// The card has one button: it turns the account list into the picker ("Move to another account", or "Link Xbox"
// when no account has it).
const moveButton = (linked, size) => `<button class="btn2 fill main" id="heroMove"><span>${esc(t(linked ? "heroMove" : "heroLinkXbox"))}</span>${icon("arrow", size)}</button>`;
function wireMove(hero, accounts) {
  const mv = hero.querySelector("#heroMove");
  if (mv) { mv.disabled = busy; mv.onclick = () => choose(accounts, true); }
}
function choose(accounts, on) {
  if (busy) return;
  const linked = linkedOf(accounts), targets = targetsOf(accounts, linked);
  if (on && linked && targets.length === 1) return askMove(linked, targets[0]);   // only one place it can go
  picking = on;
  render();
}

// Before the link leaves an account: which one Riot signs out, which one gets it, and whether to sign in again at once.
function askMove(from, to) {
  asked = { to: to.id };
  const side = (a, cls, mark, text) => {
    const { name, tag } = splitId(a);
    return `<div class="${cls}"><span class="ft">${serverBadge(a)}</span><b>${esc(name)}</b>${tag ? `<small>${esc(tag)}</small>` : ""}<small class="${mark}">${esc(text)}</small></div>`;
  };
  $("#confirmPage").innerHTML = `
    <div class="fromto">${side(from, "from", "warn", t("moveSignsOut"))}${icon("arrow", 22)}${side(to, "to", "good", t("labelGamePass"))}</div>
    <div class="warnbox"><span><b>${esc(t("moveQuitGame", splitId(from).name))}</b><br>${esc(t("moveQuitWhy"))}</span></div>
    <div class="set"><label><span>${esc(t("reloginAutoLabel"))}<small>${esc(t("reloginAutoHint"))}</small></span><input class="reloginAuto" type="checkbox"${reloginAuto ? " checked" : ""}></label></div>`;
  $("#confirmPage .reloginAuto").onchange = setReloginAuto;
  openPage("confirm");
}
$("#moveGo").onclick = (e) => {
  if (!asked) return;
  if (e.detail === 0) focusNext = { ids: [asked.to], at: MAIN };   // if it does not work, the list is back on this row
  moveTo(asked.to, e.currentTarget);
};
$("#moveNo").onclick = () => { picking = false; closePage(); render().then(() => $("#heroMove")?.focus()); };

// The three steps of a move, the same as on Riot's page (guide.js). at: the step under way.
const STEPS = ["stepUnlink", "stepLink", "stepSignIn"];
const stepsHtml = (at) => `<ol class="steps">${STEPS.map((k, i) => `<li class="${i < at ? "d" : i === at ? "on" : ""}"${i === at ? ' aria-current="step"' : ""}><i>${i < at ? "✓" : i + 1}</i>${esc(t(k))}</li>`).join("")}</ol>`;
const labelText = (l) => (l && typeof l === "object" ? t(l.k) : l || t("accountFallback"));
// A finished move is only shown while it still asks whether to sign in again to the account Riot signed out.
const asksSignIn = (m) => m?.step === "done" && !!m.from && m.kept === false;
function renderMoving(hero) {
  const from = labelText(moving.fromLabel), to = labelText(moving.label), ask = asksSignIn(moving);
  const [at, text] = ask ? [2, t("stepAskSignIn", from)]
    : { unlinking: [0, t("guideUnlinking", from)], unlink: [0, t("guideUnlinkTitle")], keeping: [1, t("guideKeeping", from)],
        pick: [1, t("guidePick")] }[moving.step] || [1, t("stepLinking", to)];
  hero.className = "hero moving";
  hero.innerHTML = `${moving.from ? stepsHtml(at) : ""}<div class="say" role="status">${esc(text)}</div>${ask
    ? `<div class="two"><button class="line" id="moveLater">${esc(t("guideLater"))}</button><button class="solid" id="moveSignIn">${esc(t("reloginBtn"))}</button></div>`
    : `<button class="line" id="heroMove">${esc(t("heroMoveGoing"))}</button>`}`;
  hero.querySelectorAll("button").forEach((b) => { b.disabled = busy; });
  if (ask) {
    hero.querySelector("#moveLater").onclick = async () => { await send("moveStop"); render(); };
    hero.querySelector("#moveSignIn").onclick = (e) => run("moveRelogin", {}, "switching", e.currentTarget);
  } else hero.querySelector("#heroMove").onclick = (e) => go("moveStart", {}, e.currentTarget);   // brings the guide back
}

// The first-use guide (status.intro): save an account, save a second one, move Game Pass. The step to do now has the
// button. With automatic saving off, a sign-in that is not saved yet is saved with the same button.
function renderIntro(hero, accounts, canSave) {
  const at = Math.min(accounts.length, 2);
  const step = (i, title, detail) => `<li class="${i < at ? "d" : i === at ? "on" : ""}"${i === at ? ' aria-current="step"' : ""}><i>${i < at ? "✓" : i + 1}</i><span><b>${esc(title)}</b><small>${esc(detail)}</small></span></li>`;
  const save = canSave && at < 2;
  hero.className = "hero empty first";
  hero.innerHTML = `<span class="halo"><img class="xiu" src="art/xiu-empty.webp" width="112" height="112" alt=""></span>
    <h2 tabindex="-1">${esc(t(["introTitle1", "introTitle2", "introTitle3"][at]))}</h2><p>${esc(t(["introBody1", "introBody2", "introBody3"][at]))}</p>
    <ol class="todo">${step(0, t("introStep1"), t("introGo1"))}${step(1, t("introStep2"), t("introNote2"))}${step(2, t("moveTitle"), t("stepLinkNote"))}</ol>
    <button class="solid" id="introGo">${esc(t(save ? "saveCurrent" : ["introGo1", "addAccount", "introGo3"][at]))}</button>
    <button class="skip" id="introSkip">${esc(t("introSkip"))}</button>`;
  hero.querySelectorAll("button").forEach((b) => { b.disabled = busy; });
  hero.querySelector("#introGo").onclick = (e) => (save ? saveCurrent(e.currentTarget) : at < 2 ? addAccount(e.currentTarget) : choose(accounts, true));
  hero.querySelector("#introSkip").onclick = async () => { await send("introEnd"); render(); };
}

// Nothing saved yet: the ways to begin. They do what the footer's buttons do, which are hidden meanwhile.
function renderStart(hero, canSave) {
  const way = (id, i, title, detail) => `<button class="way" id="${id}"><span class="tile">${icon(i, 18)}</span><span class="grow"><b>${esc(title)}</b><small>${esc(detail)}</small></span>${icon("next", 16)}</button>`;
  hero.className = "hero empty first";
  hero.innerHTML = `<span class="halo"><img class="xiu" src="art/xiu-empty.webp" width="116" height="116" alt=""></span>
    <h2>${esc(t("heroEmptyTitle"))}</h2><p>${esc(t(autoOn ? "heroEmptyBodyAuto" : "heroEmptyBody"))}</p>
    <div class="ways">${canSave ? way("waySave", "check", t("saveCurrent"), t("currentUnsaved")) : ""}${way("wayAdd", "plus", t("addAccount"), t("wayAddHint"))}</div>`;
  hero.querySelectorAll(".way").forEach((b) => { b.disabled = busy; });
  hero.querySelector("#wayAdd").onclick = (e) => addAccount(e.currentTarget);
  if (canSave) hero.querySelector("#waySave").onclick = (e) => saveCurrent(e.currentTarget);
}

function renderHero(accounts, dense, canSave) {
  const hero = $("#hero");
  const linked = linkedOf(accounts);
  if (moving) return renderMoving(hero);
  if (picking) {
    // Choose mode: the card only says what to do; the rows below carry the buttons.
    hero.className = linked ? "hero picking" : "hero empty picking";
    hero.innerHTML = `
      <div class="pick-top"><div class="pick-k">${esc(t(linked ? "heroMovePick" : "heroLinkPick"))}</div><button class="btn2 line" id="pickCancel">${esc(t("memoCancel"))}</button></div>
      <p class="pick-note">${esc(t("heroMoveNote"))}</p>`;
    hero.querySelector("#pickCancel").onclick = () => choose(accounts, false);
    return;
  }
  if (!linked) {
    if (!accounts.length) return renderStart(hero, canSave);
    // Accounts but no link: a quiet notice.
    hero.className = "hero empty";
    hero.innerHTML = `<b>${esc(t("heroNoneTitle"))}</b>${esc(t("heroNoneBody"))}${targetsOf(accounts, null).length ? `<div class="go-row">${moveButton(null, 15)}</div>` : ""}`;
    wireMove(hero, accounts);
    return;
  }
  const inf = linked.info;
  // "Xbox" once: the gamertag line already says it, so "Xbox linked" only stands in when there is no gamertag.
  const gp = inf.gamePass === "ACTIVE" ? "Game Pass Ultimate" : inf.gamePass ? `Game Pass ${inf.gamePass}` : inf.gamertag ? "" : t("xboxLinked");
  const meta = [linked.name, gp, inf.gamertag && `Xbox ${inf.gamertag}`].filter(Boolean).join(" · ");
  const manage = `<a class="btn2 line icon" href="https://account.riotgames.com/" target="_blank" rel="noopener" title="${esc(t("heroManage"))}" aria-label="${esc(t("heroManage"))}">${icon("out", 16)}</a>`;
  hero.className = dense ? "hero slim" : "hero";
  hero.innerHTML = dense ? `
    <div class="who">
      <div class="hero-k"><span class="dot" aria-hidden="true"></span>${esc(t("heroLinked"))}</div>
      <div class="hero-id" title="${esc(meta)}">${serverBadge(linked)}<div class="rid">${ridHtml(linked)}</div></div>
    </div>
    ${moveButton(linked, 14)}` : `
    <div>
      <div class="hero-k"><span class="dot" aria-hidden="true"></span>${esc(t("heroLinked"))}</div>
      <div class="hero-id">${serverBadge(linked)}<div class="rid">${ridHtml(linked)}</div></div>
      <div class="hero-meta">${esc(meta)}<span class="hint">${esc(t("heroMoveNote"))}</span></div>
    </div>
    <div class="hero-acts">${moveButton(linked, 15)}${manage}</div>`;
  wireMove(hero, accounts);
}

// Unlinking and linking then run in the background and on Riot's page, where the guide shows each step, so the
// popup closes. If something goes wrong at once (a saved sign-in expired), the popup stays and says why.
const moveTo = (id, from) => go("moveTo", { to: id }, from);
async function go(type, data, from) {
  if (busy) return;
  setBusy(true, from);
  progress(t("switching"));
  const r = await send(type, data);
  picking = false;
  if (page) closePage();
  if (r?.msg) { tell(r); setBusy(false); render(); return; }
  window.close();
}

// ---------- Keyboard in the account list ----------
// Every row has real buttons: the row itself (.go, or the button it shows instead), pin, edit and delete. Tab goes through
// them, the up and down arrows go to the same button of the next row.
// The rows are drawn anew after each action, so the focus is put back: on the same button, or on the one of the nearest
// row when that row is gone. This is only for the keyboard; a click (detail 1 or more) leaves the focus alone.
const MAIN = ".go, .pickbtn";
const controlOf = (el) => [".pin", ".ren", ".del"].find((s) => el.matches(s)) || MAIN;
const shownRows = () => [...document.querySelectorAll("#list .acc:not([hidden])")];
let focusNext = null;   // { ids: rows to try in this order, at: which button }
function placeFrom(li, at) {
  const rows = shownRows(), i = rows.indexOf(li);
  return { ids: [...rows.slice(i), ...rows.slice(0, i).reverse()].map((x) => x.dataset.id), at };
}
const returnTo = (e, li, at) => { if (e.detail === 0) focusNext = placeFrom(li, at); };
// Asked before the rows are drawn anew: where the focus belongs afterwards, if it is in the list or was lost with a button.
function focusPlace() {
  const el = document.activeElement, li = el.closest(".acc"), next = focusNext;
  focusNext = null;
  if (!li && el !== document.body) return null;   // the user went on to something else
  return next || (li && !li.classList.contains("editing") && el.matches("button:focus-visible") ? placeFrom(li, controlOf(el)) : null);
}
function focusRow({ ids, at }) {
  const rows = shownRows();
  for (const id of ids) {
    const li = rows.find((x) => x.dataset.id === id);
    const b = li?.querySelector(at) || li?.querySelector(MAIN);
    if (b) { b.focus(); return; }
  }
  // No row is left to go to: the search that hides the others, or the title of the first-run message (not its button,
  // so that nothing is started by pressing once more).
  const title = $("#hero h2");
  if (title) title.tabIndex = -1;
  ($("#search").hidden ? title || $("#list button") : $("#search"))?.focus();
}
$("#list").addEventListener("keydown", (e) => {
  // Enter held down must not press again what comes up next (confirm a delete), and while a character is being
  // composed (Korean, Japanese, Chinese) Enter and Escape belong to the input method.
  if (e.isComposing) { e.stopPropagation(); return; }
  if (e.key === "Enter" && e.repeat) { e.preventDefault(); e.stopPropagation(); return; }
  const li = e.target.closest(".acc");
  if ((e.key !== "ArrowDown" && e.key !== "ArrowUp") || e.ctrlKey || e.metaKey || e.altKey || !li || !e.target.matches("button") || li.classList.contains("editing")) return;
  e.preventDefault();   // the list scrolls with the focus
  const rows = shownRows().filter((x) => x.querySelector(MAIN));
  rows[rows.indexOf(li) + (e.key === "ArrowDown" ? 1 : -1)]?.querySelector(controlOf(e.target)).focus();
}, true);

let arriving = null;  // the account just switched to: its row plays the "arrived" mark once
let autoOn = true;   // save automatically on sign-in (a switch in the settings)
let reloginAuto = false;   // sign in again right after a move (a switch in the settings and on the confirm page)
// Pinned accounts come first; within each group the one with the Game Pass link, then by Riot ID.
const inListOrder = (accounts) => [...accounts].sort((x, y) =>
  (y.pinned ? 1 : 0) - (x.pinned ? 1 : 0) ||
  (y.info?.xbox ? 1 : 0) - (x.info?.xbox ? 1 : 0) ||
  (x.info?.riotId || x.name || "").localeCompare(y.info?.riotId || y.name || ""));
async function render() {
  const st = await send("status");
  const { accounts, currentSub } = st;
  moving = st.move && (st.move.step !== "done" || asksSignIn(st.move)) ? st.move : null;
  if (moving || accounts.length < 2) picking = false;
  document.body.classList.toggle("picking", picking);
  autoOn = st.autoSave !== false;
  $("#autoSave").checked = autoOn;
  $("#showCurrent").checked = st.showCurrent !== false;
  reloginAuto = st.reloginAuto === true;
  document.querySelectorAll(".reloginAuto").forEach((x) => (x.checked = reloginAuto));
  document.querySelectorAll("#theme button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.themeValue === (st.theme || "system")));
  $("#showCurrent").closest("label").hidden = accounts.length < 2;   // one account needs no telling apart
  showAsk(st.askReview && accounts.length > 0);
  if (st.busy) { setBusy(true); setTimeout(render, 700); }

  const current = accounts.find((a) => a.sub && a.sub === currentSub);
  $("#current").textContent = st.busy && st.progress ? tr(st.progress) : current ? t("currentIs", labelOf(current)) : (currentSub || st.loggedIn) ? t("currentUnsaved") : t("notLoggedIn");
  $("#count").textContent = t("savedCount", accounts.length);
  // With nothing saved the Game Pass card shows the first-run message, so the list and its label step aside.
  $("#listhead").hidden = $("#list").hidden = !accounts.length;
  const intro = !!st.intro && !moving && !picking;
  document.body.classList.toggle("intro", intro);
  // Sign-ins that end within three days, renewed together
  const ending = st.expiring?.length || 0;
  $("#soon").hidden = !ending || !!moving || picking || intro;
  $("#soonText").textContent = t("soonBanner", ending);
  document.body.classList.remove("dense");
  $("#search").hidden = accounts.length < SEARCH_AT;
  if ($("#search").hidden) $("#search").value = "";
  // "Save current" is only for when the browser is signed in to an account that is not saved and will not be saved by
  // itself: automatic saving is switched off, or the user deleted that account. Otherwise the footer has the one
  // "add account" button.
  const canSave = st.loggedIn && !current && (!autoOn || st.currentDeleted);
  $("#saveBtn").hidden = !canSave;
  document.body.classList.toggle("first", !accounts.length || intro);

  // An account was saved by a sign-in a moment ago: the page already said so, here its row is marked once.
  const fresh = st.lastSaved && Date.now() - st.lastSaved.at < 120000 ? accounts.find((a) => a.id === st.lastSaved.id) : null;
  if (st.lastSaved) send("seenSaved");
  if (intro) renderIntro($("#hero"), accounts, canSave);
  else renderHero(accounts, true, canSave);

  const sorted = inListOrder(accounts);

  const ul = $("#list");
  const place = focusPlace();
  ul.innerHTML = "";
  if (document.activeElement !== $("#search")) ul.style.minHeight = "";
  if (!sorted.length) { ul.innerHTML = `<div class="none">${esc(t("listEmpty"))}</div>`; }

  // Choose mode: rows that can take the link get a visible button and pick on click; the others are dimmed.
  const linkedNow = linkedOf(accounts);
  const targets = targetsOf(accounts, linkedNow);

  sorted.forEach((a, i) => {
    const isNow = current && current.id === a.id;
    const li = document.createElement("li");
    li.style.setProperty("--i", Math.min(i, 8));   // its place in the opening stagger
    const pickable = picking && targets.includes(a);
    li.className = "acc" + (isNow ? " now" : "") + (fresh && fresh.id === a.id ? " fresh" : "") + (picking ? (pickable ? " pickable" : " nopick") : "")
      + (isNow && arriving === a.id ? " arrived" : "");
    const note = sessionNote(a);
    li.title = note ? note.hint : t("rowTitle");
    const inf = a.info || {};
    li.dataset.id = a.id;
    li.dataset.k = [inf.riotId, inf.username, a.loginName, a.name, inf.country, inf.region, inf.gamertag, inf.xbox ? "game pass xbox" : ""].filter(Boolean).join(" ").toLowerCase();
    // A button is named by its own label and the account next to it ("Delete XIU#KR1").
    const named = (id) => `id="${id}${i}" aria-labelledby="${id}${i} rid${i}"`;
    const relogin = !picking && needsSignIn(a);
    const pinned = !!a.pinned;
    li.innerHTML = `
      ${picking || relogin ? "" : `<button class="go" aria-label="${esc(t("rowSwitch", labelOf(a)))}" aria-describedby="sub${i} chip${i} pinm${i}" aria-disabled="${busy}"${isNow ? ' aria-current="true"' : ""}></button>`}
      <span class="ft">${serverBadge(a)}</span>
      <div class="info"><div class="rid" id="rid${i}">${ridHtml(a)}</div>${sublineHtml(a, isNow, note)}</div>
      ${pinned ? `<span class="pinmark" id="pinm${i}" role="img" aria-label="${esc(t("pinnedMark"))}" title="${esc(t("pinnedMark"))}">${icon("pinned", 14)}</span>` : ""}
      ${gpChip(a)}
      ${relogin ? `<button class="pickbtn relogin" ${named("main")} title="${esc(t("reloginHint", labelOf(a)))}">${esc(t("reloginBtn"))}${icon("arrow", 13)}</button>` : ""}
      ${pickable ? `<button class="pickbtn" ${named("main")}>${esc(t(linkedNow ? "rowMoveHere" : "rowLinkHere"))}${icon("arrow", 13)}</button>` : ""}
      <div class="acts">
        <button class="act pin" ${named("pin")} aria-pressed="${pinned}" title="${esc(t(pinned ? "unpin" : "pin"))}" aria-label="${esc(t("pin"))}">${icon(pinned ? "pinned" : "pin")}</button>
        <button class="act ren" ${named("ren")} title="${esc(t("editMemo"))}" aria-label="${esc(t("editMemo"))}">${icon("pencil")}</button>
        <button class="act del" ${named("del")} title="${esc(t("delete"))}" aria-label="${esc(t("delete"))}">${icon("trash")}</button>
      </div>`;
    li.querySelector(".sub").id = `sub${i}`;
    if (li.querySelector(".chip")) li.querySelector(".chip").id = `chip${i}`;

    if (picking) {
      li.onclick = (e) => {
        if (!pickable || busy) return;
        if (linkedNow) { askMove(linkedNow, a); return; }
        returnTo(e, li, MAIN);   // a first link signs nobody out: nothing to ask
        moveTo(a.id, li.querySelector(".pickbtn"));
      };
      ul.appendChild(li);
      return;
    }

    li.onclick = (e) => {
      if (busy || e.target.closest(".acts") || li.classList.contains("editing")) return;
      returnTo(e, li, MAIN);
      // A sign-in Riot ended because the link moved cannot be switched to: the row signs in again instead.
      if (relogin) { run("reloginStart", { id: a.id }, "switching", li.querySelector(".relogin")); return; }
      // The row itself shows the switch: a ring turns around its flag, and once it is the signed-in account its row
      // gets a short "arrived" mark.
      li.classList.add("switching");
      arriving = a.id;
      run("switch", { id: a.id }, "switching");
    };

    // Pin to the top, or take the pin back. The row moves, so the focus follows it to its pin button.
    li.querySelector(".pin").onclick = async (e) => {
      e.stopPropagation();
      returnTo(e, li, ".pin");
      await send("pin", { id: a.id, on: !pinned });
      render();
    };

    // Edit the note in place: the second line turns into a field with save and cancel buttons.
    li.querySelector(".ren").onclick = (e) => {
      e.stopPropagation();
      if (li.classList.contains("editing")) return;
      li.classList.add("editing");
      li.title = "";
      const sub = li.querySelector(".sub");
      sub.outerHTML = `<div class="memo-edit">
        <label class="field memo"><input maxlength="40" aria-describedby="rid${i}" placeholder=" " value="${esc(a.name || "")}"><span>${esc(t("memoEditPlaceholder"))}</span></label>
        <button class="mini ok" title="${esc(t("memoSave"))}" aria-label="${esc(t("memoSave"))}">${icon("check", 14)}</button>
        <button class="mini no" title="${esc(t("memoCancel"))}" aria-label="${esc(t("memoCancel"))}">${icon("x", 14)}</button>
      </div>`;
      const edit = li.querySelector(".memo-edit");
      const inp = edit.querySelector("input");
      inp.focus(); inp.select();
      li.scrollIntoView({ block: "nearest" });   // the row is taller now
      let closed = false;
      const done = async (save, e) => {
        if (closed) return;
        closed = true;
        if (e) returnTo(e, li, ".ren");
        if (save && inp.value.trim() !== (a.name || "")) await send("rename", { id: a.id, memo: inp.value.trim() });
        render();
      };
      // The key ends here: Escape would also close the popup, and Enter would press the button that gets the focus.
      edit.onkeydown = (e) => {
        const enter = e.key === "Enter" && e.target === inp;
        if (!enter && e.key !== "Escape") return;
        e.preventDefault();
        done(enter, e);
      };
      edit.querySelector(".ok").onclick = (e) => done(true, e);
      edit.querySelector(".no").onclick = (e) => done(false, e);
      // Clicking elsewhere keeps what was typed
      edit.addEventListener("focusout", (e) => { if (!edit.contains(e.relatedTarget)) done(true); });
    };

    // Deleting needs a second click to confirm. The confirm state stays while the pointer is on the row and for
    // CONFIRM_MS after, and only this button goes back to normal (the list is not redrawn under the pointer).
    // Asked with the keyboard, Escape or leaving the button takes the question back at once.
    const del = li.querySelector(".del");
    let disarm = null, byKey = false;
    const unconfirm = () => {
      clearTimeout(disarm);
      li.classList.remove("confirming");
      del.classList.remove("danger");
      del.innerHTML = icon("trash");
      del.setAttribute("aria-label", t("delete"));
      say("");
      if (pendingRender) render();
    };
    const armFor = (ms) => { clearTimeout(disarm); disarm = setTimeout(unconfirm, ms); };
    // The click stops here: the button swaps its icon for text, so by the time the click reached the row its target
    // would no longer be inside the buttons, and the row would take it for a click on itself (a switch).
    del.onclick = async (e) => {
      e.stopPropagation();
      if (del.classList.contains("danger")) {
        clearTimeout(disarm);
        returnTo(e, li, ".del");   // on the next row's delete button: pressing once more by mistake only asks
        del.disabled = true;
        del.setAttribute("aria-busy", "true");
        const r = await send("remove", { id: a.id, label: labelOf(a) });
        if (r?.undo) offerUndo(r, a.id); else tell(r);
        li.classList.remove("confirming");
        render();
        return;
      }
      li.classList.add("confirming");
      del.classList.add("danger");
      del.textContent = t("deleteConfirm");
      del.setAttribute("aria-label", t("deleteConfirm"));
      say(`${t("deleteConfirm")} ${labelOf(a)}`);
      byKey = e.detail === 0;
      armFor(CONFIRM_MS);
    };
    del.onkeydown = (e) => {
      if (e.key !== "Escape" || !li.classList.contains("confirming")) return;
      e.preventDefault();   // the popup stays open
      unconfirm();
    };
    del.addEventListener("focusout", () => { if (byKey && !del.disabled && li.classList.contains("confirming")) unconfirm(); });
    li.addEventListener("mouseenter", () => { if (li.classList.contains("confirming")) armFor(CONFIRM_MS); });
    li.addEventListener("mouseleave", () => { if (li.classList.contains("confirming")) armFor(1500); });
    ul.appendChild(li);
  });
  if (!busy && current?.id === arriving) arriving = null;   // the mark plays once
  const none = document.createElement("div");
  none.className = "none"; none.id = "noMatch"; none.hidden = true;
  none.textContent = t("searchNone");
  ul.appendChild(none);
  // One layout per account count, so the popup does not jump between looks as accounts are added: the Game Pass card is
  // always the slim band, rows keep their size and the list scrolls once it is full, and from SEARCH_AT accounts the
  // rows turn to one line each (together with the search field).
  const dense = accounts.length >= SEARCH_AT;
  document.body.classList.toggle("dense", dense);
  filter();
  $("#undo").style.setProperty("--undoAt", `${$("#bottom").offsetHeight + 10}px`);
  if (place && !page) focusRow(place);
  if (!st.busy && busy) setBusy(false);
}

// Search: hides the rows that do not contain what was typed (Riot ID, username, note, region).
function filter() {
  const q = $("#search").hidden ? "" : $("#search").value.trim().toLowerCase();
  let shown = 0;
  document.querySelectorAll("#list .acc").forEach((li) => { li.hidden = !!q && !li.dataset.k.includes(q); if (!li.hidden) shown++; });
  const none = $("#noMatch");
  if (none) none.hidden = !q || shown > 0;
}
$("#search").oninput = filter;
// The popup keeps its height while searching, so it does not jump with every letter.
$("#search").onfocus = () => { $("#list").style.minHeight = `${$("#list").clientHeight}px`; };
$("#search").onblur = () => { if (!$("#search").value) $("#list").style.minHeight = ""; };

const saveCurrent = (from) => run("save", { memo: "" }, "saving", from);
$("#saveBtn").onclick = () => saveCurrent($("#saveBtn"));
// Add an account: clear the session (without signing out) and open the Riot sign-in page.
const addAccount = (from) => run("newLogin", {}, undefined, from);
$("#newBtn").onclick = () => addAccount($("#newBtn"));
$("#renewBtn").onclick = () => run("renewExpiring", {}, "scanning", $("#renewBtn"));

// ---------- Undoing a delete ----------
// background.js keeps the deleted account for ten seconds; the button is there for as long.
const UNDO_MS = 10000;
let undoTimer = null;
function closeUndo() { clearTimeout(undoTimer); $("#undo").replaceChildren(); }
function offerUndo(r, id) {
  clearTimeout(undoTimer);
  $("#undo").innerHTML = `<div class="undo"><span>${esc(tr(r.msg))}</span><button>${esc(t("undo"))}</button></div>`;
  $("#undo button").onclick = async (e) => {
    const byKey = e.detail === 0;
    closeUndo();
    const { ok } = (await send("undoRemove")) || {};
    if (!ok) { toast(t("undoLate"), "warn"); return; }
    if (byKey) focusNext = { ids: [id], at: MAIN };
    render();
  };
  undoTimer = setTimeout(closeUndo, UNDO_MS);
}

// ---------- Settings ----------
$("#settingsBtn").onclick = () => { openPage("settings"); showKeys(); };
document.querySelectorAll("#theme button").forEach((b) => { b.onclick = async () => { await send("setTheme", { theme: b.dataset.themeValue }); render(); }; });
$("#autoSave").onchange = async (e) => { await send("setAutoSave", { on: e.target.checked }); render(); };
$("#showCurrent").onchange = async (e) => { await send("setShowCurrent", { on: e.target.checked }); };
async function setReloginAuto(e) {
  reloginAuto = e.target.checked;
  await send("setReloginAuto", { on: reloginAuto });
  document.querySelectorAll(".reloginAuto").forEach((x) => (x.checked = reloginAuto));
}
$("#settingsPage .reloginAuto").onchange = setReloginAuto;
// Keyboard shortcuts are set on the browser's own page; the row says the keys as they are now.
$("#keysBtn").onclick = () => chrome.tabs.create({ url: `${isEdge() ? "edge" : "chrome"}://extensions/shortcuts` });
async function showKeys() {
  const all = (await chrome.commands?.getAll?.().catch(() => null)) || [];
  const key = (name) => all.find((c) => c.name === name)?.shortcut || t("keysNone");
  $("#keysNow").textContent = t("keysNow", key("_execute_action"), key("switch-back"));
}

// Past moves, newest first: the day in words for today, the time only then.
const lang = chrome.i18n.getUILanguage();
function whenText(at) {
  const d = new Date(at), now = new Date();
  if (d.toDateString() === now.toDateString()) {
    return `${new Intl.RelativeTimeFormat(lang, { numeric: "auto" }).format(0, "day")} ${d.toLocaleTimeString(lang, { hour: "2-digit", minute: "2-digit" })}`;
  }
  return d.toLocaleDateString(lang, { month: "short", day: "numeric", ...(d.getFullYear() === now.getFullYear() ? {} : { year: "numeric" }) });
}
async function openHistory() {
  const { items = [] } = (await send("history")) || {};
  const nameHtml = (rid) => `<b title="${esc(rid)}">${esc(rid.replace(/#[^#]*$/, ""))}</b>`;
  const el = $("#historyPage");
  el.innerHTML = items.length
    ? `<ol class="moves">${items.map((m) => `<li>${m.from ? nameHtml(m.from) : `<b class="none-from">${esc(t("historyFirst"))}</b>`}${icon("arrow", 14)}${nameHtml(m.to || t("accountFallback"))}<time datetime="${new Date(m.at).toISOString()}">${esc(whenText(m.at))}</time></li>`).join("")}</ol>
      <button class="line" id="historyClear">${esc(t("historyClear"))}</button>`
    : `<div class="none">${esc(t("historyEmpty"))}</div>`;
  openPage("history");
  const clear = $("#historyClear");
  if (!clear) return;
  const calm = () => { clear.classList.remove("danger"); clear.textContent = t("historyClear"); };
  clear.onclick = async () => {   // asks once more, like deleting an account
    if (!clear.classList.contains("danger")) { clear.classList.add("danger"); clear.textContent = t("deleteConfirm"); return; }
    await send("historyClear");
    openHistory();
  };
  clear.onkeydown = (e) => { if (e.key === "Enter" && e.repeat) e.preventDefault(); };
  clear.addEventListener("focusout", calm);
}
$("#historyBtn").onclick = openHistory;
$("#checkAllBtn").onclick = () => { closePage("#settingsBtn"); run("scanAll", {}, "scanning"); };

// Notes, pins, looks and the order as a file (background.js "Notes as a file"). No sign-in is in it.
$("#exportBtn").onclick = async () => {
  const { data } = (await send("exportNotes")) || {};
  if (!data) return;
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `SwapPass-notes-${new Date(data.at).toISOString().slice(0, 10)}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  toast(t("exportDone"));
};
$("#importBtn").onclick = () => $("#importFile").click();
$("#importFile").onchange = async (e) => {
  const file = e.target.files[0];
  e.target.value = "";   // the same file can be chosen again
  if (!file) return;
  let data = null;
  try { if (file.size < 1e6) data = JSON.parse(await file.text()); } catch {}
  const r = await send("importNotes", { data });
  if (!r || r.error || r.applied === undefined) { toast(t("importBad"), "warn"); return; }
  toast([t("importDone", r.applied), r.skipped ? t("importSkipped", r.skipped) : ""].filter(Boolean).join(" · "), r.applied ? "ok" : "warn");
  render();
};

// ---------- Asking for a review ----------
// background.js says when (status.askReview). Only an install from the Chrome Web Store is asked: the review page is
// the store's, and Edge, where the same package can be installed, has a store of its own.
const REVIEW_URL = `https://chromewebstore.google.com/detail/${chrome.runtime.id}/reviews`;
const isEdge = () => !!navigator.userAgentData?.brands?.some((b) => /Edge/.test(b.brand));
let fromStore = null;
async function showAsk(due) {
  if (!due) { $("#ask").hidden = true; return; }
  if (fromStore === null) fromStore = (await chrome.management.getSelf().catch(() => null))?.installType === "normal" && !isEdge();
  $("#ask").hidden = !fromStore;
}
$("#reviewGo").onclick = async () => { await send("review", { answer: "go" }); $("#ask").hidden = true; chrome.tabs.create({ url: REVIEW_URL }); };
$("#reviewLater").onclick = async () => { await send("review", { answer: "later" }); $("#ask").hidden = true; };
$("#scanBtn").onclick = () => run("xboxFind", {});

// ---------- Version and updates ----------
// Installed from the Chrome Web Store, Chrome updates SwapPass by itself; the button asks Chrome to look now and
// applies a waiting update. Installed from a GitHub release, nothing updates it, so the button asks GitHub for the
// latest release (only when pressed) and links to it.
const VERSION = chrome.runtime.getManifest().version;
$("#version").textContent = t("versionIs", VERSION);
const newer = (a, b) => {   // is version a newer than b
  const x = a.split(".").map(Number), y = b.split(".").map(Number);
  for (let i = 0; i < Math.max(x.length, y.length); i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0);
  return false;
};
$("#updBtn").onclick = async () => {
  const b = $("#updBtn");
  const text = $("#updText");
  if (b.dataset.url) { chrome.tabs.create({ url: b.dataset.url }); return; }
  if (b.dataset.restart) { chrome.runtime.reload(); return; }
  b.disabled = true;
  b.setAttribute("aria-busy", "true");
  text.textContent = t("updChecking");
  const show = (key, arg) => { text.textContent = t(key, arg); b.disabled = false; b.removeAttribute("aria-busy"); };
  try {
    const self = await chrome.management.getSelf();
    if (self.installType === "normal") {
      const r = await chrome.runtime.requestUpdateCheck();
      const status = r?.status ?? r;
      if (status === "update_available") { b.dataset.restart = "1"; text.classList.add("new"); return show("updRestart"); }
      return show("updLatest");
    }
    const res = await fetch("https://api.github.com/repos/XIUSoftKR/SwapPass/releases/latest", { cache: "no-store" });
    const rel = await res.json();
    const latest = String(rel.tag_name || "").replace(/^v/, "");
    if (latest && newer(latest, VERSION)) { b.dataset.url = rel.html_url; text.classList.add("new"); return show("updGet", latest); }
    show("updLatest");
  } catch { show("updFailed"); }
};

// The popup follows changes made elsewhere at once: a link moved on Riot's page, an account saved on sign-in.
// It does not redraw under a row that is being edited or asked to confirm a delete; that row redraws when done.
const CONFIRM_MS = 6000;
let pendingRender = false, renderTimer = null;
chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== "local" || !(changes.accounts || changes.move)) return;
  clearTimeout(renderTimer);
  renderTimer = setTimeout(() => {
    if (busy || document.querySelector(".acc.editing, .acc.confirming")) { pendingRender = true; return; }
    pendingRender = false;
    render();
  }, 150);
});
// Opening the popup: the card and the rows come up one after another, once.
document.body.classList.add("opening");
setTimeout(() => document.body.classList.remove("opening"), 900);
render();
