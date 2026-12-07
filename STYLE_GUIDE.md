# Seeker Frontend UI Style Guide ("Esper Etherium" Design Language)

This guide defines the visual system, CSS tokens, layout patterns, and Svelte component conventions used across [`seeker.cityoftraitors.com`](file:///home/cwisniewski/seeker/seeker.cityoftraitors.com) — and establishes the shared **Esper Etherium** design language (_Tezzeret the Seeker_ × _Mycosynth Lattice_) intended to stay cohesive across **Seeker** and the upcoming **Lattice** application.

Future agents modifying or adding UI must follow these conventions so new features blend seamlessly in both light and dark modes, on desktop and mobile.

---

## 1. Visual Identity & Core Principles

- **Inspiration**: Precision artifact-smithing (_Tezzeret the Seeker_ blue-steel & etherium filigree × _Mycosynth Lattice_ machined geometric latticework) translated into a restrained, high-density collector's ledger.
- **No Template Clutter & Material Discipline**:
  - **Keep Intentional Suite Identity**: Preserve the `64px` `--lattice-bg` diamond grid (shared through-line across `cityoftraitors.com`, Seeker, and Lattice) and the `{C}`-in-a-loupe `Logo.svelte` mark.
  - **Tonal Surface Hierarchy**: Use explicit surface steps (`--color-bg-primary` canvas → `--color-bg-elevated` cards/tables → `--color-bg-secondary` recessed headers/inputs → `--color-bg-hover` state layer) with `1px` `--color-border` hairlines.
  - **No** `background-clip: text` gradient headings, **no** `backdrop-filter: blur(...)` glassmorphism, and **no** `9999px` pill soup on nav links, inputs, or metadata.
  - **No** rainbow feature-grid icon tiles, SaaS pricing gradients, or corner HUD reticles on marketing/OG graphics.
  - **No** dark-only `rgba(255, 255, 255, 0.02–0.06)` or `rgba(0, 0, 0, 0.15)` washes — always use `theme.css` surface/border tokens so Light Mode stays crisp.
  - **No** hardcoded Tailwind hexes (`#ef4444`, `#10b981`, `#22c55e`, `#34d399`, `#f59e0b`, `#a855f7`), neon glow `box-shadow`s, `shake`/`pulse` button animations, or icon-in-a-box badge spam on section headers and setting rows.
  - **No** emoji (e.g., `🔥`) inside data-table cells or ledger badges — use concise monospace tags (`Low`, `ATL`, `UNDER CAP`).
  - **Strict Color-Role Pairing**: Every solid status/brand fill (`primary`, `etherium`, `success`, `warning`, `error`) must pair with its corresponding `--color-text-on-*` ink token (never hardcoded `white`).
  - **Consistent Shape Scale (3 Tokens)**: Use `--radius-xs` (`4px` chips/inputs/avatars), `--radius-sm` (`6px` buttons/nav), and `--radius-md` (`8px` cards/tables/modals). Do not mix `50%` circular avatars with square `4px` navbar avatars.
- **Theme Switching**: Driven by `document.documentElement.setAttribute('data-theme', 'light' | 'dark')` (initialized pre-paint in [`static/theme-init.js`](file:///home/cwisniewski/seeker/seeker.cityoftraitors.com/static/theme-init.js), respecting OS `prefers-color-scheme` by default). **Never** hardcode dark-only or light-only surface/text colors where a theme token exists.

---

## 2. Typography & Icons (Self-Hosted, GDPR-Clean)

- **UI & Prose**: `IBM Plex Sans` (`400`, `500`, `600`, `700`) bundled via `@fontsource/ibm-plex-sans`, referenced via `var(--font-family)`.
- **Tabular Data, Prices & Commands**: `IBM Plex Mono` (`400`, `500`, `600`) bundled via `@fontsource/ibm-plex-mono`, referenced via `var(--font-mono)`. Always pair numeric prices, totals, counts, and table headers with `font-variant-numeric: tabular-nums`.
- **Never** set `* { font-family: ... }` — it overrides `<code>`, `<pre>`, and `.mono` elements.
- **Icon Library**: Lean, zero-dependency self-hosted geometric SVG icon component ([`src/lib/components/Icon.svelte`](file:///home/cwisniewski/seeker/seeker.cityoftraitors.com/src/lib/components/Icon.svelte)) using a `24×24` grid with `1.65px` `currentColor` strokes (`round` caps/joins) plus monochrome `fill="currentColor"` brand marks (`discord`, `ebay`) and a reduced-motion-safe `spin` prop. Do not import Font Awesome (`@fortawesome/fontawesome-free`). Use `<Icon name="layers" />` for the Seeking watchlist. Set icons use Scryfall SVGs (`https://svgs.scryfall.io/sets/{code}.svg`), inverted in dark mode via `[data-theme='dark'] .set-icon`.

---

## 3. Design Tokens (`theme.css`)

Always reference CSS custom properties from [`src/lib/styles/theme.css`](file:///home/cwisniewski/seeker/seeker.cityoftraitors.com/src/lib/styles/theme.css):

| Token                       | Light ("Mineral Platinum") | Dark ("Esper Vault")       | Usage                                                                          |
| :-------------------------- | :------------------------- | :------------------------- | :----------------------------------------------------------------------------- |
| `--color-bg-primary`        | `#f3f5f8`                  | `#0b0f17`                  | Page canvas (with 64px `--lattice-bg` diamond lattice)                         |
| `--color-bg-secondary`      | `#eaeef4`                  | `#121824`                  | Recessed plates, table headers, inputs, secondary controls                     |
| `--color-bg-elevated`       | `#ffffff`                  | `#171f2e`                  | Primary cards, ledger table surface, sticky nav, popovers                      |
| `--color-bg-hover`          | `#e4eaf3`                  | `#1f2a3d`                  | Hover states on rows, buttons, menu items                                      |
| `--color-text-primary`      | `#111622`                  | `#e8edf5`                  | Headings, card names, primary labels                                           |
| `--color-text-secondary`    | `#475266`                  | `#9aa7bc`                  | Subtitles, metadata, nav links                                                 |
| `--color-text-muted`        | `#647085`                  | `#72829c`                  | Placeholders, disabled/hint text                                               |
| `--color-primary`           | `#1d4f91`                  | `#4d88e5`                  | Esper Cobalt / Azure — primary actions, active nav, focus rings                |
| `--color-primary-dark`      | `#163d73`                  | `#3670cc`                  | Primary button hover states                                                    |
| `--color-primary-alpha`     | `rgba(29, 79, 145, 0.12)`  | `rgba(77, 136, 229, 0.16)` | Active nav tabs, selected rows, focus halos                                    |
| `--color-etherium`          | `#9a7328`                  | `#d4a84f`                  | Etched etherium brass/gold — Foil/Etched, Premium tier, Demo tag               |
| `--color-etherium-bg`       | `rgba(154, 115, 40, 0.10)` | `rgba(212, 168, 79, 0.12)` | Subtle etherium highlight plates                                               |
| `--color-etherium-border`   | `rgba(154, 115, 40, 0.34)` | `rgba(212, 168, 79, 0.36)` | Etherium accent hairlines                                                      |
| `--color-border`            | `#d4dce7`                  | `#253044`                  | Machined 1px hairlines, card/table dividers                                    |
| `--color-border-hover`      | `#b2bfd2`                  | `#384763`                  | Input/button hover borders                                                     |
| `--color-success`           | `#16794c`                  | `#34c77b`                  | Available stock, best-price & under-cap highlights                             |
| `--color-warning`           | `#b4690e`                  | `#e5a93c`                  | Warnings, cooldowns                                                            |
| `--color-error`             | `#c92a2a`                  | `#f06565`                  | Out-of-stock indicators, destructive actions, error callouts                   |
| `--color-mythic`            | `#b84214`                  | `#f07b42`                  | Mythic rarity tags (paired with `--color-mythic-bg` / `--color-mythic-border`) |
| `--lattice-bg`              | Esper cobalt diamond SVG   | Esper azure diamond SVG    | Subtle 64px geometric diamond lattice (echoing `cityoftraitors.com`)           |
| `--nav-height`              | `58px`                     | `58px`                     | Sticky navbar height                                                           |
| `--radius-xs` / `sm` / `md` | `4px` / `6px` / `8px`      | `4px` / `6px` / `8px`      | Shared machined corner scale                                                   |

---

## 4. Layout, Surfaces & Radii

- **Page Widths & Editorial Alignment**:
  - Wide workspace views (`/seeking`, navbar, demo banner, footer): `max-width: 1540px; margin: 0 auto; padding: 0 1rem;`
  - Search workbench (`/`): `max-width: 920px` **left-aligned** catalog layout (`.home-container`, `.search-hero`) with a quiet `border-top: 1px solid var(--color-border)` inline utility strip (no boxed callout card or decorative left accent bar).
  - Reference & account views (`/about`, `/account`): `860px`–`880px` container. On `/about`, present monitored storefronts in a scannable **Storefronts Reference Table** (`Storefront | Region | Notes`, monospace region/status) rather than uniform icon-tile grids.
  - **No decorative static stripes**: Keep `border-top: 2px solid var(--color-primary)` exclusively on the sticky `.navbar` suite bar and semantic `inset 3px 0 0` row stripes in `SeekingCardRow.svelte`; omit decorative accent bars on static cards, modals, and empty states.
- **Border Radius Scale**:
  - `var(--radius-xs)` (`4px`): Micro-tags, condition chips, inline badges (`MAX`, `MIN`, `UNDER CAP`, `FOIL`, `DEMO`), version/region stamps.
  - `var(--radius-sm)` (`6px`): Buttons, inputs, nav links, `34px` toolbar controls, dropdown items.
  - `var(--radius-md)` (`8px`): Elevated cards, ledger table container, modals, popovers, mobile row cards.
- **Toolbar Baseline Alignment**: All desktop controls inside `.workspace-toolbar` (quick-add, search box, filter buttons, selects, cost summary, card counter, import, icon buttons) must share a uniform `height: 34px`.
- **Sticky Table Column Opacity Rule**:
  - On desktop (`>= 769px`), `td.col-card` is `position: sticky; left: 0; z-index: 5;`.
  - **Never** apply a bare semi-transparent `rgba(...)` background to a sticky cell — scrolled vendor columns will bleed through. Layer tints over solid `var(--color-bg-elevated)`:
    ```css
    background:
    	linear-gradient(0deg, rgba(22, 121, 76, 0.045), rgba(22, 121, 76, 0.045)),
    	var(--color-bg-elevated);
    ```

---

## 5. Semantic Color & Status Conventions

### Stock, Price Caps & Selection (`SeekingCardRow.svelte`)

Maintain clear visual hierarchy on table rows (desktop) and card grids (mobile):

1. **Selected (`tr.selected`)** — Highest priority: `var(--color-primary-alpha)` background + `inset 3px 0 0 var(--color-primary)` left stripe.
2. **In Stock + Under Cap (`tr.under-cap:not(.selected)`)** — Subtle emerald tint (`rgba(22, 121, 76, 0.075)`) + solid `inset 3px 0 0 var(--color-success)` left bar + `UNDER CAP` micro-tag.
3. **In Stock (`tr.in-stock:not(.selected)`)** — Lighter emerald tint (`rgba(22, 121, 76, 0.045)`) + `inset 3px 0 0 rgba(22, 121, 76, 0.45)` left bar.
4. **Out of Stock** — Neutral `var(--color-bg-elevated)` surface with `<Icon name="x-circle" />`.

### Badges, Finishes & Tiers

- **Finishes**: `Nonfoil` (never `Non-Foil`), `✦ Foil`, `◈ Etched` (`.foil-variant` — etched etherium gold; never mix `◆` or `✦` on Etched).
- **Marketplace Casing**: `CardTrader`, `TCGplayer`, `Mana Pool`, `Card Kingdom`, `eBay` (never `EBay`), `HiMarket`, `Hareruya`, `Ruten`, `Cardmarket` (never `CardMarket`).
- **Condition Micro-Tags**: `4px`/`3px` mono tags (`NM` green, `SP`/`LP` blue, `MP` amber, `HP`/`PO`/`DMG` orange).
- **Membership Tier Tags** (`global.css`):
  - `Basic`: Neutral secondary plate
  - `Premium`: Etched etherium (`--color-etherium-bg` / `--color-etherium-border` / `--color-etherium`)
  - `Legacy`: Esper Cobalt (`--color-primary-alpha` / `--color-primary`)
  - `Banned`: Semantic error plate (`--color-error-bg` / `--color-error`)
- **Discord Embed Accents** (`DemoAlertPreviewModal.svelte` — match backend Discord embeds):
  - Restock: `#2563EB` · Price Drop: `#10B981` · Historical Low: `#FF4500` · Daily Digest: `#4F46E5`

---

## 6. Navigation, Modals & Responsive Breakpoints

- **Top Navbar** (`+layout.svelte`):
  - Solid `var(--color-bg-elevated)` `.navbar` (`height: var(--nav-height)`, `border-top: 2px solid var(--color-primary)`, `border-bottom: 1px solid var(--color-border)`, `z-index: 1000`).
  - Desktop route order: `Search` -> `Seeking` -> `About` using `var(--radius-sm)` rectangular links with `class:active` + `aria-current="page"`. Brand title uses `<span class="brand-name">` (non-heading) and `.username` truncates cleanly at `140px`. Theme toggle stays visible on mobile viewports for logged-out visitors.
- **Mobile Bottom Navigation** (`+layout.svelte`, `<= 768px`):
  - Hides desktop `.nav-link` links and renders `.mobile-bottom-nav` as a fixed 3-column bottom bar (`Search` | `Seeking` | `Account` when signed in, or `Search` | `Demo` | `About` for logged-out visitors), moving `About` into the signed-in account dropdown.
  - `.layout.has-chrome` adds `padding-bottom: calc(60px + env(safe-area-inset-bottom))`; floating mobile controls (`.floating-bulk-bar`, `.scroll-top-btn`) offset to `calc(68px + env(safe-area-inset-bottom))` / `calc(72px + env(safe-area-inset-bottom))` to clear the bar.
- **Floating Action Bars & Contrast** (`BulkActionModals.svelte`, `theme.css`):
  - Fixed centered bars using `left: 50%; transform: translateX(-50%);` **must** specify `width: max-content; max-width: calc(100vw - 2rem);`.
  - Solid status/brand fills (`etherium`, `warning`, `error`) pair with `--color-text-on-etherium`, `--color-text-on-warning`, and `--color-text-on-error` instead of hardcoded white text.
- **Footer Suite Colophon** (`Footer.svelte`):
  - Renders the shared monochrome 3-mark suite colophon (`City of Traitors` nested diamond crest / `Seeker` `{C}`-in-loupe mark with `class="suite-item current"` / `Lattice` 2×2 matrix diamond) above the copyright, Discord invite trigger, version stamp, and Wizards of the Coast Fan Content notice.
- **Breakpoints**:
  - `>= 769px`: Multi-column ledger `<table>` with sticky `col-card` and single-row toolbar/bulk bar.
  - `<= 768px`: Bottom tab navigation active; rows transform into 6-column CSS Grid cards (`--color-bg-elevated`, `border-radius: var(--radius-md)`).
  - `<= 640px`: Full-width stacked modal/action buttons with `>= 40px`–`44px` tap targets.

---

## 7. Svelte & Security Rules

- Never render untrusted strings with `{@html ...}` without sanitization.
- Always sanitize dynamic external links with `sanitizeExternalUrl()` and include `rel="noopener noreferrer"` on `target="_blank"`.
- Keep all fonts, icons, and static assets self-hosted (no external CDNs).
- Never execute local unit test runners (`vitest` / `npm test`); unit tests run exclusively in GitHub Actions CI (`GITHUB_ACTIONS=true`).
