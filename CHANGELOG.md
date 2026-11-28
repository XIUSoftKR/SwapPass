# Changelog

All notable changes to SwapPass are recorded here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [1.0.0] - 2026-11-28

First public release.

### Added

- Find which saved Riot account has Xbox Game Pass linked and show it at the top.
- Switch between saved Riot accounts in one click, without signing out.
- Save an account automatically on Riot sign-in, with a confirmation page. Can be turned off in the popup.
- Help with "Stay signed in": a short guide before the Riot sign-in page opens, a hint next to the checkbox on
  that page, and a clear result afterwards (how long the sign-in lasts, or that it is temporary).
- Riot ID, username, region flag and Game Pass status for every account; notes per account.
- Mark accounts whose sign-in has expired.
- Warn when a saved sign-in expires within three days or is a temporary session with no expiry date.
- Keep the previous cookie set of each account as a fallback, verify every restore, and return to the renewed
  session after "Check all accounts", so saved sessions are not lost to a stale copy.
- Light and dark themes that follow the system.
- Nine languages: Korean, English, Japanese, Simplified Chinese, Traditional Chinese, German, French, Spanish and Brazilian Portuguese.

[1.0.0]: https://github.com/XIUSoftKR/SwapPass/releases/tag/v1.0.0
