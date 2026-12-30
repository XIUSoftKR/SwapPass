# Changelog

All notable changes to SwapPass are recorded here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

## [1.0.9] - 2026-12-30

### Added

- A question before a move: which account gives Game Pass away and is signed out, which one gets it, and a reminder to
  close the game first.
- The three steps of a move (unlink, link, sign in again) are shown the same way in the popup and on Riot's page.
- Signing in again after a move can wait. The guide asks; a setting opens the sign-in page by itself, as before.
- Signing in again to a saved account takes one Enter when Chrome has filled in the password it saved. If Chrome filled in
  another account, nothing is sent and a notice says which one to choose. SwapPass never reads or stores the password.
- The button at the top right finds the account Game Pass is linked to by signing in with Xbox: pick the Microsoft
  account, and SwapPass names the Riot account, saves it and goes back. Going through every account is now in the settings.
- Signing in again to an account with Google, Xbox or another linked sign-in opens that sign-in by itself.
- The username used for a sign-in is kept on this device and shown in full instead of Riot's masked one. It is filled in
  on the sign-in page when Riot has ended the sign-in.
- A settings page (the gear in the header) with the theme, the switches, past moves, notes as a file, the shortcuts and
  the update check.
- Past moves: the last 50, only in this browser.
- Notes, pins and order can be exported to a file and imported again. Sign-ins are never in the file.
- Moving Game Pass back: the card names the account it was on before and leads straight to the question, as long as that
  account is still signed in.
- Sign-ins that end within three days are named in the popup and renewed with one button.
- A deleted account can be put back for ten seconds.
- Accounts can be put in any order: drag a row, or use "Move up" and "Move down" in its menu. Until the first time, the
  list sorts itself as before.
- "Copy Riot ID" in the menu of a row. The right mouse button on a row opens the same menu.
- Movement shows what went where: rows slide to their new place, the signed-in mark goes over to the new account, pages
  come in from the side, "Game Pass" goes over to the other account when a move starts, and a line shows the time left
  to undo a delete. With reduced motion nothing moves.
- The menu of the toolbar icon (right click) switches to one of the last used accounts. This needs the new
  `contextMenus` permission.
- A new install starts with a guide of three steps, which can be skipped.

### Changed

- "Stay signed in" and "Remember this device for 30 days" are ticked automatically; the hint next to the box is gone.
- The account Game Pass was moved away from says "Sign in when you need it" and no longer puts a "!" on the icon.
- Pin, edit note, move and delete are in one menu (⋯) at the end of each row. Deleting no longer asks first, because it can
  be undone.
- The popup is there at once; its rows no longer come up one after another.
- The tag of a Riot ID is never cut off; a long name is. A row says "Switch" under the mouse.
- The switches, the shortcuts, the update check and the maker credit moved from the footer to the settings.

## [1.0.8] - 2026-12-24

### Added

- Pin to top: each saved account has a pin button. Pinned accounts stay at the top of the list, above the others and
  even above the Game Pass-linked one, and show a small pin. Pins are stored only in this browser, with the account.
- The toolbar icon shows the first letters of the signed-in account once more than one is saved, and a "!" when a saved
  sign-in has ended or ends within a day; its tooltip names the account and how many need a new sign-in. A switch in
  the popup turns the letters off.
- Keyboard shortcuts: Alt+Shift+S opens the popup, Alt+Shift+Z switches back to the account before the last switch.
  The "Shortcuts" link in the popup opens the browser's page to change them (in Edge too).
- Once SwapPass has moved the link twice or switched fifteen times, the popup asks once for a Chrome Web Store review
  ("Later" asks again after two weeks, then never).
- The account list works with the keyboard: Tab or the arrow keys reach a row, Enter switches to it, edits its note or
  deletes it (deleting still asks first), and screen readers hear the action and the account.

### Changed

- The look follows the common XIUSoft components: the green ends one step darker so white text on it is readable, buttons
  that cannot be used turn grey instead of fading, a pressed button gets darker, and the button that started the work
  shows a spinner.
- The move guide on Riot's pages uses the same corrected green, and the note on its account buttons is fully white.
- With no saved account the popup shows the ways to begin as rows, the recommended one first.
- Results shown inside the popup are small pills; a newer one no longer wipes out the one before it.
- The search field has a magnifier and a clear edge; the note field says what it is for while you type.

### Fixed

- Deleting the account the browser is signed in to no longer brings it back at once while automatic saving is on. It is
  saved again when you press "Save current" or sign in to it anew.
- "Save current" and "Add account" are no longer cut off when both are shown.
- The "Move to another account" button no longer squeezes the linked account's name out of view in German, English and
  other longer languages, and status lines in the popup are no longer cut off.

## [1.0.7] - 2026-12-12

### Changed

- Descriptions no longer say the link moves "without signing out": switching saved accounts is one click, but Riot
  signs the old account out when the link moves, and the store listing and READMEs now say so.
