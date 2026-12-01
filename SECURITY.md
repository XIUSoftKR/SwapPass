# Security policy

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
- `extension/guide.js` runs on `account.riotgames.com` only while the user moves the Game Pass link. It sends the request
  Riot's own (-) button sends (`DELETE /api/links/v1/federated-identities/xbox`, with the csrf token the page carries)
  and opens Riot's Xbox link page, as Riot's "connect" button does. It does not read form fields and sends nothing
  anywhere else.
- `extension/notice.js` only draws SwapPass's own notice bubble from a value in `chrome.storage.local`. It does not
  read the page. It runs on Riot pages, and through `activeTab` on the tab where the user opened the popup; the
  extension has no standing access to other sites.
- In a copy installed from a GitHub release, "Check for updates" asks `api.github.com` for the latest release, only when
  pressed and without sending anything about the user. A Chrome Web Store copy asks Chrome instead.
- There is no remote code, no analytics and no server component.
