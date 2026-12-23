# Seeker (`seeker.cityoftraitors.com`)

**Seeker** is a Magic: The Gathering stock tracking, historical pricing, and Discord alert platform. Built as a SvelteKit static SPA backed by Azure Functions (Python 3.11), Azure API Management, and a containerized Cardmarket worker, it monitors card availability across 9 international marketplaces and delivers Discord DM alerts, daily digests, and `/seeker` slash commands.

- **Live App:** [https://seeker.cityoftraitors.com](https://seeker.cityoftraitors.com)
- **Interactive Demo (no sign-in):** [https://seeker.cityoftraitors.com/demo](https://seeker.cityoftraitors.com/demo)

---

## Ecosystem Repositories

| Repository | Visibility | Role |
| :--- | :--- | :--- |
| **`seeker.cityoftraitors.com`** *(this repo)* | Public | SvelteKit + TypeScript SPA, Esper Etherium design system (light/dark tokens, self-hosted IBM Plex typography, inline SVG icons), Scryfall discovery, and offline `/demo` mode. |
| **`seeker_functions`** | Private | Azure Functions (Python 3.11) backend for Discord OAuth2, HS256 JWT issuance, `/seeker` slash commands, inactivity automation, and queue-driven marketplace workers. |
| **`seeker_checkCardmarketStock`** | Private | Dockerized Cardmarket worker behind a WireGuard EU VPN + Byparr sidecar, plus the `seeker-metrics` InfluxDB collector and Grafana dashboard JSON. |
| **`seeker_infra`** | Private | Terraform IaC for Azure APIM, IP-restricted Function Apps, Table/Queue/Blob Storage, Entra ID OIDC, and Cloudflare DNS/security rulesets. |

---

## Architecture Diagrams

### 1. Edge, Security Boundary & Cloud Infrastructure

```mermaid
flowchart TD
    Browser["User Browser (SvelteKit SPA)"]
    CF["Cloudflare Edge\n(CSP · HSTS · SPA Fallback)"]
    WebStorage[("Azure Storage $web\n(Static SPA Hosting)")]
    Scryfall["Scryfall API\n(Search · Prints · Foreign Editions · SVG Symbols)"]

    subgraph AzureGateway["Azure API Management (APIM) Security Boundary"]
        Strip["Strip Spoofable Identity Headers"]
        JWT["Validate Custom HS256 JWT"]
        CORS["Strict Origin & Header CORS"]
        Headers["Inject Verified Identity + Defensive Headers"]
        Strip --> JWT --> CORS --> Headers
    end

    subgraph Compute["Azure Compute (IP-Restricted to APIM Only)"]
        FA["Azure Function App (Linux Python 3.11)"]
    end

    subgraph Data["Azure Storage & Backups"]
        Tables[("Azure Table Storage\n(User Lists · Settings · Price History · Catalog Snapshots)")]
        Queues[["Azure Storage Queues\n(Per-Marketplace + Alert Queues + Poison Queues)"]]
        Blobs[("Azure Blob Storage\n(Daily Gzipped Table Backups)")]
    end

    subgraph Homelab["Homelab Worker & Observability"]
        CM["Cardmarket Worker\n(WireGuard EU VPN + Byparr)"]
        Metrics["seeker-metrics\n(5m Polling Collector)"]
        Grafana["InfluxDB v2 -> Grafana\n(Seeker Operations)"]
        Metrics --> Grafana
    end

    Browser -->|"HTTPS Static Assets"| CF --> WebStorage
    Browser -->|"Client-Side Card Discovery"| Scryfall
    Browser -->|"REST API (/seeker/*, /auth/* with Bearer JWT)"| Strip
    Headers --> FA
    FA -->|"Read / Write (ETag Concurrency)"| Tables
    FA -->|"Enqueue / Dequeue"| Queues
    FA -->|"Scheduled Backup"| Blobs
    CM <-->|"Dequeue / ETag Update / Alerts"| Queues & Tables
    Metrics -->|"Read Queue Depths & Heartbeat"| Queues & Tables
```

### 2. Event-Driven Marketplace & Alert Pipeline

```mermaid
flowchart TD
    HTTP["Authenticated REST API\n(Add / Update / Manual Check)"] -->|"Enqueue"| Queues[["Marketplace Stock Queues"]]
    Sched["Scheduled Polling Timer"] -->|"Enqueue Due Checks"| Queues
    Requeue["Admin / User Requeue"] -->|"Enqueue"| Queues
    Inactivity["Daily Inactivity Timer\n(60d Warn / 67d Pause)"] --> Tables[("Azure Table Storage")]
    CatalogSync["2h Catalog Snapshot Syncs\n(Purge-Guarded Upserts)"] --> Tables

    Queues --> CT["CardTrader (API)"]
    Queues --> TCG["TCGPlayer (Native API)"]
    Queues --> MP["Mana Pool (API)"]
    Queues --> EB["eBay (Browse API + Proxy Filter)"]
    Queues --> HM["HiMarket (Snapshot · HKD -> USD)"]
    Queues --> CK["Card Kingdom (Snapshot + Promo Index)"]
    Queues --> HR["Hareruya (Unisearch · JPY -> USD)"]
    Queues --> RT["Ruten (Variant Search · TWD -> USD)"]
    Queues --> CM["Cardmarket (EU WireGuard + Byparr · EUR -> USD)"]

    CT & TCG & MP & EB & HM & CK & HR & RT & CM -->|"Atomic ETag Update"| Tables
    CT & TCG & MP & EB & HM & CK & HR & RT & CM -->|"Restock / Price Drop"| AlertQ[["Stock Alert Queue"]]

    AlertQ --> AlertTimer["Alert Drain Timer (1m)"] -->|"Direct Item DM"| Discord["Discord Users"]
    DigestTimer["Daily Digest Timer (Hourly)"] -->|"Chunked Summary DM"| Discord
    Slash["Discord /seeker Slash Commands\n(Ed25519 Signed Webhook)"] -->|"Direct Query / Mutate"| Tables
```

### 3. Discord OAuth2 & JWT Authentication Flow

```mermaid
sequenceDiagram
    actor User
    participant SPA as SvelteKit SPA (/login, /callback)
    participant Discord as Discord OAuth2
    participant APIM as Azure APIM
    participant AuthFn as Backend Auth

    User->>SPA: Sign in with Discord
    SPA->>Discord: Redirect with client_id & signed CSRF state
    Discord-->>SPA: Redirect to /callback?code=...&state=...
    SPA->>APIM: POST /auth/login (code, state)
    APIM->>AuthFn: Forward request
    AuthFn->>Discord: Exchange code & verify required guild/role
    Discord-->>AuthFn: Discord user profile & roles
    AuthFn-->>SPA: Issue 7-day HS256 JWT + user profile
    SPA->>SPA: Persist session in auth.ts store
    Note over SPA,APIM: Subsequent requests attach Authorization: Bearer <JWT>
    SPA->>APIM: Authenticated API call
    APIM->>APIM: Validate JWT & inject verified user ID header
    APIM->>AuthFn: Forward verified request
```

### 4. Live Mode vs. Isolated Demo Mode (`/demo`)

```mermaid
flowchart LR
    subgraph Demo["Isolated Demo Mode (/demo)"]
        DemoPage["demo/+page.svelte"]
        DemoStore["demoStore.ts (localStorage)"]
        DemoSeed["demoSeed.ts (Sample Cards & History)"]
        DemoPrice["demoPricing.ts (Scryfall Baseline)"]
        DemoModal["DemoAlertPreviewModal.svelte"]
        DemoPage --> DemoStore
        DemoSeed --> DemoStore
        DemoPrice --> DemoStore
        DemoPage --> DemoModal
    end

    subgraph Live["Live Authenticated Mode (/seeking, /account, /admin)"]
        LivePages["App Routes"]
        AuthStore["auth.ts (JWT Session)"]
        ApiUtil["api.ts (Bearer Fetch Wrapper)"]
        Backend["Azure APIM -> Azure Functions"]
        LivePages --> AuthStore
        LivePages --> ApiUtil --> Backend
    end
```

---

## Key Features

- **Card Discovery & Scryfall Integration (`/`):** Debounced autocomplete, keyboard navigation, double-faced/split/adventure card support, set/collector-number printing selector, multilingual edition discovery, finish selection (`Nonfoil`, `Foil`, `Etched`), and inline Scryfall SVG mana/action symbology.
- **Seeking Workspace (`/seeking`):** Search, sort, filter pills (`In Stock`, `Under Cap`, `At Low`), `InlineQuickAdd` popover, Moxfield/plaintext decklist import, shift-click & mobile long-press multi-select with bulk price-cap/condition/delete actions, inline cap/condition editing, on-demand stock checks, and CSV export.
- **Historical Price Intelligence:** Per-tier historical floors (`NM/LP` vs. `Played`), last-seen in-stock timestamps for scarce printings, and a compact price history modal with sparkline trend and per-marketplace breakdown.
- **Interactive Demo (`/demo`):** Zero-auth sandbox backed by `localStorage` and live Scryfall pricing, including simulated Discord alert and daily digest previews.
- **Daily Listing Catalog (`/catalog`):** Authenticated Premium/Legacy/Admin daily non-English singles browser across Card Kingdom, HiMarket, Mana Pool, TCGplayer, CardTrader, and Hareruya (with logged-out Premium teaser) featuring language pills, debounced search, store/finish/condition/`New today` filters, watchlist `"Seeking"` badges, and one-click `+ Seek`.
- **Account & Preferences (`/account`):** Tabbed settings (`Preferences`, `Marketplaces`, `MCP Integration`, `Account`), tier limits (`Basic`, `Premium`, `Legacy`), account-wide minimum condition, granular toggles across 9 marketplaces (default: CardTrader, TCGplayer, Mana Pool; opt-in for Premium/Legacy: Card Kingdom, eBay, HiMarket, Hareruya, Ruten, Cardmarket [Beta]), `skr_live_` MCP API token management & client setup guide, and self-service account deletion.
- **Admin Console (`/admin`):**
  - **Overview:** User/card/queue KPIs and marketplace adoption with estimated sweep time (Cardmarket rate derived dynamically from live worker telemetry when available).
  - **System Health:** Core endpoint probes, active/poison queue depths with inspect/replay/purge actions, and Cardmarket worker telemetry (VPN egress, heartbeat age, avg/last scan duration, cumulative compute time, throughput/hr, estimated queue drain time, and success rate).
  - **Users & Banner:** Searchable/sortable user directory, tier overrides, admin notes, CSV export, and live site-wide announcement banner controls.

---

## Tech Stack

- **Framework:** SvelteKit (SPA via `@sveltejs/adapter-static`), TypeScript & JavaScript
- **Styling:** Custom CSS with light/dark theme tokens (`Esper Etherium` palette), self-hosted IBM Plex typography, and inline SVG icons (`Icon.svelte`)
- **APIs:** Scryfall API (client-side card discovery & SVG symbology) and Azure APIM (`seeker.azure-api.net`)
- **Hosting:** Azure Storage `$web` fronted by Cloudflare (CSP/HSTS transform rules & SPA fallback)

---

## Project Structure

```text
src/
├── app.html                        # HTML shell & pre-paint theme initialization
├── app.d.ts                        # SvelteKit & environment types
├── lib/
│   ├── components/
│   │   ├── account/                # DeleteAccountModal, McpTokenManager, McpSetupGuide, marketplace/preference panels
│   │   ├── admin/                  # AdminOverviewTab, AdminHealthTab, AdminUsersTab, AdminBannerTab, AdminModals
│   │   ├── demo/                   # DemoAlertPreviewModal, DemoBanner
│   │   ├── seeking/                # SeekingToolbar, SeekingCardRow, SeekingRowActions, SeekingVendorCells,
│   │   │                           # EditCardModal, HistoricalPriceModal, BulkActionModals, DecklistImportModal,
│   │   │                           # InlineQuickAdd, CardLightboxModal, EmptySeekingState
│   │   └── *.svelte                # Banner, CardList, CardSearchForm, CardText, Footer, Icon, Logo, ThemeToggle, DiscordInviteModal
│   ├── demo/                       # demoPricing.ts, demoSeed.ts, demoStore.ts, demoTypes.ts
│   ├── stores/                     # auth.ts, exchangeRate.ts, theme.js
│   ├── styles/                     # theme.css, global.css, account.css, admin.css
│   └── utils/                      # api.ts, adminUtils.js, cardSymbols.ts, catalogApi.ts, catalogFilters.ts, languageUtils.js, seekingUtils.js
└── routes/                         # +layout, +page, about, account, admin, callback, catalog, demo, login, seeking
```

---

## Local Development & Verification

Use Node 20/22 (or `docker run --rm -v "$PWD:/work" -w /work node:22-slim ...` if Node is not installed locally):

```bash
npm ci
npm run dev      # Local dev server (http://localhost:5173)
npm run check    # SvelteKit sync + svelte-check
npm run lint     # Prettier + ESLint
npm run build    # Static SPA build into ./build
```

> **Note:** Unit tests in `src/tests/` (`seekingUtils.test.js`, `auth_and_api.test.ts`, `demoStore.test.ts`, `catalogApi.test.ts`) execute exclusively inside GitHub Actions CI (`GITHUB_ACTIONS=true`).

### Environment Variables

Configure `.env` with `PUBLIC_VERSION` and the Azure APIM endpoints (`VITE_LOGIN_URL`, `PUBLIC_LOGOUT_ENDPOINT`, `VITE_USER_INFO_URL`, and `PUBLIC_*_FUNCTION_URL`). The `/demo` route works offline without backend credentials.

---

## CI/CD Deployment

Pushes to `main` and pull requests trigger [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml):

1. **Test gate (`test` job):** Runs `npm run check`, `npm run lint`, and `npm run test`.
2. **Build & deploy (`build-and-deploy` job, `main` only):** Bumps `PUBLIC_VERSION`, compiles the static bundle, and syncs `./build` to Azure Storage `$web` via Entra ID OIDC.

---

## License

MIT — see [LICENSE](LICENSE).
