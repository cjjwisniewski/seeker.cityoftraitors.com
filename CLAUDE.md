# Seeker UI Guidelines

## Git Commit & Push Policy
- **Always commit and push changes** to the remote repository (`git push`) after completing a logical change.
- **Always use the Conventional Commits format** (e.g., `feat(ui): ...`, `fix(ui): ...`, `perf(search): ...`, `chore: ...`).

## UI Style Guide
- Follow [`STYLE_GUIDE.md`](./STYLE_GUIDE.md) for all frontend styling, CSS theme tokens, layout/responsive rules, semantic status colors, and Svelte/security conventions.

## Local Runtime Environment
- **`node` and `npm` are not installed locally** on the host. Whenever `node` or `npm` commands are required (e.g., builds, checks, linting, or lockfile updates), execute them inside a container (e.g., `docker run --rm -v "$PWD:/work" -w /work node:22-slim ...`).

## Testing & Linting (CI-Only Unit Tests; Local Lint/Format Allowed)
- **Local formatting & linting are allowed pre-commit**: You may run `npm run format`, `npm run lint`, and `npm run check` inside a container (`node:22-slim`) before committing to prevent formatting/lint fixup commits on `main`.
- **DO NOT run unit tests locally (`vitest` / `npm test` / `pytest`)**.
- Automated frontend tests (`npm run test` via `scripts/run-tests.mjs`) execute **exclusively inside GitHub Actions CI (`GITHUB_ACTIONS=true`)**. Agents may create and edit test files and CI workflows, but must **NEVER execute test runners locally**.
