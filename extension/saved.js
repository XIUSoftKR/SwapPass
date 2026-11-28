// SwapPass confirmation page (saved.html?id=<account id>). background.js opens it in a new tab when a sign-in saved a new account.
const $ = (s) => document.querySelector(s);
const send = (type, data = {}) => chrome.runtime.sendMessage({ type, ...data });
const t = (key, ...args) => chrome.i18n.getMessage(key, args.map(String)) || key;
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

document.documentElement.lang = chrome.i18n.getUILanguage();
document.querySelectorAll("[data-i18n]").forEach((el) => (el.textContent = t(el.dataset.i18n)));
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
  $("#meta").innerHTML = regionBadge(inf) + esc([inf?.gamertag && `Xbox ${inf.gamertag}`, inf?.username].filter(Boolean).join(" · "));
  if (inf?.ok && inf.xbox) {
    $("#gpText").textContent = inf.gamePass === "ACTIVE" ? t("gpActive") : inf.gamePass ? `Game Pass ${inf.gamePass}` : t("xboxLinked");
    $("#gp").hidden = false;
  }
  $("#card").hidden = false;
  if (!inf?.ok) { $("#note").textContent = t("savedNoInfo"); $("#note").hidden = false; }
}

// Save another account: same as "Sign in to another account" in the popup (clears the session and opens a Riot tab). This tab closes.
$("#another").onclick = async () => {
  $("#another").disabled = true;
  await send("newLogin");
  window.close();
};
$("#close").onclick = () => window.close();
render();
