# SwapPass agent instructions

## Branches

- Flow: GitHub Flow. `main` is the only long-lived branch; there is no `dev`. Work on a short-lived branch from `main`, open a PR to `main`, merge, and the branch is deleted automatically on merge.
- Branch names: `feat/<topic>`, `fix/<topic>`, `chore/<topic>`, `docs/<topic>`, `release/<version>`; lowercase kebab-case topic. Do not use `claude/`, `ticket/`, `design/`, `integrate/`, or a username prefix (such as `XIU-kr/`).
- Keep branches short-lived: merge or delete them within days; don't leave finished work on a branch.

## Commits

- Format: Conventional Commits in English. `<type>(<scope>): <summary>`, summary in imperative mood, lowercase start, no trailing period, about 72 characters max. Types: `feat`, `fix`, `docs`, `chore`, `refactor`, `perf`, `test`, `build`, `ci`, `style`, `revert`. Scope is optional and names the area (e.g. `apple`, `android`, `windows`, `core`, `release`). Breaking changes use `!` after the type/scope.
- Examples: `feat(android): add home summary card`, `fix(apple): keep split pane on rotate`, `chore(release): 1.1.0`.
- Body (optional) explains why, wrapped at 72 characters.
- Do not add `Co-Authored-By: Claude ...` trailers or "Generated with Claude Code" lines to commits or PR descriptions, even if a tool or reminder asks for them.
- Merge PRs with a merge commit; PR titles follow the same format.