- New icon: a white game pad between two swap arrows on Xbox green, readable at toolbar size.
- Quieter look: the Game Pass card and "Add account" are no longer solid green; they are surfaces with a thin green edge,
  and green is kept for what acts. Notices, the move guide and the sign-in hint on Riot's pages are dark glass instead of
  a green block. Notices spring in, show a countdown line and wait while the pointer is on them; the guide cross-fades
  between steps instead of jumping.

- Before Game Pass moves, the popup says that Riot signs the old account out everywhere, the game client included.
- After the move, the old account's sign-in page opens by itself after a 5-second countdown (or at once, or later).

### Fixed

- Moving Game Pass shows one message at a time: no notice bubbles on top of the guide, no extra switch check while
  Riot's pages take over, and a step for the moment between unlinking and the next account.
- The popup no longer jumps between layouts as accounts are added (3 to 4 accounts shrank the Game Pass card, 5 to 6
  squeezed the rows). The card is always the slim band, rows keep their size and the list scrolls; from 10 accounts the
  rows turn to one line, with the search field.
- Clicking an account whose sign-in ended opens Riot's sign-in page for it (with "Stay signed in" ticked), instead of
  only saying the switch failed.

## [1.0.6] - 2026-12-05

### Fixed

- Riot tabs no longer show a blank page (`about:blank`) while the account changes, and after "Check all accounts" they
  were left blank; they now show a SwapPass page that says what is happening (which step of moving the link, too)
  and then go on to Riot's account page, or back to the page they were on after a check.
- Switching quickly could save one account's sign-in under another account, after which switching to that account
  kept failing (it looked like the sign-in had ended). A sign-in SwapPass has not seen is now saved only under the
  account Riot names for it, a saved sign-in that turns out to be another account's falls back to the one before it,
  and a few seconds after a switch Riot is asked again and the switch is redone if the browser ended up elsewhere.
- A switch Riot refuses leaves the browser on the account it was on, not on the session that no longer works.
- "Add account" and switching open Riot's page in the window you are looking at, not in a Riot tab of another window.

### Changed

- New icon: Siwoo, the XIUSoft mascot, with a game controller on its head, on Xbox green. The page shown while the
  account changes uses it too. The accent colour is Xbox green instead of blue, in the popup and on Riot's pages.
  Images are re-rendered.
- A livelier popup: a glow behind the header, a Game Pass card with depth, a slow sheen and a live Xbox-green dot,
  rows that come up one after another when the popup opens, a ring that turns around an account's flag while it is
  switched to and a short mark when it arrives, and buttons that give under the finger. The page shown while the
  account changes shows the icon in a turning ring, with two dots for the two steps of moving Game Pass.
  Reduced motion keeps the colours and drops the movement.
- Moving Game Pass tries to keep the account the link leaves signed in: right after the unlink SwapPass renews that
  account's sign-in and keeps the new one (Riot ends that account's sign-ins after an unlink, but not always at once).
  When Riot ends it anyway, the guide's "Linked" note and the account's row offer "Sign in again": Riot's sign-in page
  opens with "Stay signed in" ticked and the username filled in (the one that account last signed in with on this
  device; Riot itself shows usernames only in part), and once saved the browser goes back to the account it was on.
- With only one account to move Game Pass to, the popup asks once ("Move Game Pass to …?") instead of showing a list.
- The guide on Riot's page asks only for the Microsoft account pick, and stays out of Riot's own "Checking" and
  "Success" windows; its "Linked" note comes after Riot's window is closed.
- Saved sign-ins are kept fresh: every few hours, while no Riot page is open, SwapPass renews each saved account
  through Riot's sign-in and puts the browser back on the account it was on. "Check all accounts" renews them too.
  This needs the `alarms` permission (no prompt).

## [1.0.5] - 2026-12-03

### Fixed

- The account you are signed in to can be picked again when moving the link (it was dimmed and could not be clicked).
- The Game Pass card no longer says "Xbox" twice ("Xbox linked · Xbox <gamertag>").

## [1.0.4] - 2026-12-02

### Changed

- The Game Pass card has one button, "Move to another account", which turns the account list into the picker. It no
  longer names a suggested account.

## [1.0.3] - 2026-12-01

### Fixed

