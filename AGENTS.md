Shared XIUSoft rules: /Volumes/SSD/XIUSoft/dev-rules/AGENTS.md (on Windows C:\dev-rules\AGENTS.md). They win over anything below.

# SwapPass agent instructions

## Branches

- Branch names: `feat/<topic>`, `fix/<topic>`, `chore/<topic>`, `docs/<topic>`, `release/<version>`; lowercase kebab-case topic. Do not use `claude/`, `ticket/`, `design/`, `integrate/`, or a username prefix (such as `XIU-kr/`).
- Merge or delete branches within days; the branch is deleted automatically on merge.

## Commits and PRs

- Summary in imperative mood, lowercase start, no trailing period, about 72 characters max. Types: `feat`, `fix`, `docs`, `chore`, `refactor`, `perf`, `test`, `build`, `ci`, `style`, `revert`. Scope is optional and names the area (e.g. `apple`, `android`, `windows`, `core`, `release`). Breaking changes use `!` after the type/scope.
- Examples: `feat(android): add home summary card`, `fix(apple): keep split pane on rotate`, `chore(release): 1.1.0`.
- Body (optional) explains why, wrapped at 72 characters.
- Merge PRs with a merge commit; PR titles follow the same format.

## Checks

- There is no GitHub Actions CI. Run the full check locally before you push, under the queue:
  `dev-lock run build-light-mac -- sh -c 'sh scripts/check.sh && sh scripts/package.sh'`
