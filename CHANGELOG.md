# Changelog

All notable changes to SwapPass are recorded here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Changed

- Redesigned the popup on the XIUSoft design system: solid surfaces instead of the cobalt card and yellow pills,
  one blue button for the main action, Phosphor icons and a light theme that follows the system.
- The Game Pass card now has its own "Switch to it" button and a link to the Riot account page, with a line on how to move the link.
- An account's state (signed in now, session ended) is written on its second line; only Game Pass keeps a chip.
- Korean text reads friendlier (해요체).
- The confirmation page after saving an account and the "Stay signed in" hint on Riot's sign-in page use the same design.

## [1.0.0] - 2026-11-28

First public release.

### Added

- Find which saved Riot account has Xbox Game Pass linked and show it at the top.
- Switch between saved Riot accounts in one click, without signing out.
- Save an account automatically on Riot sign-in, with a confirmation page. Can be turned off in the popup.
- Help with "Stay signed in": a hint next to the checkbox on Riot's sign-in page, and a clear result afterwards
  (how long the sign-in lasts, or that it is temporary).
- Riot ID, username, region flag and Game Pass status for every account; notes per account.
- Mark accounts whose sign-in has expired.
- Warn when a saved sign-in expires within three days or is a temporary session with no expiry date.
- Keep the previous cookie set of each account as a fallback, verify every restore, and return to the renewed
  session after "Check all accounts", so saved sessions are not lost to a stale copy.
- Light and dark themes that follow the system.
- Nine languages: Korean, English, Japanese, Simplified Chinese, Traditional Chinese, German, French, Spanish and Brazilian Portuguese.

[1.0.0]: https://github.com/XIUSoftKR/SwapPass/releases/tag/v1.0.0
