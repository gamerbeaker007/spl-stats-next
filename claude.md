# SPL Stats Next — AI Coding Preferences

## Project Context

Next.js 16 app for Splinterlands portfolio statistics. Authentication via Hive Keychain (custom), tokens encrypted with AES-256-GCM and stored in PostgreSQL.

## Packages (as of April 2026)

- Next.js 16, React 19, Prisma 7
- **UI**: MUI v7 (`@mui/material`, `@mui/material-nextjs`) + emotion CSS-in-JS
- **Theming**: MUI `ThemeProvider` + `extendTheme` (3 themes: `light`, `dark`, `high-contrast`)
- **Icons**: `react-icons` (primary, `react-icons/md`)
- No shadcn/ui, no Tailwind, no next-themes

## Decisions Made

### Security

- `ENCRYPTION_KEY` (AES-256-GCM for SPL JWT tokens) and `COOKIE_SECRET` (HMAC signing for session cookie) are **separate** env variables. Both are **mandatory** — no default fallback; the app throws on startup if either is missing.
- Encryption key: if 64-char hex use directly as 32-byte key; otherwise SHA-256 hash is used. Any string works (SHA-256 produces a valid 32-byte key), but the recommended form is `openssl rand -hex 32` (64-char hex) to use the direct path.
- **SPL tokens: JWT, not legacy session token** — `addMonitoredAccountWithKeychain` and `reAuthMonitoredAccount` store the `jwt_token` field from `SplLoginResponse` (not the legacy `token`). JWT expiry date (`jwt_expiration_dt`) is stored in `SplAccount.jwtExpiresAt` so token validity can be checked locally without an API call.
- All authenticated SPL API calls use `Authorization: Bearer <jwtToken>`. Authenticated functions live in `spl-authenticated-api.ts`; unauthenticated public API functions stay in `spl-api.ts`.
- **Own SPL JWT in the browser** — `loginAction` trades the login signature for the user's own SPL JWT (`startSplSession`, no retries, a failure never blocks the login) and sets it as the `spl_jwt` cookie: `Secure` (production), `SameSite=Strict`, at most 7 days, deliberately **not** httpOnly because the browser adds it to the `Authorization` header (`lib/frontend/spl-session.ts`). The server never reads it. Tokens of monitored accounts stay encrypted in the DB and must never be sent to the browser. The risk is token theft via XSS, so keep the CSP `connect-src` tight.
- Session cookie (`spl_user_id`) is HMAC-signed with `COOKIE_SECRET` to prevent forgery. `timingSafeEqual` with length guard to avoid throwing on malformed MACs.
- HTTP security headers set in `next.config.ts`: `CSP`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `frame-ancestors 'none'`.
- Server Action body limit: 50 MB (avoid memory-exhaustion DoS from oversized uploads).
- All privileged Server Actions verify auth independently: `getCurrentUser()` + ownership check per action — not just at page level.
- `reAuthMonitoredAccount` is guarded by: timestamp expiry (5 min), Hive signature verify, monitored-account ownership assert. After successful re-auth, calls `resetSplAccountWorkerSync` to queue the account for immediate re-sync.
- Portfolio actions (`getPortfolioOverviewAction`, `getPortfolioHistoryAction`) filter usernames to the caller's monitored set — prevents IDOR.
- Token-using actions (`getPlayerBrawl`, `getPlayersDailyProgress`) guarded by `assertMonitorsAccount(username)`.
- `getLogsAction` defaults to `limit=50`, capped at 500. Admin-only.

### Architecture

