// SwapPass hint on the Riot sign-in page. It points at the "Stay signed in" checkbox, because without it Riot
// gives a temporary session and the saved account stops working soon.
// This script only looks for that checkbox and shows a bubble next to it. It never reads or changes what is typed
// into the form, never ticks the box itself, and sends nothing anywhere.
(() => {
  const t = (key) => chrome.i18n.getMessage(key) || key;
  let host = null;     // the bubble's own element
  let root = null;     // its shadow root, which keeps Riot's styles and ours apart
  let box = null;      // the checkbox being pointed at

  // Riot marks the checkbox with data-testid="input-remember" (id "rememberme"). If that changes, fall back to
  // the only checkbox in a form that has a password field.
  function findBox() {
    const marked = document.querySelector('[data-testid="input-remember"], #rememberme');
    const input = marked && (marked.matches("input") ? marked : marked.querySelector('input[type="checkbox"]'));
    if (input) return input;
    const password = document.querySelector('input[type="password"]');
    const boxes = password?.closest("form")?.querySelectorAll('input[type="checkbox"]');
    return boxes && boxes.length === 1 ? boxes[0] : null;
  }

  // The checkbox together with its label text, as tightly as the page allows.
  function anchor() {
    const b = box.getBoundingClientRect();
    const label = box.closest("label") || (box.id && document.querySelector(`label[for="${box.id}"]`));
    if (!label) return b;
    const range = document.createRange();
    range.selectNodeContents(label);
    const t = range.getBoundingClientRect();
    if (!t.width) return b;
    const left = Math.min(b.left, t.left), top = Math.min(b.top, t.top);
    const right = Math.max(b.right, t.right), bottom = Math.max(b.bottom, t.bottom);
    return { left, top, right, bottom, width: right - left, height: bottom - top };
  }

  // Beside the label when there is room, so the bubble does not sit on the sign-in button; otherwise below it.
  function place() {
    if (!host || !box?.isConnected) return remove();
    const r = anchor();
    if (!r.width && !r.height) { host.style.display = "none"; return; }
    host.style.display = "";
    const gap = 14, margin = 12;
    const beside = window.innerWidth - r.right - gap - margin >= 220;
    const width = beside ? Math.min(270, window.innerWidth - r.right - gap - margin) : Math.min(300, window.innerWidth - 2 * margin);
    host.style.width = `${width}px`;
    root.querySelector(".bubble").classList.toggle("beside", beside);
    if (beside) {
      host.style.left = `${r.right + gap}px`;
      host.style.top = `${r.top + r.height / 2 - 22}px`;
    } else {
      host.style.left = `${Math.max(margin, Math.min(r.left, window.innerWidth - width - margin))}px`;
      host.style.top = `${r.bottom + 10}px`;
    }
  }

  function remove() {
    host?.remove();
    host = null;
    window.removeEventListener("resize", place);
    window.removeEventListener("scroll", place, true);
  }

  function render() {
    if (!host) return;
    const done = box.checked;
    root.querySelector(".text").textContent = t(done ? "hintDone" : "hintStay");
    root.querySelector(".bubble").classList.toggle("done", done);
  }

  function show() {
    host = document.createElement("div");
    host.style.cssText = "position:fixed;z-index:2147483647;pointer-events:none;";   // clicks pass through to the page
    root = host.attachShadow({ mode: "closed" });
    root.innerHTML = `
      <style>
        .bubble { position:relative; display:flex; align-items:flex-start; gap:10px; padding:12px 12px 12px 14px; border-radius:16px;
                  background:#1f46a1; color:#fff; font:600 13.5px/1.5 system-ui, -apple-system, "Segoe UI", sans-serif; letter-spacing:-.01em;
                  box-shadow:0 12px 30px rgba(11,26,63,.35); word-break:keep-all; overflow-wrap:break-word; }
        .bubble::before { content:""; position:absolute; top:-6px; left:22px; width:12px; height:12px; background:inherit; transform:rotate(45deg); }
        .bubble.beside::before { top:16px; left:-6px; }
        .bubble.done { background:#1f9d55; }
        img { flex:none; width:22px; height:22px; border-radius:6px; }
        .text { flex:1; }
        .name { display:block; font-size:11.5px; font-weight:800; color:#ffd36b; }
        .done .name { color:#fff; }
        button { pointer-events:auto; flex:none; width:24px; height:24px; margin:-2px -2px 0 0; padding:0; border:0; border-radius:50%; background:transparent;
                 color:#fff; font:400 18px/1 system-ui, sans-serif; cursor:pointer; opacity:.8; }
        button:hover { opacity:1; background:rgba(255,255,255,.18); }
        button:focus-visible { outline:2px solid #ffd36b; outline-offset:1px; }
      </style>
      <div class="bubble" role="note">
        <img src="${chrome.runtime.getURL("icons/icon48.png")}" alt="">
        <div><span class="name">SwapPass</span><span class="text"></span></div>
        <button type="button">×</button>
      </div>`;
    const close = root.querySelector("button");
    close.title = t("hintClose");
    close.setAttribute("aria-label", t("hintClose"));
    close.onclick = () => { chrome.storage.local.set({ hideLoginHint: true }); observer.disconnect(); remove(); };
    document.documentElement.appendChild(host);
    box.addEventListener("change", render);
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    render();
    place();
  }

  // The sign-in page draws itself after load and swaps screens (password, then a code), so keep watching.
  const observer = new MutationObserver(() => {
    const found = findBox();
    if (found !== box) { remove(); box = found; if (box) show(); }
    else if (host) place();
  });

  chrome.storage.local.get("hideLoginHint").then(({ hideLoginHint }) => {
    if (hideLoginHint) return;
    box = findBox();
    if (box) show();
    observer.observe(document.documentElement, { childList: true, subtree: true });
  });
})();
