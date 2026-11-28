# Security policy

**English** · [한국어](docs/i18n/ko/SECURITY.md) · [日本語](docs/i18n/ja/SECURITY.md) · [简体中文](docs/i18n/zh-CN/SECURITY.md) · [繁體中文](docs/i18n/zh-TW/SECURITY.md) · [Deutsch](docs/i18n/de/SECURITY.md) · [Français](docs/i18n/fr/SECURITY.md) · [Español](docs/i18n/es/SECURITY.md) · [Português (Brasil)](docs/i18n/pt-BR/SECURITY.md)

SwapPass stores Riot sign-in cookies in the browser, so security reports are taken seriously.

## Reporting a vulnerability

Please do **not** open a public issue for a security problem.

- Email **contact@xiu.kr** with the subject `SwapPass security`, or
- use GitHub's [private vulnerability reporting](https://github.com/XIUSoftKR/SwapPass/security/advisories/new).

Include the extension version, your browser version, what you observed and, if you can, the steps to reproduce it.
Never include real cookies, session values or account credentials in a report.

You can expect a first reply within 7 days. Once a fix is released, the report is credited in the changelog unless you prefer otherwise.

## Supported versions

Only the latest release published on the Chrome Web Store and in this repository is supported.

## What to know about the design

- Saved sessions live in `chrome.storage.local` on the device. They are **not encrypted**: anyone with access to the
  browser profile can use them. Do not use SwapPass on a shared computer.
- The extension has host access to `*.riotgames.com` only and makes no request to any other origin.
- The content script on Riot's sign-in page (`extension/hint.js`) only locates the "Stay signed in" checkbox and draws a
  bubble next to it. It does not read form fields, does not change the page's own elements and sends nothing.
- `extension/notice.js` only draws SwapPass's own notice bubble from a value in `chrome.storage.local`. It does not
  read the page. It runs on Riot pages, and through `activeTab` on the tab where the user opened the popup; the
  extension has no standing access to other sites.
- There is no remote code, no analytics and no server component.
