Shared XIUSoft rules: /Volumes/SSD/XIUSoft/dev-rules/AGENTS.md (on Windows C:\dev-rules\AGENTS.md). They win over anything below.

# SwapPass agent instructions

## Design

- Colors, component states and the parts that stay SwapPass's own: `docs/DESIGN.md`. Read it before changing the look.

## Branches

- Branch names: `feat/<topic>`, `fix/<topic>`, `chore/<topic>`, `docs/<topic>`, `release/<version>`; lowercase kebab-case topic. Do not use `claude/`, `ticket/`, `design/`, `integrate/`, or a username prefix (such as `XIU-kr/`).
- Merge or delete branches within days; the branch is deleted automatically on merge.

## Commits and PRs

- Summary in imperative mood, lowercase start, no trailing period, about 72 characters max. Types: `feat`, `fix`, `docs`, `chore`, `refactor`, `perf`, `test`, `build`, `ci`, `style`, `revert`. Scope is optional and names the area (e.g. `apple`, `android`, `windows`, `core`, `release`). Breaking changes use `!` after the type/scope.
- Examples: `feat(android): add home summary card`, `fix(apple): keep split pane on rotate`, `chore(release): 1.1.0`.
- Body (optional) explains why, wrapped at 72 characters.
- Merge PRs with a merge commit; PR titles follow the same format.

## Checks

- There is no GitHub Actions CI. While adding a feature, run only the checks that build nothing (`cargo fmt`, `cargo check`,
  `clippy`) before you push, and say "작성 끝, 빌드·테스트 전" in the PR. Run the full check below when xiu says to release,
  for everything merged since the last release (shared rules, "Build, test and release in one go"). Build the tools first
  (again after pulling changes to `tools/`), and when you change `tools/` also run its tests:
  - `dev-lock run build-light-mac -- cargo build --release -p tools`
  - `dev-lock run build-light-mac -- cargo test -p tools`
  - `target/release/tools check` and `target/release/tools package` (they take the `build-light-mac` slot themselves)
- Before the Chrome Web Store and Edge Add-ons submission and the GitHub release, deploy the website (platform
  `sites/swappass`, https://swappass.xiu.kr) showing the new version, once the checks pass and the new screenshots exist
  (shared rules, "The website goes first").

## Scripts and tools

- Repository tools are subcommands of the Rust crate `tools/`; `target/release/tools --help` lists them. UI text lives in
  `scripts/locales.json`.
- `scripts/test-background.js` (needs Node.js; `tools check` runs it) and `scripts/render-images.js` (needs Node.js,
  Playwright and Chromium or Chrome) are still JavaScript. So is `scripts/test-keyboard.js`, the keyboard test of the
  account list in a test browser (needs Playwright and its Chromium); run it when you change the list.
