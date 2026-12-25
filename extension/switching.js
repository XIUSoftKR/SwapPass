// The page the Riot tabs show while SwapPass changes the account. background.js puts them here (parkRiotTabs) so
// that no request of the old session is still on its way, then sends them on to Riot's account page or back to
// where they were. This page only says what is happening.
const t = (key, ...args) => chrome.i18n.getMessage(key, args.map(String)) || key;
// Text from background.js is [key, ...args]; an argument { k } is the message for that key (as in popup.js).
const tr = (m) => (!m ? "" : typeof m === "string" ? m : t(m[0], ...m.slice(1).map((x) => (x && typeof x === "object" ? t(x.k) : x))));
const label = (x) => (x && typeof x === "object" ? t(x.k) : x || t("accountFallback"));

document.documentElement.lang = chrome.i18n.getUILanguage();
const $ = (id) => document.getElementById(id);

async function render() {
  const { move } = await chrome.storage.local.get("move");
  const { progress } = (await chrome.storage.session.get("progress").catch(() => ({}))) || {};
  let step = "", title = tr(progress) || t("switching");
  // While the Game Pass link moves, say which of the three steps this is (the same as in guide.js and the popup). A
  // first link, with no account to take it from, has no steps.
  if (move?.step === "unlinking" || move?.step === "unlink") { step = t("guideStep", 1); title = t("guideUnlinking", label(move.fromLabel || move.label)); }
  else if (move?.step === "link") { step = move.from ? t("guideStep", 2) : ""; title = t("guideSwitching", label(move.label)); }
  $("step").textContent = step;
  // Moving Game Pass: a dot for each step
  const n = !step ? 0 : move.step === "link" ? 2 : 1;
  $("dots").hidden = !n;
  [...$("dots").children].forEach((d, i) => d.classList.toggle("on", i < n));
  $("title").textContent = title;
  document.title = `${title} · SwapPass`;
}

render();
chrome.storage.onChanged.addListener(render);
$("note").textContent = t("switchingNote");

// If nothing sends this tab on (the extension was reloaded, or something went wrong), go to Riot's account page.
setTimeout(() => location.replace("https://account.riotgames.com/"), 90000);
