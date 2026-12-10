# Reviewer Agent

A read-only subagent definition at `.opencode/agents/reviewer.md`. When invoked, it inspects the current uncommitted git changes and reports only real defects, never editing the code.

## What it does

It runs `git status`, `git log`, `git diff HEAD`, and `git ls-files --others --exclude-standard`, then reads every changed or untracked file around each hunk. If nothing has changed it replies "Nothing to review." and stops. Otherwise it reports problems as `BLOCKER|MAJOR|MINOR  path:line — issue — fix`, sorted by severity, skipping style and formatting nits. It ends with `LGTM` or `N issues`.

## Key settings

- `mode: subagent` — runs as a child agent, not a top-level one.
- `steps: 25` — caps the number of steps per run.
- Edits denied on `*` — the agent can never modify files.
- Reads denied on `*.env` and `*.env.*` — secrets stay hidden.
- Shell denied by default; only narrow allows for `git status *`, `git log *`, `git diff *`, and `git ls-files *` precede the catch-all `*` deny.
- Only those four command families pass; everything else, including `git push`, `git commit`, `git reset`, and `git checkout`, hits the `*` deny. There are no explicit per-command deny rules — it can look and diff but cannot change history.

## Gotchas

- `git diff HEAD` only shows tracked changes; new files are found separately via `git ls-files --others --exclude-standard`.
- `git diff HEAD` is sticky: staged and unstaged changes are merged into one view, so you can't tell which is which from the report.
- The severity format relies on the model following the prompt exactly; longer diffs may push it past the step cap before it finishes.
