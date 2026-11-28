// SwapPass confirmation page (saved.html?id=<account id>). background.js opens it in a new tab when a sign-in saved a new account.
const $ = (s) => document.querySelector(s);
const send = (type, data = {}) => chrome.runtime.sendMessage({ type, ...data });
const t = (key, ...args) => chrome.i18n.getMessage(key, args.map(String)) || key;
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

document.documentElement.lang = chrome.i18n.getUILanguage();
document.querySelectorAll("[data-i18n]").forEach((el) => (el.textContent = t(el.dataset.i18n)));
document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => (el.placeholder = t(el.dataset.i18nPlaceholder)));
document.querySelectorAll("[data-i18n-aria]").forEach((el) => el.setAttribute("aria-label", t(el.dataset.i18nAria)));
document.title = `${t("savedTitle")} - SwapPass`;

// Flag icon (countries.js flagOf). Text code when no flag matches, empty string when there is no data.
function regionBadge(inf) {
  const code = inf?.region || inf?.country;
  if (!code) return "";
  const flag = flagOf(code);
  const title = t("regionTitle", code);
  return flag
    ? `<img class="flag" src="flags/${flag}.svg" alt="${esc(code)}" title="${esc(title)}">`
    : `<span class="flag code" title="${esc(title)}">${esc(code)}</span>`;
}

async function render() {
  const id = new URLSearchParams(location.search).get("id");
  const { accounts } = await send("status");
  const acc = accounts.find((a) => a.id === id);
  $("#count").textContent = t("savedCount", accounts.length);
  if (!acc) {   // it was deleted from the popup in the meantime
    $("#title").textContent = t("savedGone");
    $("#lead").hidden = true;
    return;
  }
  const inf = acc.info;
  const rid = inf?.riotId;
  if (rid) {
    const i = rid.lastIndexOf("#");
    $("#rid").innerHTML = `${esc(rid.slice(0, i))}<span class="tag">${esc(rid.slice(i))}</span>`;
  } else {
    $("#rid").textContent = acc.name || t("noInfo");
  }
  $("#who").insertAdjacentHTML("afterbegin", regionBadge(inf));
  $("#meta").textContent = [inf?.gamertag && `Xbox ${inf.gamertag}`, inf?.username].filter(Boolean).join(" · ");
  if (inf?.ok && inf.xbox) {
    $("#gpText").textContent = inf.gamePass === "ACTIVE" ? t("heroLinked") : inf.gamePass ? `Game Pass ${inf.gamePass}` : t("xboxLinked");
    $("#gp").hidden = false;
  }
  $("#card").hidden = false;
  // A note for the account, saved as soon as the field is left.
  const memo = $("#memo");
  memo.value = acc.name || "";
  memo.hidden = false;
  memo.onchange = () => send("rename", { id, memo: memo.value.trim() });
  memo.onkeydown = (e) => { if (e.key === "Enter") memo.blur(); };
  if (!inf?.ok) { $("#note").textContent = t("savedNoInfo"); $("#note").hidden = false; }

  // How long this sign-in will last. A session cookie without an expiry date means "Stay signed in" was not ticked.
  const ssid = acc.cookies?.find((c) => c.name === "ssid");
  if (ssid && (ssid.session || !ssid.expirationDate)) {
    $("#siwoo").src = "art/siwoo-worry.webp";
    $("#title").textContent = t("savedTempTitle");
    $("#lead").hidden = true;
    $("#temp").hidden = false;
    $("#relogin").hidden = false;
    $("#another").classList.add("line");
  } else if (ssid) {
    const days = Math.floor((ssid.expirationDate * 1000 - Date.now()) / 864e5);
    if (days >= 1) { $("#keeps").textContent = t("savedKeeps", days); $("#keeps").hidden = false; }
  }
}

// Clears the session (without signing out) and opens the Riot sign-in page for another sign-in. This tab closes.
async function signInAgain(button) {
  button.disabled = true;
  await send("newLogin");
  window.close();
}

$("#another").onclick = () => signInAgain($("#another"));
$("#relogin").onclick = () => signInAgain($("#relogin"));
$("#close").onclick = () => window.close();
render();
