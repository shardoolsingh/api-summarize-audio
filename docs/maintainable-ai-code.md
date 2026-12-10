# AI Coding Playbook: Minimizing Bloat & Shipping Maintainable Code

A production-tested workflow and ruleset for keeping AI-generated code concise, predictable, and shippable across any project.

---

## 1. Drop-In `AGENTS.md` (Repo Root)
Save this as `AGENTS.md` in your repository root (or `~/.config/opencode/AGENTS.md` globally). Treat it as a **living document**: whenever an AI repeats a bad pattern, add a one-line rule here in the same commit.

```markdown
# AGENTS.md

## Code Quality & Simplicity
- **Minimal code:** Write the shortest, simplest solution that solves the exact request. Never add unrequested features, speculative abstractions, or wrapper classes.
- **Small, focused functions:** Keep functions concise (~25–30 lines max) and single-purpose. Prefer standard language built-ins and existing project utilities over new helpers.
- **Boundary-only error handling:** Validate and catch errors only at external boundaries (user input, network, disk/database). Trust internal function calls.
- **Strict types, no `any`:** Define explicit input/output types or interfaces before writing logic. Never bypass the typechecker.
- **No fluff:** Never write comments explaining obvious code; comment only non-obvious edge cases. Do not reformat or refactor unrelated code.

## Anti-Hallucination
- **Verify before using:** Only import dependencies already listed in the project manifest (e.g., `package.json`, `pyproject.toml`, `go.mod`). Check existing exports and file paths before referencing them.
- **Match existing patterns:** Follow the repository's current naming, typing, and folder conventions instead of introducing new patterns.

## Workflow & Verification
- **Fast, scoped planning:** In plan mode, list only the target files and planned changes in ≤3 bullets. Do not over-analyze straightforward tasks, but ask for confirmation before modifying more than 3 files.
- **TDD mode:** When tests exist for a task, write only the minimal code required to pass them—never modify test assertions to force a pass.
- **Surgical diffs:** Edit only the lines required for the task.
- **Verify changes:** Run the project's existing test, typecheck, or lint command before finishing.
```

---

## 2. The Production AI Loop (Spec → Types → Tests → Code)
Treat the LLM like a fast, over-eager junior developer: give it rigid contracts so it cannot guess or over-engineer.

1. **Write a tiny spec & type contract first:** Before generating logic, define a 5-line spec and the exact function signatures, types, or schemas. Models hallucinate far less when constrained by rigid input/output shapes.
2. **Never generate tests and implementation in the same prompt:** If the AI writes both, it will write tests tailored to pass its own bloated code.
3. **Write 2–4 small failing tests first** (manually or in an isolated prompt) covering the exact expected behavior.
4. **Run the implementation prompt:**
   > *"Run the test suite, confirm the new tests fail, and write the minimal implementation in `<target-file>` to make them pass. Do not modify any test files."*

---

## 3. Deterministic Tooling Over Prompt Begging
Do not waste tokens asking the AI to format code or catch unused imports—offload that to fast deterministic tools:

* **Strict compiler/typechecker:** Use TypeScript (`strict: true`), Python type hints (`mypy`/`pyright`), Go, or Rust as an automated guardrail that rejects hallucinated shapes immediately.
* **Fast linters & formatters:** Wire up tools like Biome, ESLint, Prettier, or Ruff so formatting and dead code are cleaned up automatically after edits.

---

## 4. Daily Session & PR Hygiene
Even the best rules degrade as context windows fill up ("context rot"). Keep your workflow tight:

* **One task per session:** Start a fresh chat (`/new` or `/clear`) after every single feature, bug fix, or refactor.
* **Ship tiny diffs:** Break features into small, reviewable chunks (~50–100 lines per task) instead of prompting entire modules at once.
* **Feed only relevant files:** Explicitly reference the 2–3 files the agent needs instead of letting it wander the whole repo.
* **Anchor with examples:** Point to an existing file or function as a template (e.g., *"Follow the exact pattern in `src/utils/date.js`"*).
* **Revert instead of arguing:** If an agent produces 100 lines when 20 would do, undo/revert the diff, tighten your prompt, and regenerate from a clean state rather than asking it to "clean up" messy code.