- DB logger (`Log` Prisma table), controlled by `LOG_DB` env var. Echoes to console as fallback.
- Hive Keychain is the sole auth mechanism — cookie-based sessions, no NextAuth.
- `cacheComponents` is the default caching approach for new server-side reads.
- Prefer `"use cache"` + `cacheLife` + `cacheTag` for cached data, with invalidation centralized through `revalidateTagsAction` in `lib/backend/actions/cache-actions.ts`.
- **SPL data access — one path per data type.** The data type decides the path, never the call site. Pick the row for any new SPL call; add a row if the data type isn't listed. Uncached per-visitor server calls caused SPL rate limits (429).

  | Data type | Path (everywhere) | Accessor |
  | --- | --- | --- |
  | Balances `/players/balances` | Browser (live) | `fetchBalancesForAccounts` / `fetchAccountBalances` |
  | Inventory `/players/inventory` (JWT required since Dec 2026) | Own account and `$` system accounts: browser (live) with the user's own JWT; other monitored accounts: server (live, uncached) with the stored JWT | `loadOwnInventory` (`lib/frontend/owned-inventory.ts`), `fetchAccountInventory` |
  | Card collection `/cards/collection` on /collection/* (cards, Buy Missing CC, buy dialog, skins) | Browser (live, per-tab memo) | `loadCardCollection` / `loadDetailedCollection` (`lib/frontend/collection-data.ts`) |
  | Grouped market prices `/market/for_sale_grouped` on /collection/* | Browser (live, no memo; polled every 60 s while shown) | `fetchMarketForSaleGrouped` / `loadMarketPrices` |
  | Marketplace holdings (vapi `/market/landing`, `/market/meta/asset`, `/market/player/all_listings`) + player skins `/players/skins` | Browser (landing live; per-tab memo: item meta per asset type 10 min, player listings per account 60 s + refresh version; checkout pre-flight always live) | `loadMarketplacePageData` / `loadOwnedAsset` (`lib/frontend/marketplace-data.ts`) |
  | Dashboard player details `/players/details`, draws `/reckoning_draws/status` + `/frontier_draws/status`, season rewards `/players/current_rewards` | Browser (live) | `fetchPlayerDetails`, `fetchPlayerDraws`, `fetchCurrentRewards` |
  | Card history `/cards/history` (jackpot detail pane, /collection/* history dialog) | Browser (live) | `fetchCardHistory` via `useCardHistory` |
  | Player deeds + worksite/staking details (vapi `/land/deeds?player`, dashboard land net DEC) + trade hub pools `/land/liquidity/pools` + Midnight Potion price (vapi `/market/landing?assets=CONSUMABLES`) | Browser (live; pools per-tab memo; DEC/USD from the server price cache) | `fetchPlayerLandDeeds` + `fetchLandResourcePools` via `useLandNetDec` (calc in `lib/shared/land-net-dec.ts`) |
  | Owned land regions (vapi `/land/deeds/owned`) | Browser (live, 5 min per-account memo) | `fetchOwnedLandRegions` via `useOwnedLandRegions` |
  | Card listings `/market/market_query_by_card` (JWT required, announced 2026-12-31; any player's token will do) | Browser (live) with the user's own JWT | `fetchMarketListingRows` via `useMarketListings` |
  | Asset + deed listings (vapi `/market/listing-items`) | Browser (live) | `fetchMarketplaceAssetListings`, `fetchDeedListingsPage` |
  | Tx lookup `/transactions/lookup` (polling after broadcast) | Browser (live) | `waitForTransactions` |
  | Shared data: card details (browser memoizes the action response per tab), settings, listing prices (`/market/for_sale_grouped`, dashboard collection value), land market, jackpot, metrics, token prices, PeakMonsters | Server cache | `getCached*` in `spl-cache.ts` / `jackpot-cache.ts` |
  | Slow per-account data: collection (dashboard collection value: combined server-side with the large shared price lists), pool balances (half shared pool data; logic shared with the worker) | Server cache + tag invalidation after actions | `getCached*` |
  | JWT data (daily progress, brawl, land harvest, history) | Server (cached) | `spl-authenticated-cache.ts` |
  | Worker (`scripts/`) | Raw server fetch | separate process, no `"use cache"` |

  - **Browser (live)** accessors live only in `src/lib/frontend/spl-browser-api.ts`. They count against the visitor's IP. **No server fallback:** a visitor who can't reach SPL from the browser can't play the game either, so failures throw and surface through the caller's error state (tx polling treats a failure as "not yet"). Browser SPL hosts must be in CSP `connect-src` (`next.config.ts`). The browser uses the `splApiConfig` defaults, so a self-hosted custom `SPL_API_BASE_URL` / `SPL_VAPI_BASE_URL` is not seen by the browser.
  - **Authenticated browser reads:** data SPL gives any logged-in player goes through `authGet` with the user's own JWT, whichever account it is about. The UI checks `useSplSession()` (`undefined` until hydrated, `null` = no SPL login) and shows `SplSignInPrompt`. A 401 drops the token, so the prompt appears by itself.
  - Never move calls that need a *monitored account's* JWT, or PeakMonsters (no CORS), to the browser.
  - Move data to the browser by **who shares it**, not by call count. Shared data (card details, settings, prices) costs the server O(1) SPL calls per TTL regardless of visitors — keep it server-cached. Per-account data costs O(accounts) and the server must ship it per visitor — prefer the browser. Polled shared data (grouped market) is the exception: the browser saves a server action per tab per poll.
  - Endpoint paths come from `src/lib/shared/config/spl-endpoints.ts` (`SPL_API`, `SPL_VAPI`, `SPL_PRICES_API`) — never hardcode a path.
  - **Payload builders run in the browser** (`lib/frontend/purchase/payload-builders.ts`, pure logic in `lib/shared`). Their checks are a UX pre-flight: the user signs their own tx, and SPL validates balance, listing state and DEC price (`dec_mismatch_percent` 1.5% absorbs the ≤60 s DEC cache age).
  - **Exceptions (server tx lookup):** donation recording (`support-actions.ts`) verifies the tx server-side before a DB write, and Hive blog generation (`hive-blog-market.ts`) is a server-side report. Both look up a known tx id once, not by polling.
- **Land 2.0 API only** (since v1.40.0, released together with SPL's production switch; verified against the Mavs test stack): deeds carry `structure_type` (no `worksite_type`); the production overview `regions` is an array with `region_name`; `/land/resources/owned?player` without `resource` returns every resource. No pre-Land 2.0 fallbacks.
- SPL api/auth axios clients share `splRetryConfig()` (`spl-retry.ts`): 8 retries at 5s/10s/20s/30s/1m/2m/4m/8m50s (~17 min).

- `AccountsContext.accountsReady`: the stored selection is only reconciled once auth + monitored accounts have loaded (otherwise a monitored account is dropped and re-selected, refetching everything). Loaders keyed on `selectedAccount` that would otherwise fetch for an empty/public account first (`TopBarBalances`, `useMarketplaceAssetsPageData`) wait for it.
- Response compression: Next's built-in gzip (`compress` default) covers pages and Server Action responses; no reverse proxy needed for it.

### Admin

- `/admin` page: log viewer + worker status. Gated by `ADMIN_USERNAMES` env var (comma-separated Hive usernames).
- Auth checked server-side via `isAdmin(username)` in `lib/backend/auth/admin.ts`. Admin link always visible; non-admins get "Access denied".
- `getCurrentUser()` must run inside a `<Suspense>` boundary (Next.js 16 dynamic API requirement) — use `AdminGate` async Server Component pattern.

### Themes

- 3 themes: `light`, `dark`, `high-contrast` (`#0a0a0a` bg, `#90caf9` primary, `#f48fb1` secondary).
- MUI `extendTheme` only supports `light` and `dark` as scheme names. High-contrast is the `dark` scheme + a `high-contrast` class on `<html>`, which overrides MUI's generated CSS vars via the higher-specificity `.dark.high-contrast` selector in `globals.css`.
- `ThemeSetup` (`src/lib/frontend/context/ThemeSetup.tsx`): client component — FOUC script via `useServerInsertedHTML`, `ThemeProvider` wraps children, `ThemeContextBridge` exposes `useTheme()`.
- Storage key: `spl-theme` (`"light" | "dark" | "high-contrast"`). FOUC script syncs `mui-mode` from it.
- `ThemeToggle` cycles light → dark → high-contrast using `useTheme()` from `ThemeSetup`.
- `useReducer` force-update in `ThemeContextBridge` ensures re-render when high-contrast class changes without a MUI colorScheme change (dark → high-contrast is a no-op for MUI).

### Monitor Accounts

- Login creates `User` + `SplAccount` (encrypted token) but does **not** auto-add `MonitoredAccount`.
- Removing a monitored account deletes `SplAccount` token if no other user monitors that username.
- Future: cascade delete portfolio data in `removeMonitoredAccount`.

### Worker (Background Data Collection)

- Separate Docker service (`worker`), same image, `docker-entrypoint-worker.sh` entrypoint.
- **Queue-based sync** — checks every 60 seconds (`WORKER_CHECK_INTERVAL_MS`) for accounts due for token-dependent sync. An account becomes eligible after 30 min since `lastWorkerSyncAt` (or immediately if `lastWorkerSyncAt = null`). `getAccountsDueForSync(cutoff)` filters out expired JWTs in the DB query — no separate API verify call.
- After processing each account, `updateSplAccountLastSync` stamps `lastWorkerSyncAt`. Re-authentication clears it via `resetSplAccountWorkerSync`, queuing the account for the next check cycle.
- Public syncs (leaderboard, portfolio) run on a 30-min in-memory timer (`WORKER_INTERVAL_MS`), independent of the queue.
- **Interruptible and resumable** via `AccountSyncState` (progress committed per season/token).
- Graceful shutdown on SIGTERM/SIGINT: finishes current account, then exits.
- **No Next.js `"use cache"` in the worker.** The worker is a standalone `tsx` process (`docker-entrypoint-worker.sh`), not the Next.js server, so the `getCachedSpl*` functions in `lib/backend/cache/spl-cache.ts` are unusable here — calling them throws `` `cacheLife()` is only available with the `cacheComponents` config `` (the Next compiler/runtime isn't active). The worker and web app are also separate processes with no shared `cacheHandler`, so neither can populate or invalidate the other's cache. The worker calls the raw `fetch*` API functions directly and any cache invalidation for the web app happens through the app itself (`revalidateTagsAction`), not the worker.
- **Redundant per-cycle fetches are intentionally not cached.** `fetchCardDetails()` runs once per account in `syncBattleHistory`, but battle sync is limited to `BATTLE_SYNC_ACCOUNTS` (a few accounts). The three global price fetches (`fetchMarketForSaleGrouped`, `fetchSplPrices`, `fetchPeakmonstersMarketPrices`) run once per account in `syncPortfolio`, but portfolio snapshots are gated to once-per-UTC-day per account. Both are low-volume, so per-cycle memoization was judged not worth the added complexity. Revisit if account counts or sync frequency grow substantially.
- Current flows: season balance collection + leaderboard sync (foundation/wild/modern) + battle history sync.
- `SeasonBalance`: pre-aggregated per `(username, seasonId, token, type)`. Two amount fields: `earned` (sum of positive transactions) and `cost` (sum of absolute negative transactions). `count` = number of transactions aggregated.
- Spillover transactions attributed to previous season.
- Unclaimed SPS/VOUCHER stored as `UNCLAIMED_SPS`, `UNCLAIMED_VOUCHER`.
- Unclaimed delegation rows (negative-to-other): aggregated into `cost` on the base type — delegation target is not stored. Old `_to_<player>` type-key encoding is gone.

### Hive Blog Generation

- `buildDetailedEarnings()` (`hive-blog-earnings.ts`): maps `SeasonBalance` rows to `earned[]` and `costs[]` arrays using `EARNINGS_LABELS` for human-readable labels. A single `(token, type)` can produce entries in both arrays if it has both positive and negative transactions (e.g. DEC market_purchase).
- `buildEarningsSectionLines()` (`hive-blog-markdown.ts`): merges earned/cost by `(token, label)` before rendering — types with both show as one table row with both columns filled instead of two separate rows.

#### `AccountSyncState` field semantics

Three fields carry state per row — each has a distinct, non-overlapping purpose:

| `key`                                | `lastSyncedCreatedDate` (data cursor)                      | `lastRunAt` (operational timestamp)                                                | `lastSeasonProcessed`                                                   |
| ------------------------------------ | ---------------------------------------------------------- | ---------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| `BALANCE_META`                       | Not used (always `null`)                                   | Wall-clock time of last full balance run — skip-gate (daily / claim-trigger logic) | Last completed season ID — used to detect a new season rollover trigger |
| `SPS`, `DEC`, `GLINT`, … (per token) | API `created_date` cursor — "fetch transactions from here" | Not used                                                                           | Not used (always `0`)                                                   |
| `UNCLAIMED`                          | API `created_date` cursor for unclaimed balance history    | Not used                                                                           | Not used (always `0`)                                                   |
| `LEADERBOARD_WILD/MODERN/FOUNDATION` | Not used                                                   | Not used                                                                           | Last season whose leaderboard was fetched — skip seasons ≤ this         |
| `PORTFOLIO`                          | Not used                                                   | Wall-clock date (UTC midnight) of last successful snapshot — once-per-UTC-day gate | Not used (always `0`)                                                   |

> `lastSeasonProcessed = 0` on per-token/unclaimed rows is expected — only `BALANCE_META` and `LEADERBOARD_*` rows write a non-zero value here.
> `lastSyncedCreatedDate` is domain data (comes from the API) on per-token and UNCLAIMED rows; `lastRunAt` is always a wall-clock write by the worker.

- `BATTLE_SYNC_ACCOUNTS` (env, optional, comma-separated): when **not set** → all monitored accounts get battle history synced and the UI shows all accounts in the filter. When **set** → only the listed accounts are synced by the worker AND the battles page filter is restricted to those accounts. If none of the user's monitored accounts appear in the list, a friendly "not on the list" alert is shown instead of the battles UI.

### Layout / Navigation

- Left sidebar: permanent (desktop, icon-only + tooltip when collapsed, icon+label when expanded) + temporary overlay (mobile).
- `NavShell` manages `expanded` (desktop) and `mobileOpen` (mobile) state. Sidebar is `fixed`; `<main>` gets dynamic `marginLeft` to avoid overlap.
- Top bar: hamburger (toggles sidebar on desktop / opens drawer on mobile) + logo + mobile nav icons (first 3) + theme toggle + user.
- `APP_BAR_HEIGHT = 64` exported from `TopBar.tsx`.

## Naming Conventions

| Thing                 | Convention              | Example                               |
| --------------------- | ----------------------- | ------------------------------------- |
| Folders               | kebab-case              | `multi-dashboard/`, `reward-history/` |
| React component files | PascalCase              | `TopBar.tsx`, `NavShell.tsx`          |
| Hook files            | camelCase, `use` prefix | `useMediaQuery.ts`                    |
| Lib / util files      | kebab-case              | `spl-api.ts`, `auth-actions.ts`       |
| Special markers       | dot-separated suffix    | `logger.server.ts`                    |

### Known deviations (do not replicate, fix when touched)

- `CAGoldRerwardCardDetail.tsx` — typo ("Rerward" should be "Reward")
- `src/lib/actions/` — root-level Server Actions (`jackpotCards.ts` etc.) violate the rule that all actions live in `lib/backend/actions/`
- `src/lib/staticsIconUrls.ts`, `lib/collectionUtils.ts`, `lib/rewardAggregator.ts` — at `lib/` root, not in `lib/frontend/` or `lib/shared/`
- `hooks/useCardDetails.ts` + `hooks/usePlayerHistory.ts` — duplicate root-level hooks; scoped versions already exist in `hooks/multi-account-dashboard/`

## Folder Structure

```
src/
  app/                          # Thin pages — layout + Suspense, no logic
    jackpot-prizes/             # Section with its own layout.tsx
    multi-dashboard/
    admin/ users/
  components/
    ui/                         # Shared UI primitives
    nav/                        # NavShell.tsx, navLinks.tsx
    side-bar/                   # SideBar.tsx
    top-bar/                    # TopBar.tsx, ThemeToggle.tsx, LoginComponent.tsx
    admin/ home/ users/         # Page-specific components
    jackpot-prizes/             # Includes ca-gold-rewards/ subfolder
    multi-dashboard/            # Includes dashboard/ reward-history/ reward-section/
    shared/
      error-boundaries/
  hooks/
    jackpot-prizes/             # Page-scoped hooks
    multi-account-dashboard/    # Page-scoped hooks
    useMediaQuery.ts            # (+ misc root-level hooks)
  lib/
    backend/                    # Server-only — never import in client components
      actions/                  # Server Actions — grouped by domain (jackpot-prizes/)
      api/                      # External API clients (spl/, peakmonsters/)
      auth/                     # Cookie, encryption, admin check
      db/                       # SINGLE Prisma access point, one file per entity
      log/                      # DB-backed logger
    frontend/                   # Client-only
      context/                  # AuthContext, ThemeProvider, CardFilterContext, etc.
    utils/                      # Shared utils (imageUtils, staticUrls)
    utils.ts                    # cn() + shared helpers (⚠ both file and folder exist)
    prisma.ts                   # Prisma singleton
    shared/                     # Safe for server + client
  types/
    spl/                        # SPL API types
    jackpot-prizes/             # Jackpot-prizes domain types
    peakmonsters/               # PeakMonsters API types
    *.ts                        # Root-level internal types
scripts/
  worker.ts                     # Worker entry point
  lib/                          # Worker utilities (no Next.js imports)
```

## Architecture Rules

### DB Layer (`lib/backend/db/`)

- **Single point of DB interaction.** Prisma never called directly in actions, components, or scripts.
- One file per entity: `users.ts`, `spl-accounts.ts`, etc.
- Exports plain `async` functions — no Next.js/Request/Response.

### Backend Actions (`lib/backend/actions/`)

- Server Actions callable from Client Components.
- Import from `lib/backend/db/` only — never raw Prisma.

### Frontend Data Flow

- Hooks in `src/hooks/` wrap Server Actions. Create a hook even for single-use.
- Hooks → Server Actions or public APIs only. Never DB layer directly.

### Pages (`app/`)

- Thin: layout + Suspense boundaries + delegate to components.
- Default to Server Components; `"use client"` only for interactivity/browser APIs.
- Pattern: `<Suspense fallback={<Skeleton />}><AsyncServerComponent /></Suspense>`.
- Pair every Suspense with a `PageErrorBoundary`.

### Components

- MUI primitives used directly (Box, Typography, Button, etc.) — no local wrapper layer.
- Page-specific: `src/components/<page>/`.
- Shared: `src/components/shared/`.
- Sub-folders when a group grows beyond ~3 files.

### DRY

- Extract duplicated logic into hooks, db functions, or shared utilities.
- No copy-paste logic across files.
- No barrel (`index.ts`) files unless 4+ exports always imported together.

### Effects and State (`react-hooks/set-state-in-effect` is enforced)

- Never call `setState` synchronously in an effect. Pick the replacement by what the effect did:
  - **Load data** → `useAsyncData(key, loader, opts)` (`hooks/useAsyncData.ts`): `key = null` disables, encode every loader input in `key`; derived `loading`, drops stale responses, `refetch({ silent })`, `mutate(data)`. JWT sections → `useAuthenticatedData` (`hooks/useAuthenticatedData.ts`).
  - **Reset state when an input changes** (page index, draft from props) → `useResettableState(initial, resetKey)`, the handler that changes the input, or "adjust state during render".
  - **Read localStorage** → `useLocalStorageValue(key)` (`undefined` until hydrated, `null` when unset).

### Hydration

- Any `<a>` or element with `href` needs `suppressHydrationWarning` — Hive Keychain extension mutates those nodes.

### Styling

- MUI `sx` prop for component styling, inline `style` for layout adjustments.
- Theme tokens via `theme.palette.*` — primary, secondary, background, text.
- Responsive via MUI `sx={{ display: { xs: "flex", md: "none" } }}` or `useMediaQuery` hook when needed.

## Code Conventions

- **Always run `npm run format:all` after every code change** (Prettier → `eslint --fix` → `tsc --noEmit`) and make it pass before considering the work done. Fix real lint errors; only disable a rule in `eslint.config.mjs` (with a comment explaining why) when it is a false positive for this codebase.
- Import alias: `@/` for all internal imports.
- Prisma singleton: `@/lib/prisma` (backend-only).
- Logger: `@/lib/backend/log/logger.server` (server-only).
- All DB writes through `lib/backend/db/`, never raw SQL.

## Versioning

- `package.json` `version` **must stay in sync** with the latest released version in `CHANGELOG.md`.
- Use [SemVer](https://semver.org/): `MAJOR.MINOR.PATCH`.
  - **Patch** (`x.y.Z`) — bug fixes, no API/schema changes.
  - **Minor** (`x.Y.0`) — new features, refactors, non-breaking changes.
  - **Major** (`X.0.0`) — breaking changes (DB schema requiring migration, removed APIs, auth changes).
- Every code change that ships gets a CHANGELOG entry under a new `## [vX.Y.Z] - YYYY-MM-DD` header (move out of `[Unreleased]`).
- Update `package.json` `version` at the same time as the CHANGELOG entry.

## TODO / Future Work

### Cleanup (fix when touched, not production-blockers)

- Fix `lib/actions/` root-level actions → move to `lib/backend/actions/`.
- Fix `lib/staticsIconUrls.ts`, `collectionUtils.ts`, `rewardAggregator.ts` → move to correct location.
- Deduplicate `hooks/useCardDetails.ts` and `hooks/usePlayerHistory.ts` (scoped versions exist).
- Rename `CAGoldRerwardCardDetail.tsx` → `CAGoldRewardCardDetail.tsx`.
- Cascade delete portfolio data in `removeMonitoredAccount` (currently only removes the monitored account row; old portfolio snapshots/investments stay in DB orphaned).
- Next release remove CSV import (security risk). Once removed, drop `bodySizeLimit` in `next.config.ts` `serverActions` from `"5mb"` to `"256kb"`. Also update nginx `client_max_body_size` to match.

### Future features

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
