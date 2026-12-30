<div align="center">

<img src="extension/icons/icon128.png" width="96" height="96" alt="SwapPass icon">

# SwapPass

**Manage the Xbox Game Pass link on your Riot accounts.**

Find the account your Game Pass is linked to, and switch between your saved Riot accounts in one click so you can move the link.

[![License: MIT](https://img.shields.io/badge/license-MIT-1f46a1.svg)](LICENSE)
![Manifest V3](https://img.shields.io/badge/manifest-v3-1f46a1.svg)
![Languages: 9](https://img.shields.io/badge/languages-9-ffd36b.svg)
[![Chrome Web Store](https://img.shields.io/chrome-web-store/v/nibdfclfibiolnjfdidmpceeconhhoof?label=chrome%20web%20store&color=1f46a1)](https://chromewebstore.google.com/detail/swappass/nibdfclfibiolnjfdidmpceeconhhoof)

**English** · [한국어](docs/i18n/ko/README.md) · [日本語](docs/i18n/ja/README.md) · [简体中文](docs/i18n/zh-CN/README.md) · [繁體中文](docs/i18n/zh-TW/README.md) · [Deutsch](docs/i18n/de/README.md) · [Français](docs/i18n/fr/README.md) · [Español](docs/i18n/es/README.md) · [Português (Brasil)](docs/i18n/pt-BR/README.md)

[Website](https://swappass.xiu.kr/en/) · [Privacy Policy](https://swappass.xiu.kr/en/privacy/) · [Report a bug](https://github.com/XIUSoftKR/SwapPass/issues/new/choose)

<img src="docs/images/hero.png" width="820" alt="The SwapPass popup: the account linked to Game Pass on top, then the list of saved Riot accounts">

</div>

> [!NOTE]
> SwapPass is an unofficial tool. It is not affiliated with, endorsed by or sponsored by Riot Games or Microsoft.

## Why

Xbox Game Pass benefits can be linked to only one Riot account. If you play on several accounts, moving the link
means signing out, signing in to the account that holds the link, unlinking, signing out again, signing in to the
other account and linking. SwapPass does all of that for you:

1. It shows which of your saved accounts currently has Game Pass linked.
2. You pick the account that should get it (one click; the card offers the account you last moved it from).
3. SwapPass unlinks Xbox from the old account and opens Riot's Xbox link page as the new one. If Microsoft asks,
   you pick your Microsoft account once. Riot then signs the old account out everywhere, the game client included;
   SwapPass warns you before the move and helps you sign in to it again, right away or when you need it.

SwapPass changes the link only when you choose "Move the link". It sends the same requests as Riot's own buttons on
[account.riotgames.com](https://account.riotgames.com/), from that page.

## Features

- **Finds the linked account.** Checks every saved account and shows the one with Game Pass at the top.
- **Moves the Game Pass link in one click.** Unlinks the old account and links the new one; you only confirm your Microsoft account if Microsoft asks.
- **Three clear steps, and an easy way back in.** Before a move you see which account gets signed out; the popup and Riot's page then show the same three steps. You sign in to that account again right away or later. If Chrome has filled in the password it saved, one Enter is enough.
- **One-click switching.** No sign-out, no sign-in. Open Riot tabs reload on the new account.
- **Saves accounts when you sign in.** A new account is saved automatically and a notice on the page tells you. This can be turned off.
- **Helps you get a sign-in that lasts.** Riot keeps you signed in only if "Stay signed in" is ticked. SwapPass ticks it for you, and "Remember this device for 30 days" on the code page, and marks accounts that were saved from a temporary sign-in.
- **Results where you can see them.** Saved, switched, checked: the result appears at the top of the page you are looking at, not inside the popup.
- **Clear even with many accounts.** When the list no longer fits, each account takes one line, and from 10 accounts there is a search field. Riot ID, username, flag, Game Pass status and your own note are shown.
- **Pin the accounts you use most.** A pinned account stays at the top of the list, above the others and even above the Game Pass-linked one, and shows a small pin. Pins are stored only in this browser.
- **Shows expired sessions**, so you know which account needs a fresh sign-in, and renews the ones that end within three days with one button.
- **Undo.** A deleted account can be put back for ten seconds.
- **Settings, history and backup.** Choose the theme, see when Game Pass moved and where, and save notes and order to a file or read them back. Sign-ins are never in that file.
- **Right-click to switch.** The toolbar icon's menu offers the accounts you used last.
- **The icon tells you.** The toolbar icon shows the first letters of the signed-in account, and a "!" when a saved account needs a new sign-in. This can be turned off.
- **Keyboard shortcuts.** Alt+Shift+S opens the popup and Alt+Shift+Z switches back to the previous account; change the keys on the browser's shortcuts page.
- **Light and dark themes** that follow your system or your choice, and **nine languages**: Korean, English, Japanese, Simplified and Traditional Chinese, German, French, Spanish and Brazilian Portuguese.

<div align="center">
<img src="docs/images/popup-light.png" width="270" alt="Popup in the light theme">
<img src="docs/images/popup-empty.png" width="270" alt="Popup before any account is saved">
<img src="docs/images/popup-saved.png" width="270" alt="Popup right after a sign-in saved a new account">
</div>

## Install

### Chrome Web Store

[Install SwapPass from the Chrome Web Store](https://chromewebstore.google.com/detail/swappass/nibdfclfibiolnjfdidmpceeconhhoof). Updates arrive automatically.

### From source

1. Download `SwapPass-<version>.zip` from the [latest release](https://github.com/XIUSoftKR/SwapPass/releases/latest) and unzip it, or clone this repository.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and choose the unzipped folder (or the `extension/` folder of the clone).

An unpacked install and a Chrome Web Store install are separate extensions and do not share saved accounts.

## How it works

SwapPass is a Manifest V3 extension with no server and no dependencies.

| Part | File | Role |
|---|---|---|
| Service worker | [`extension/background.js`](extension/background.js) | Saves and restores `riotgames.com` cookies, reads account details, runs "check all", saves on sign-in |
| Popup | [`extension/popup.html`](extension/popup.html), [`popup.js`](extension/popup.js) | The account list and its actions |
| Sign-in help | [`extension/hint.js`](extension/hint.js) | Content script on Riot's sign-in pages: ticks "Stay signed in" and "Remember this device", fills in the username, opens a linked sign-in (Google, Xbox), and signs in again with one Enter |
| Move guide | [`extension/guide.js`](extension/guide.js) | Content script on Riot's account page: sends Riot's unlink request and opens Riot's Xbox link page when you move the link, and shows each step |
| Notices | [`extension/notice.js`](extension/notice.js) | Shows what SwapPass just did (saved, switched, checked) as a bubble at the top of the page you are on |
| Text | [`scripts/locales.json`](scripts/locales.json) | One table for all nine languages, generates `extension/_locales/` |

Switching works by saving every `riotgames.com` cookie of an account, and later clearing the site's cookies and
putting the saved set back. The extension never signs you out on Riot's side, which is why saved sessions stay valid.

## Privacy and security

- Sign-in cookies and account details are stored **only in your browser** (`chrome.storage.local`). Nothing is sent to XIUSoft or anyone else.
- The extension can access **`*.riotgames.com` only**. The one other request it makes is when you press "Check for updates" in a copy installed from GitHub: it asks GitHub's public API for the latest release. No ads, no analytics, no remote code.
- On Riot's sign-in pages the extension ticks "Stay signed in" and "Remember this device for 30 days", and fills in the username of the account that was signed in or that you sign in to again. When you start signing in again or looking for the linked account, it presses Riot's Google, Xbox or similar button once; if Chrome has filled in the password and you press Enter, it presses the sign-in button once. For that it keeps the username of a sign-in in this browser. It **never reads or stores the password**.
- Results (for example "account saved") are shown as a bubble on the page you are looking at: on Riot pages, and on another site only after you open the popup there. The script draws that bubble and does **not read the page**.
- Saved sessions are **not encrypted**. Anyone who can use your browser profile can use them, so do not use SwapPass on a shared computer.
- Signing out on the Riot website invalidates the saved copy of that account. Change accounts with SwapPass instead.

The full policy is at [swappass.xiu.kr/privacy](https://swappass.xiu.kr/en/privacy/). To report a vulnerability, see [SECURITY.md](SECURITY.md).

| Permission | Why |
|---|---|
| `cookies` + `*.riotgames.com` | Read and restore the Riot session cookies, request your own account details, help with the sign-in on Riot's sign-in pages and show SwapPass notices on Riot pages |
| `storage` | Keep the saved accounts on this device |
| `tabs` | Reload open Riot tabs after a switch |
| `contextMenus` | List your recent accounts in the menu of the SwapPass toolbar icon. Nothing is added to web pages |
| `activeTab` + `scripting` | Draw the result notice on the tab where you opened the popup. No access to a site until you click the SwapPass icon there |

## Development

The extension has no build step. The repository tools need [Rust](https://rustup.rs) and Node.js (syntax checks and
background logic tests).

```sh
cargo build --release -p tools       # once, and again when tools/ changes
target/release/tools check           # syntax, generated locales, manifest and file references, background logic tests
target/release/tools build-locales   # regenerate extension/_locales after editing scripts/locales.json
target/release/tools build-docs      # regenerate the translated READMEs after editing docs/i18n/strings
target/release/tools package         # dist/SwapPass-<version>.zip
```

Before you push, run the full local check (the static checks, then the package build). There is no CI on GitHub;
checks run on our own machines. On XIUSoft machines the build goes through the shared queue; `check` and
`package` join it by themselves:

```sh
dev-lock run build-light-mac -- cargo build --release -p tools
target/release/tools check && target/release/tools package
```

After changing code, press the reload button on the SwapPass card in `chrome://extensions`.

```
extension/        the extension itself (this folder is what gets packaged)
  _locales/       generated, do not edit by hand
  art/ icons/     brand assets (see LICENSE)
  flags/ fonts/   third-party assets (see THIRD_PARTY_NOTICES.md)
scripts/          UI text source (locales.json), background logic tests, image rendering
tools/            checks, generators and packaging, in Rust
docs/             store listing text, images
  i18n/           translated READMEs (generated from i18n/strings/ by tools build-docs)
```

## Contributing

Bug reports, translations fixes and pull requests are welcome. Start with [CONTRIBUTING.md](CONTRIBUTING.md).
Please never paste real cookies or session values into an issue.

## License

Code is released under the [MIT License](LICENSE). The SwapPass and XIUSoft names and logos and the mascot artwork
are not covered by it; see the note in [LICENSE](LICENSE). Third-party assets are listed in
[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

<div align="center">
<sub>Made by <a href="https://xiu.kr/en/">XIUSoft</a></sub>
</div>
