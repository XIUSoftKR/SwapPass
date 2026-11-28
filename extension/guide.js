// SwapPass sign-in guide (guide.html). Shown before the Riot sign-in page opens, to ask for "Stay signed in":
// without it Riot gives a temporary session and the saved account stops working soon.
const $ = (s) => document.querySelector(s);
const send = (type, data = {}) => chrome.runtime.sendMessage({ type, ...data });
const t = (key, ...args) => chrome.i18n.getMessage(key, args.map(String)) || key;

document.documentElement.lang = chrome.i18n.getUILanguage();
document.querySelectorAll("[data-i18n]").forEach((el) => (el.textContent = t(el.dataset.i18n)));
document.title = `${t("guideTitle")} - SwapPass`;

send("status").then((st) => {
  $("#auto").hidden = st.autoSave === false;
  $("#skip").checked = !!st.skipGuide;
});
$("#skip").onchange = (e) => send("setSkipGuide", { on: e.target.checked });

// Clears the current session (without signing out) and opens the Riot sign-in page; this tab closes.
$("#open").onclick = async () => {
  $("#open").disabled = true;
  await send("newLogin");
  window.close();
};
