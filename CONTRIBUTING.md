# Contributing to SwapPass

Thanks for taking the time. This is a small project, so the process is light. You can write issues and pull
requests in your own language; code, comments and commit messages are in English.

## Before you start

- **Bugs and ideas**: open an [issue](https://github.com/XIUSoftKR/SwapPass/issues/new/choose) first for anything bigger than a small fix, so we can agree on the direction.
- **Security problems**: do not open an issue. Follow [SECURITY.md](SECURITY.md).
- **Never share real cookies, session values or account credentials** in issues, pull requests or screenshots. Blur Riot IDs you do not want public.

## What fits the project

SwapPass has one purpose: managing which Riot account an Xbox Game Pass is linked to. Changes that fit:

- fixes for switching, saving and "check all"
- handling changes on Riot's account site
- translation corrections
- accessibility and small interface improvements

Changes that are out of scope:

- anything that automates gameplay, the game client or Riot's sign-in form
- new host permissions, remote code, analytics or ads
- support for other sites

## Setup

To run the checks you need Node.js and [Rust](https://rustup.rs). Build the repository tools once, and again when `tools/`
changes: `cargo build --release -p tools`.

1. Fork and clone the repository.
2. Open `chrome://extensions`, turn on **Developer mode**, click **Load unpacked** and choose the `extension/` folder.
3. After each change, press the reload button on the SwapPass card.

## Making a change

- **Text**: every user-facing string lives in [`scripts/locales.json`](scripts/locales.json), one list per message with nine
  entries in the order of `locales`. Edit it and run `target/release/tools build-locales`. Do not edit `extension/_locales/` by hand.
  If you add a message and cannot translate it into every language, add your best English and say so in the pull request.
- **README**: `README.md` (English) is the source. The translated READMEs in `docs/i18n/<lang>/` are generated from
  `docs/i18n/strings/<lang>.json` by `target/release/tools build-docs`; edit the strings, not the generated files.
  If you change the README and cannot update a translation, say so in the pull request. The other documents and
  the issue forms are in English only.
- **Style**: plain JavaScript, no build step, no dependencies. Follow the code around your change. Colors come from the
  tokens on `:root` in each page; do not add one-off colors. [docs/DESIGN.md](docs/DESIGN.md) has the values and the
  component states.
- **Permissions**: a pull request that adds a permission or a host must explain why nothing narrower works.
- **Checks**: run `target/release/tools check` and `target/release/tools package` before you push; there is no CI on
  GitHub. If you changed `tools/`, also run `cargo test -p tools`. The check includes
  `scripts/test-background.js`, which runs the service worker against a fake browser; add a case there when you change
  saving, switching or "check all".
- **Testing**: `node scripts/test-keyboard.js` presses the keys of the account list in a test browser (it needs
  [Playwright](https://playwright.dev) and its Chromium); run it when you change the list. Nothing else is tested in a
  browser automatically, so describe in the pull request what you tried in a real one (saving, switching, "check all",
  both themes).

## Commit messages

Commits follow [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/):

```
<type>(<scope>): <summary>

<body: what changed and why, wrapped at about 72 columns>
```

- **type**: `feat` (something a user can see or do), `fix` (a bug), `docs`, `style` (look only, no behaviour),
  `refactor`, `test`, `build` (packaging, scripts), `ci`, `chore`.
- **scope** is optional and names the part that changed: `popup`, `notice`, `hint`, `session`, `i18n`, `store`, `images`.
- **summary**: lower case, imperative ("add", not "added"), no full stop, at most about 72 characters.
- A change that breaks saved data or removes a feature has `!` after the type or scope and a `BREAKING CHANGE:` line in the body.

Examples: `feat(popup): add a search field for long account lists`, `fix(session): restore the renewed cookie after a check`.

## Pull requests

- Keep one topic per pull request.
- Write the title like a commit message (`type(scope): summary`); it becomes the merge commit.
- Fill in the template. Screenshots help for anything visible.
- Add a line to [CHANGELOG.md](CHANGELOG.md) under an "Unreleased" heading for user-visible changes.

The extension version in `extension/manifest.json` is changed by the maintainers at release time; please leave it as it is.

## License

By contributing, you agree that your contribution is released under the [MIT License](LICENSE).
