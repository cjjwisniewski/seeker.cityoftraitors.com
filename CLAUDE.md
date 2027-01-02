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

## Privacy & GDPR Compliance
- **Self-Host Fonts, Icons & Static Assets**: Do not load fonts, icons, stylesheets, or scripts from third-party CDNs (e.g., `fonts.googleapis.com`, `fonts.gstatic.com`, `cdnjs.cloudflare.com`, `unpkg.com`, `jsdelivr.net`). Keep `IBM Plex Sans` (`@fontsource/ibm-plex-sans`), `IBM Plex Mono` (`@fontsource/ibm-plex-mono`), and inline SVG icons (`src/lib/components/Icon.svelte`) bundled locally so visitor IP addresses are not leaked to third-party asset CDNs.
- **Minimize Third-Party Requests**: Do not add third-party analytics, ad trackers, or non-essential cookies. Only allow strictly necessary functional external origins (Azure APIM `seeker.azure-api.net`, Scryfall card imagery/SVGs/API, and Discord OAuth/CDN avatars; FX conversions run strictly server-side) as explicitly permitted in `seeker_infra/dns/main.tf`.
- **Keep CSP Tight**: Keep `style-src` and `font-src` restricted to `'self'` (plus `'unsafe-inline'` / `data:` where required) in `seeker_infra/dns/main.tf`.