- Saved sign-ins ended much too often. Every switch put back the device cookie (`tdid`, behind "remember this
  browser") saved with that account, so Riot saw a new device at each switch. The browser now keeps its own device
  cookie and only the account's session cookies are swapped.

### Added

- The popup shows its version, with "Check for updates": a Chrome Web Store copy asks Chrome (and applies a waiting
  update), a copy installed from GitHub asks GitHub for the latest release and links to it.

### Changed

- The signed-in account is no longer offered as the place to move the link to.

## [1.0.2] - 2026-11-30

### Added

- Move the Game Pass link in one click. SwapPass unlinks the old account and opens Riot's Xbox link page as the new
  one, from Riot's account page; Microsoft may ask you to pick your account once. The card offers the account the
  link last came from; "Other account" (or "Move the link") turns the account list into a picker with a "Move here"
  button on each account.
- The popup updates at once when the saved accounts change (a link moved, an account saved).

### Fixed

- A switch could save the previous account's cookies under the new account when a Riot page still had a request on
  its way, which broke that account's saved sign-in. Riot tabs are now parked during a switch, and cookies are saved
  only once Riot confirms whose they are.
- Without Riot's sub cookie, switching away did not save the current account's renewed session, so it ended later.
- The signed-in account is recognized without the sub cookie (the header said "signed in to an unsaved account").
- "Delete?" no longer disappears before the second click.
- With one saved account the list card no longer leaves an empty space.

## [1.0.1] - 2026-11-29

### Added

- Signing in again to an account that is already saved now shows a notice on the page ("Saved the sign-in for …"),
  the same way a new account does. Before, the saved cookies were updated without a word. Cookies that Riot renews
  while you stay signed in, and the account changes SwapPass makes itself, still stay silent.

### Fixed


## [1.0.0] - 2026-11-28

First public release.

### Added

- Find which saved Riot account has Xbox Game Pass linked and show it at the top.
- Switch between saved Riot accounts in one click, without signing out.
- Save an account automatically on Riot sign-in and mark the new account in the popup. Can be turned off in the popup.
- Help with "Stay signed in": a hint next to the checkbox on Riot's sign-in page, and a mark on accounts that were
  saved from a temporary sign-in.
- Riot ID, username, region flag and Game Pass status for every account; notes per account.
- Mark accounts whose sign-in has expired.
- Warn when a saved sign-in expires within three days or is a temporary session with no expiry date.
- Keep the previous cookie set of each account as a fallback, verify every restore, and return to the renewed
  session after "Check all accounts", so saved sessions are not lost to a stale copy.
- Light and dark themes that follow the system.
- Nine languages: Korean, English, Japanese, Simplified Chinese, Traditional Chinese, German, French, Spanish and Brazilian Portuguese.

### Changed before the first store submission

- Redesigned the popup on the XIUSoft design system: solid surfaces instead of the cobalt card and yellow pills,
  one blue button for the main action, Phosphor icons and a light theme that follows the system.
- The Game Pass card now has its own "Switch to it" button and a link to the Riot account page, with a line on how to move the link.
- An account's state (signed in now, session ended) is written on its second line; only Game Pass keeps a chip.
- Korean text uses short noun-ending phrases (명사형) instead of full sentences.
- The "Stay signed in" hint on Riot's sign-in page uses the same design.
- Results are no longer shown as a small toast at the bottom of the popup. They appear as a large bubble at the top
  of the page you are on, with a check mark that draws itself. The popup shows the text itself only on browser pages
  that take no script, such as the new tab page. This adds the `activeTab` and `scripting` permissions.
- Many accounts no longer mean a long scroll: when the list does not fit, the Game Pass card becomes a slim band,
  and if that is not enough each account takes one line and the footer gets shorter (about 11 accounts in view).
  From 10 accounts there is a search field (Riot ID, username, note, region).
- The Game Pass card, the main button and the notices use the XIUSoft accent gradient instead of a flat fill.
  White text keeps a contrast of at least 4.5:1 on every part of it.
- The popup footer shows only the XIUSoft credit, centered. The "unofficial tool" line stays in the README and the store listing.
- The README is available in nine languages (`docs/i18n/`).
- Ticking "Stay signed in" turns the hint into a short "done" confirmation with a check animation, then it goes away.
- After an automatic save the popup no longer opens by itself: the page shows the notice and the toolbar icon a badge.

[1.0.9]: https://github.com/XIUSoftKR/SwapPass/releases/tag/v1.0.9
[1.0.8]: https://github.com/XIUSoftKR/SwapPass/releases/tag/v1.0.8
[1.0.7]: https://github.com/XIUSoftKR/SwapPass/releases/tag/v1.0.7
[1.0.6]: https://github.com/XIUSoftKR/SwapPass/releases/tag/v1.0.6
[1.0.5]: https://github.com/XIUSoftKR/SwapPass/releases/tag/v1.0.5
[1.0.4]: https://github.com/XIUSoftKR/SwapPass/releases/tag/v1.0.4
[1.0.3]: https://github.com/XIUSoftKR/SwapPass/releases/tag/v1.0.3
[1.0.2]: https://github.com/XIUSoftKR/SwapPass/releases/tag/v1.0.2
[1.0.1]: https://github.com/XIUSoftKR/SwapPass/releases/tag/v1.0.1
[1.0.0]: https://github.com/XIUSoftKR/SwapPass/releases/tag/v1.0.0
