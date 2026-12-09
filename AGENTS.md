# AGENTS.md

## Code Quality & Simplicity
- **Minimal code:** Write the shortest, simplest solution that solves the exact request. Never add unrequested features, speculative abstractions, or wrapper classes.
- **Small, focused functions:** Keep functions concise (~25–30 lines max) and single-purpose. Prefer standard language built-ins and existing project utilities over new helpers.
- **Boundary-only error handling:** Validate and catch errors only at external boundaries (user input, network, disk/database). Trust internal function calls.
- **No fluff:** Never write comments explaining obvious code; comment only non-obvious edge cases. Do not reformat or refactor unrelated code.
- **TDD mode:** When tests exist for a task, write only the minimal code required to pass them—never modify test assertions to force a pass.

## Anti-Hallucination
- **Verify before using:** Only import dependencies already listed in the project manifest (e.g., `package.json`, `pyproject.toml`, `go.mod`). Check existing exports and file paths before referencing them.
- **Match existing patterns:** Follow the repository's current naming, typing, and folder conventions instead of introducing new patterns.

## Workflow & Verification
- **Fast, scoped planning:** In plan mode, list only the target files and planned changes in ≤3 bullets. Do not over-analyze straightforward tasks, but ask for confirmation before modifying more than 3 files.
- **Surgical diffs:** Edit only the lines required for the task.
- **Verify changes:** Run the project's existing test, typecheck, or lint command before finishing.
