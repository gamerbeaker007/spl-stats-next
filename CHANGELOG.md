# Changelog

All notable changes are documented here.
Format: `## [vX.Y.Z] - YYYY-MM-DD` followed by categorized entries.

---

## [Unreleased]

---

## [v1.41.0] - 2026-12-31

### Added

- Logging in now also logs you in to Splinterlands, with the same Keychain signature.

### Changed

- Buy card dialog: market listings are requested with your Splinterlands login, because Splinterlands is closing them to anonymous requests. Without a login the dialog asks you to sign in. If you were already logged in before this version, sign in once more.
- Marketplace list/transfer: the items of the account you are logged in with are read directly from Splinterlands instead of through the server. Other monitored accounts work as before.
- Logging in renews the stored token of that account when you monitor it.

### Fixed

- Jackpot music sections request their data with your Splinterlands login and ask you to sign in without one. They failed since Splinterlands closed `/players/inventory` to anonymous requests.
- Login: a successful sign-in right after a failed attempt no longer shows the old error.

---

## [v1.40.3] - 2026-12-17

### Fixed

- Marketplace list/transfer copy pickers and their pre-flight failed with 401: SPL now requires a JWT on `/players/inventory`. The inventory is now fetched server-side with the monitored account's stored JWT (`getPlayerInventory`), with a re-auth message when the token expired.

### Known issues

- Jackpot music sections (`$MUSIC_JACKPOT`, `$FRONTIER_MUSIC_JACKPOT`) still call `/players/inventory` from the browser and fail until a tokenless source is chosen.

---

## [v1.40.2] - 2026-12-16

### Fixed

- Fetch deed collection fetch

---

## [v1.40.1] - 2026-12-16

### Fixed

- Send SPL login signatures in POST requests when adding or re-authenticating monitored accounts.

---

## [v1.40.0] - 2026-12-13

### Added

- Multi-account dashboard: "Wildpass: Yes/No" chip in the Battle Modes → Ranked card, below the energy bar (from `/players/details` `season_pass`).

### Fixed

- Update dashboard land net DEC for Land 2.0 resources, ore production, TRIFOIL and trade hub prices.
- Land harvest dashboard: read the Land 2.0 production overview (`regions` is an array with `region_name`).
- Worker portfolio: keeps and castles are recognised from `structure_type` or the `keep`/`castle` fields (Land 2.0 deeds have no `worksite_type`, so they were valued at the cheapest plot on the market). Keeps and castles are grouped apart, so a castle no longer takes the keep price.
- Land market: worksite and keep/castle type are read from `structure_type`; Land 2.0 structures without a local definition show their API name.

### Changed

- Land 2.0 API only: the pre-Land 2.0 response shapes are no longer supported. Deploy together with SPL's production switch.
- Worker portfolio: LP shares come from one `/land/liquidity/pools/{player}/all` call and owned resources from one `/land/resources/owned?player` call, instead of 2 calls per pool (Land 2.0 has ~37 pools).

---

## [v1.39.2] - 2026-12-13

### Fixed

- Refresh the combine dialog after successful upgrades and prevent repeat combines while collection data is stale.

---

## [v1.39.1] - 2026-12-10

### Changed

- switch daily and brawl status on multi account dashboard

---

## [v1.39.0] - 2026-12-08

### Added

- Added Reckoning draw mint history, including foil supply and recent winners.
- Added a Storybook scenario for Tier III Reckoning energy to preview the segmented energy bar independently of the live environment.

### Changed

- Recent winner card images now feature the arcane glimmer effect and neutral borders.
- Replaced the ended Ranked reward draw on the Dashboard with the Reckoning draw (`/reckoning_draws/status`), displaying:
  - The active Fortune Pass tier for the current week.
  - Remaining weeks per tier, including prepaid, purchased, and upgraded weeks (e.g. Tier I 50/52 · Tier II 2/52).
  - Unclaimed Longshot draws.
- Updated the Dashboard Ranked energy bar to visually distinguish base energy (0–50, blue) from Tier III Reckoning bonus energy (51–75, purple), including over-cap values such as `100 / 75`.

### Fixed

- Fixed Dashboard energy balances being incorrectly capped at 50. Energy gained through chests, potions, or purchases is now displayed in full (e.g. `100 / 50`). Natural regeneration remains capped at 50, or 75 for Ranked when a Tier III Reckoning pass is active that week. The regeneration cap is explained in a tooltip.
- Fixed inflated mint counts in Conclave Rewards and Frontier Extra mint history by excluding unclaimed Reckoning draw mints. Cards such as Leeroy Longshot are no longer incorrectly displayed as fully minted.

---

## [v1.38.0] - 2026-11-25

### Added

- Filter collection skins by multiple sets, with removable selection chips, selected-menu indicators, and a clear-all control.

---

## [v1.37.4] - 2026-11-24

### Added

- Added Reckoning (edition 24) to card edition labels, filters, and image paths.

---

## [v1.37.3] - 2026-11-18

### Fixed

- Update specific card sking images
- Update dependencies (Security)

---

## [v1.37.2] - 2026-11-14

### Fixed

- Show max-level images for missing gold arcane, black, and black arcane cards in the collection and buy dialog.

---

## [v1.37.1] - 2026-11-13

### Fixed

- Keep collection cards and open dialogs visible while purchases refresh ownership in the background, including the delayed retry for SPL updates.
- Remove cart button tooltips that obstructed adjacent listings.

---

## [v1.37.0] - 2026-11-13

### Changed

- Jackpot Prizes overview (`/jackpot-prizes`) redesigned: split into **Jackpot Prizes** (incl. Frontier Extra Rewards), **Fortune Draws** (Fortune Draw Winners, Ranked and Frontier Reward Draws) and **Mint History** sections, each with a section icon. The sub-navigation bar is hidden on the overview page itself. The wall of "View …" buttons is replaced by clickable tiles with the set/reward icon, a short description and a hover arrow.
- Bucket and mint history content split into separate pages. **Jackpot Prizes** (chests) and **Frontier Extra Rewards** now only show what is left in the buckets. Recent winners plus mint history moved to two new pages under Mint History: **Conclave Rewards Mint History** (`/jackpot-prizes/conclave-rewards-mint-history`, edition 17 tier 14) and **Frontier Extra Mint History** (`/jackpot-prizes/frontier-extra-mint-history`, edition 17 tier 15).
- Jackpot sub-navigation: dropdown buttons have group icons and show the active page; menu items show an icon plus a one-line description; new overview icon button. The mobile drawer gets group icons and an Overview entry.
- Overview page, dropdowns and mobile drawer now share one config (`components/jackpot-prizes/jackpot-nav-items.tsx`), so they can no longer drift apart.

---

## [v1.36.0] - 2026-11-09

### Added

- Portfolio split into three pages with tabs: **Portfolio** (value history vs. investments, SPS history, other assets + investments dialog), **Card Collection** (`/portfolio/collection`) and **Inventory** (`/portfolio/inventory`).
- Shared portfolio header on every page: multi-select account bar (same toggle bar as Collection → Cards, no URL param, all monitored accounts selected on each visit) plus the current-value tiles. The selection and tiles persist while switching between the portfolio pages.
- Card Collection chart: edition filter chips (with edition icons) and a Value / BCX toggle, in addition to the legend.
- Inventory chart: item-type filter chips, an item picker and a Value / Quantity toggle. With more than 10 items shown the legend is hidden and items are identified on hover.

### Changed

- Portfolio performance: each page loads only its own history. The value history reads scalar columns only (no per-edition/per-item/deed JSON), the collection and inventory histories read only their own JSON column, and the latest snapshot (tiles) is now cached and skips the unused deed details.
- Investments dialog: loads its own entries only while open and no longer reloads the full portfolio history (with snapshot cache invalidation) after each add/delete/notes edit. Mutations only expire the investments cache (`updateTag`, read-your-own-writes) and refresh the totals in the background. Pagination stays client-side (entry counts are small; the slowness was the reload cascade, not the table).
- `AccountSelectorBar`: the add-account field is optional.

### Removed

- Unused `InvestmentTable` and `CollectionDetails` portfolio components.

---

## [v1.35.3] - 2026-11-07

### Added

- Added Elctro Fox Skins bucket

---

## [v1.35.2] - 2026-11-07

### Fixed

- Multi-account dashboard: wait for the saved dashboard config before rendering player cards, preventing initial fetches for sections that are disabled in user settings.

---

## [v1.35.1] - 2026-11-06

### Added

- Jackpot prizes: added a dedicated Starlight mint history page (`/jackpot-prizes/starlight-mint-history`) and linked it from the Jackpot Prizes landing page and Jackpot navigation.

### Improved

- Jackpot prizes desktop layout: adjusted the details side panel sticky offset so it stays visible while scrolling long card lists.

---

## [v1.35.0] - 2026-11-06

### Added

- Multi-account dashboard: land net DEC per hour per account (land category). Production after 10% region tax minus grain and recipe consumption, valued at the trade hub pool price (matches splinter-lands-next "Production Net DEC"). AURA valued via the Midnight Potion price (1 potion = 40 AURA).
- Buy Missing CC: Extras (17) and the new edition (24) are exempt from the bracket minimum level (`MIN_LEVEL_EXEMPT_EDITIONS` in `league-brackets.ts`).

### Fixed

- Buy Missing CC: Foundation-set cards are capped at level 5 / 4 / 3 / 2 (common / rare / epic / legendary). Starlight (22) now uses the Foundation combine rates, so its max level and upgrade estimates are capped.

---

## [v1.34.5] - 2026-11-03

### Added

- Support foundation startlight set.

---

## [v1.34.4] - 2026-10-28

### Added

- Support Land feast set.

---

## [v1.34.3] - 2026-10-27

### Added

- **Land market watches:** Watch individual deeds, see price changes since watching, and filter to watched deeds.

---

## [v1.34.2] - 2026-10-26

### Fix

- **Beta Orb edition filter:** Split Beta Orb promo cards (detail IDs 118-129) from the regular Beta Promo filter.

---

## [v1.34.1] - 2026-10-26

### Improved

- **Card filters:** Support multiple card selections, bloodline and ability filters with removable chips, including ability icons.
- **Beta Orb edition filter:** Split Beta Orb promo cards (detail IDs 116-129) from the regular Beta Promo filter.

---

## [v1.34.0] - 2026-10-25

### Added

- **Live market updates:** Skins, Music, Packs, Titles, Consumables, Collector Stickers, Totems, Land and the Land Market now refresh silently on the same interval as the Cards page (paused in hidden tabs) and flash changed prices and listed counts, using the Cards page colors.

- **Marketplace watches:** Added a watched-items-only filter to non-card market pages, including Skins, colored price-change indicators with watch details, and a dedicated leading watch column in table view.

### Improved

- **Shared polling:** New useLivePolling hook drives card prices, marketplace assets and the land market.
- **detailId watching:** Marketplace `detailId` data is live-polled through the existing landing feed; persistent DB watches remain card-only (they are keyed by card detail/edition/foil).

### Fixed

- Related formatting, lint and type issues found during implementation.

---

## [v1.33.0] - 2026-10-25

### Added

- **Player card balances:** Added live land-staked DEC and DEC-SPS liquidity-pool DEC totals using browser-side SPL/vAPI and Hive Engine requests.

### Improved

- **Collection pages:** Reduced vertical chrome, moved balances and the applicable purchase cart into the top bar, and compacted account selection controls.
- **Buy Missing CC:** Removed the duplicate card search and moved the estimate formula into a touch-friendly info tooltip.
- **Small screens:** Hid collection balances, the logged-in username, and the test-mode badge.

---

## [v1.32.5] - 2026-10-24

### Fixed

- Current ranked reward draw

---

## [v1.32.4] - 2026-10-23

### Updated

- Update dependencies (CvE)

---

## [v1.32.3] - 2026-10-23

### Fixed

- **Buy Missing CC** Upgrade estimates (Next / Bracket / Max and the summary chips) use the lowest price per CC again instead of `low_price`, which is the cheapest whole listing at any level (e.g. a 60 CC card) and inflated estimates. Added an info icon explaining the estimate is a best-case lower bound.
- **Collection** Renamed the misleading "1 CC" price labels to "Low $" / "Low listing price" — the value is the cheapest listing, not a 1 CC price.
- **Portfolio** Update value determination of castle and keep (just look at lowest price)

---

## [v1.32.2] - 2026-10-17

### Fixed

- ** Hive Blog generation** Fix tournament fetch with authentication header.

---

## [v1.32.1] - 2026-10-15

### Added

- ** Hive Blog generationP** Add division to table

---

## [v1.32.0] - 2026-10-15

### Changed

- **Improved league display in Hive Blog reports:** Modern now displays the API's leaderboard label alongside the Division, while keeping the existing Modern league emblem. Wild continues to use its legacy league names.
- **Improved historical leaderboard data:** Leaderboard labels are now stored per season and format. Generating a Hive Blog report automatically refreshes the leaderboard data, even for previously scanned seasons. Modern divisions are calculated using season-specific rating thresholds from cached SPL settings. A temporary historical data refresh is included and will be removed after one or two seasons.

### Fixed

- **Modern unclaimed reward allocation:** Starting with season 192, unclaimed Modern rewards are now correctly attributed to the previous season. Rewards from earlier seasons remain assigned to their actual season.

---

## [v1.31.1] - 2026-10-15

### Changed

- **Live jackpot prize account data:** Jackpot bucket cards, skins and music inventories now load directly from the Splinterlands API in the browser instead of using the 15-minute server cache, so visitors see out-of-stock prize counts sooner.

### Improved

- **Jackpot data freshness:** Jackpot-prize pages now show when cached data was refreshed or when browser/database data was checked, displayed in the browser's local timezone. No background polling was added.

- **Jackpot freshness display:** Replaced inline freshness text with a timestamp icon whose tooltip shows the exact time in the viewer's local timezone.

---

## [v1.31.0] - 2026-10-15

### Changed

- **No more `setState` in effects:** `eslint-plugin-react-hooks` 7.1 (via `eslint-config-next` 16.4) flagged 39 sites and broke `npm run format:all`. All are fixed and `react-hooks/set-state-in-effect` stays enforced.
  - New shared `useAsyncData` hook (derived loading, stale responses dropped, abortable loader) replaces the copy-pasted load/loading/error state in the season, battle, dashboard, marketplace, portfolio and support data hooks. Switching accounts quickly can no longer show an older response over a newer one.
  - New `useAuthenticatedData` (JWT sections: daily progress, land harvest), `useResettableState` (pagination/draft resets) and `useLocalStorageValue` (hydration-safe localStorage) hooks.
  - `AccountsContext`, `AuthContext`, `BuyCardDialog`, `AddInvestmentDialog`, `HiveBlogContent` and `BuyMissingCcPageClient` sync props/derived state during render instead of in effects.

### Fixed

- Ref writes during render in battle hooks, self-referencing `useCallback` in `usePlayerSeasonRewards`, mutated closure variable in `AddInvestmentDialog`.

---

## [v1.30.1] - 2026-10-14

- Add frontier skins to jackpot prizes

---

## [v1.30.0] - 2026-10-14

### Added

- **New version snackbar:** Tabs left open across a deploy now show a "new version available — reload" prompt at the top. Builds get a per-deploy `deploymentId` (git SHA via the `DEPLOYMENT_ID` Docker build arg), which also enables Next.js version-skew protection: stale tabs hard-reload on navigation instead of hitting "Failed to find Server Action".
- **Multi-dashboard "Rating Emblem" option:** The league emblem has its own toggle in the dashboard config, separate from "Rating". Saved configs keep their current look: the emblem follows the old "Rating" setting until changed.
- **Node unit tests:** `npm run test:node` runs Vitest on `src/**/*.node.test.ts`

---

## [v1.29.0] - 2026-10-12

### Added

- Major chest skins added to jackpot prizes chest

---

## [v1.28.0] - 2026-10-12

### Added

- **Land Market (`/collection/land-market`):** Browse ~2,500 land deeds in a sortable table or artwork grid, with pagination and filters for location, rarity, land type, terrain, resources, worksites, and special properties.
- **Show Own Regions:** Filter land listings to regions where your selected account already owns a plot.
- **Land Purchases:** Add land deeds to the shared shopping cart alongside cards. Listings and prices are revalidated before purchase to prevent buying unavailable or repriced items.

### Improved

- **Reduced Server Load:** Moved account-specific collection, marketplace, balance, card history, and other live SPL data requests directly to the browser, reducing server traffic and unnecessary caching.
- **Faster Page Loads:** Eliminated duplicate requests, shared data across pages, and improved client-side request reuse. The Skins page now makes one marketplace request instead of four.
- **Marketplace Performance:** Optimized asset and listing requests, reduced payload sizes, and reused account data when switching between marketplace pages.
- **Checkout:** Purchase payloads and transaction confirmation now run in the browser, with live listing validation before signing.
- **Caching & Reliability:** Refined caching for shared data, centralized SPL API endpoints, and improved retry behavior for rate-limited requests.
- **Land Artwork:** Unified artwork resolution for magical land, castles, and keeps.
- **Accessibility:** Improved keyboard navigation for filter controls.

### Fixed

- **Account Selection:** Card collection multi-select and single-account pages now maintain independent account selections.
- **Collection Layout:** Fixed cart visibility detection on collection routes.

## [v1.27.0] - 2026-10-11

### Fixed

- **Collection card prices by edition:** Alpha and Beta cards with the same detail ID now use
  their own market listings instead of sharing an aggregated price.

### Updated

- **Card watches are edition-specific:** Watch identity and price snapshots now include edition.
  Existing watch rows are preserved with edition `-1` (unknown); set up watches again to track a
  specific edition.

## [v1.26.1] - 2026-10-09

### Fixed

- **Collection card images:** If an optimized card-image request fails, retry it directly from
  the CDN before displaying the image error. Image load state is scoped to the URL so an error
  from a previous image cannot affect a changed card image.

## [v1.26.0] - 2026-10-09

### Added

- **Card watchlist:** Logged-in users can watch a card + foil with the heart icon (top right of the card image in card view, first column in table view). Watching stores a snapshot of the current Price/CC and 1 CC price (taken server-side from the grouped market data) plus the watch date in the new `card_watches` table. Unwatching deletes the record; watching again takes a new snapshot. Card view shows the change since watching (`+x% / +y%`) under the card, the table has `Δ Price/CC` and `Δ 1 CC` columns, and hovering the heart shows watched vs. current vs. change.
- **Card collection table pagination:** The table view is paginated (50 / 100 / 200 rows per page, default 50) instead of rendering every row at once. Changing filters or sort jumps back to page 1; a live price refresh keeps the current page.
- **Card history:** Owned cards in card view have a history icon (top row) that opens the transfer/market history of the card in a dialog. When a card + foil group holds several copies, a select lets you pick the copy (highest level / CC first).
- **Watched only filter:** New checkbox on the card collection page, combined with the existing filters. Shows unowned watched foils too.
- **Live prices:** The card collection page re-fetches grouped market prices every minute (paused while the tab is hidden). Changed prices flash bold red (up) or green (down) and fade back over 10 seconds. A "Prices: <time>" label next to the card count shows when the server fetched the data from SPL and flashes when new data arrives. The listed count flashes in a neutral color when it changes.

### Updated

- **Card history table:** One shared `CardHistoryTable` (`components/shared/`) replaces the three copies in the jackpot detail pane (mobile + desktop) and `CardHistoryTooltip`. The collection history dialog now uses the `md` width and the table has no fixed size limits, so it uses the available space on bigger screens. `useCardHistory` moved to `src/hooks/` since it's shared.
- **Buy card dialog width:** No longer stretches to the full `xl` width on large screens. It sizes to its tables up to `lg`, with a minimum width of 800px from the `md` breakpoint so switching tabs doesn't jump; mobile is unchanged.
- **Grouped market cache:** `getCachedSplGroupedMarket` now refreshes within 60 seconds instead of hourly (revalidate 30s, expire 60s, so a poll never gets data older than one interval). Interval is set by `MARKET_PRICE_REFRESH_SECONDS` (`lib/shared/market-refresh.ts`), which also drives the client poll interval. All clients poll the shared server cache, so the SPL API is still hit at most once per interval.
- **Card tile:** Bigger card (width set by `CARD_DISPLAY_WIDTH`, height follows the image ratio). With "Show Prices" on, prices are overlaid on the image: listed count top left, Price/CC bottom left, 1 CC bottom right.

### Fixed

- **SPL rate limits from jackpot pages:** Jackpot overview, ranked/frontier prize overviews, CA gold rewards, jackpot skins/music, recent winners, mint history, card history and PeakMonsters prices/bids were fetched from the API on every page view (and per click). They now go through a shared 15-minute server cache (`lib/backend/cache/jackpot-cache.ts`, tag `spl:jackpot`), so many visitors cost about as much as one. Failed calls are not cached.
- **Mint history refetch loop:** `useMintData` kept re-requesting a card's mint history while the request failed (e.g. during a 429). Each card + foil is now requested once per page visit.
- **Edition tier cards:** Mint history for the tier grids is fetched 5 cards at a time instead of all at once, and a failed call no longer gets cached as zero minted for hours.

---

## [v1.25.0] - 2026-10-07

### Updated

- **Card collection — sorting & prices:** Card view now has a "Sort by" select + direction toggle. Sort state is shared with the table view, so a header-click sort in the table carries over to the card view (and back). The table view always shows prices (the "Show Prices" checkbox is gone there). "Show Prices" and the sort controls moved to a second toolbar row below the account selection and are only shown in card view.
- **Card collection — "only missing" mode:** Missing cards are no longer greyed out when the filter is set to show only missing cards (in both card and table view), since every card would be grey.

### Fixed

- **Leaderboard sync — "valid bracket" error:** From season 192 the SPL `leaderboard_with_player` endpoint answers with `{ "error": "Please include a valid bracket for <format>." }` instead of an empty `{ player }` stub when an account did not play a format. `fetchLeaderboardWithPlayer` now treats this explicitly as "not ranked" (`null`), both on HTTP 200 and on a 4xx status, so the season is skipped and the format sync is no longer at risk of being marked `failed`.

---

## [v1.24.0] - 2026-10-06

### Updated

- **Card collection missing-cards filter:** "Hide missing cards" switch replaced by a three-state toggle — nothing selected shows owned + missing, **Hide missing** shows owned only, **Only missing** shows missing only.
- **Card collection foil ordering:** Foil variants of a card always appear in order Regular → Gold → Gold Arcane → Black → Black Arcane (owned and missing alike). The table's foil sort uses the same order.

### Added

- **Arcane glimmer overlay:** Gold Foil Arcane and Black Foil Arcane cards show the animated arcane glimmer effect in card view.

---

## [v1.23.1] - 2026-10-04

### Added

- **Guest broadcast terms acknowledgement:** When a user is not logged in and starts a Hive/SPL broadcast, SPL Stats now checks local storage for a terms acknowledgement for the current terms version. If missing, a confirmation dialog appears before broadcasting.
- The dialog includes a **"Do not show again"** checkbox. When selected and the user continues, the current terms version is stored in local storage and future guest broadcasts skip the prompt.
- If the user cancels the dialog, the transaction is explicitly aborted.

### Updated

- **Terms language strengthened:** The credentials warning now includes **password** and uses stronger wording:
  - "You should never provide a Hive owner key, active key, or password unless you are fully aware of the purpose for doing so, and you accept the responsibility associated with providing such information."
- Terms effective/last-updated display now uses shared constants.

---

## [v1.23.0] - 2026-10-04

### Added

- **Terms of Service:** New public `/terms` page at `spl-stats.com/terms`
- **Login dialog — Terms notice:** The sign-in dialog now shows "By continuing, you agree to our Terms of Service." with a link to `spl-stats.com/terms`.

---

## [v1.22.0] - 2026-09-25

### Added

- **Marketplace pages work without logging in.** Skins, Music, Packs, Totems, Land and the other non-card market pages now show the account selector bar for guests too, like `/collection/cards`. With an account selected, everything is available: ownership, the owned-only / base-skin-active / outbid filters, "My Listings", and buy / list / transfer / activate. Ownership data is public and every transaction is signed via Hive Keychain by the selected account, so no login is needed. With no account selected, the actions show "Select an account to …".
- `getMarketplaceAssetListingsAction` (buy-dialog listings) no longer requires a login — it returns public market data.
- **Card search in every card filter drawer.** `UnifiedCardFilterDrawer` now searches every card in the game when `cardOptions` is omitted (fetched once per session via the shared `useAllCardOptions` hook, only when the search is shown; a loading spinner shows until the list arrives). Passing `cardOptions` — even an empty array — still restricts the search (Battles: cards the account has played). Enabled on Collection → Cards and Buy Missing CC; Skins searches only cards that have skins; Card Stats now uses the default instead of fetching its own list.

### Fixed

- Guest skin sidebar filters (edition, rarity, element, card type) now apply using public card metadata (#25).
- Skin groups whose base card the selected account does not own were ignored by the card filter; they now fall back to the card's public metadata.
- `CardFilterDrawer` ignored its `showHideMissing` prop. The Skins page now hides the "Hide missing cards" toggle and no longer applies a value persisted from the Cards page, which could hide every skin group without a visible reason.
- `matchesCardFilter` ignored the selected card, so a card search had no effect on collection pages.

---

## [v1.21.0] - 2026-09-20

### Added

- **Configurable Multi-Account Dashboard.** Users can now choose which information is displayed on their dashboard through a new settings menu. Preferences are saved automatically and restored on future visits.
  - Dashboard sections can be enabled or disabled individually across balances, gameplay, account information, rankings, and general information.
  - Disabled sections are not loaded, reducing unnecessary data requests and keeping the dashboard focused on the information you want to see.
  - Added a **Load All** option to individual PlayerCards to temporarily load and display all available information without changing saved preferences.
  - Existing users keep the previous dashboard behaviour by default, with all sections enabled.

### Updated

- Filter drawer is now a docked right side panel on desktop instead of an overlay. `main` reserves the panel width via the `--filter-panel-width` CSS variable, so page content narrows rather than disappearing behind the panel. Mobile keeps the temporary overlay drawer, and a persisted "open" state no longer reopens as a full-screen modal on a phone.
- Plotly charts now resize when the filter panel docks or undocks (`ResizeObserver` on `main` dispatches a `resize` event), instead of keeping their pre-dock width.
- The filter toggle button is badged with the number of active filters, so a closed panel still explains why the data is narrowed. Counted per UI section (the edition picker's four arrays are one filter), and only for sections the drawer actually shows.

### Fixed

- Edition, set, rarity, element and card-type filter icons are near-white artwork on transparency and were effectively invisible on the light theme. They now get a grey backing in light mode only.

---

## [v1.20.1] - 2026-09-11

### Updated

- Update support link in the generated hive post!

### Fixed

- Marketpurchases shows live cost but use a 1.5% buffer (in estimated cost) in the buy command inline with other markets

---

## [v1.20.0] - 2026-09-09

### Changed

- **`SkinsPageClient` split into focused components.** The layout switch was a nested ternary (table / flat / grouped) inside one ~780-line component; it now delegates to `SkinsResultsView`, which picks the layout with early returns.
  - New components: `SkinsFilterBar` (collection + market filters and the grouped/flat toggle, with the duplicated switch-plus-info-tooltip extracted into one local `SwitchWithHint`), `SkinsResultsView`, `SkinGroupRow` (base card + its skins), `SkinCardGrid` (the wrapping tile grid, previously duplicated in the flat and grouped layouts), and the shared `ui/LoadMoreSentinel` (previously duplicated per list).
  - New `lib/shared/skin-groups.ts` holds `chooseRepresentativeCard`, `findCardCandidates`, `buildBaseSkinItem` and `resolveGroupBaseSkin` — the base-card image/active/synthetic-item derivation that was duplicated between the grouped grid and the activate dialog.
  - New `types/skins.ts` holds `SkinViewMode`, `SkinGroupViewModel` and the `SkinCardPresentation` bundle passed to every layout.
  - No behaviour change, except that the activate dialog now derives a missing base-card edition from the group's skins (same as the grid) instead of defaulting to edition 1.

---

## [v1.19.0] - 2026-09-07

### Added

- **Activate button in the skin buy and list dialogs.** A skin can now be equipped straight from the dialog — after delisting it, or after buying it — without finding it again in the grid. It broadcasts through the dialog's own transaction runner, so the existing progress panel and error alert report it; no extra dialog opens.
  - Shown only for skins; `SkinActivateButton` renders nothing for other asset types, so no page or dialog-host wiring was needed.
  - The activation transaction moved to a shared `buildSkinActivationTx()`, used by both the button and `SkinActivateDialog` — one payload, one broadcast path.
  - Enable/disable and tooltip come from the new shared `isSkinActivateDisabled()` helper, which the asset card also uses — so a skin that cannot be activated on the grid cannot be activated from a dialog either.
  - After listing, the list dialog blocks Activate (and further listing) until the owned quantity catches up. `player/all_listings` reports a new listing within a second while `market/landing` keeps counting those copies as held for several more — so `actualOwned = held + listed` double-counts them, "owned" shows doubled, and a fully listed skin briefly looks activatable. Listing cannot change how many copies you own, so the dialog blocks while the owned total sits above its pre-listing value, re-checking every 3s (max 8 attempts) until it settles.
- **Admin page enhancements.**
  - Worker account table is now paginated and shows summary chips above the table for Activated (not expired), Expired, and No expiry counts against the total account count.
  - Added a new Support Donations section directly on the Admin page, with pagination, latest-first default ordering, and sortable columns.

### Fixed

- **Marketplace lists no longer jump back to the top after an action.** Completing a buy, list, delist, transfer or activate re-fetches the page data, which gave the item list a new array identity and collapsed `useIncrementalViewportList` back to its first batch — scrolling the user away from the item they had just acted on (e.g. a delisted skin they wanted to activate next).
  - `useIncrementalViewportList` now only shrinks the visible window on an explicit `resetKey` change; a plain data refresh keeps everything already scrolled into view.
  - `SkinsPageClient` and `MarketplaceAssetSection` pass a `resetKey` built from the account and the active filters/layout, so changing a filter still restarts from the top.
  - `MarketplaceAssetSection` gained an `itemFilterKey` prop for parent-owned extra filters (used by the Packs set selector).

---

## [v1.18.1] - 2026-09-06

### Fixed

- **Skins market outbid-only filtering** now correctly keeps only skins with a true outbid status.
  - The grouped-skins filter checks `isOutbid` instead of only checking if an outbid-status entry exists.
  - Outbid-status computation now returns only true outbid entries, preventing non-outbid rows from being treated as filter matches.

## [v1.18.0] - 2026-09-05

### Added

- **Outbid indicator for skin market listings** — when a competing seller lists the same skin at a lower price, the skin card and table row now display a prominent **Outbid** warning chip showing the lowest competing price.
  - Outbid is determined by comparing the player's own active listing price against the global market minimum price for the matching currency.
  - A listing is marked outbid only when a strictly lower-priced competing listing exists; ties at the lowest price are not considered outbid.
  - Status is computed client-side from data already loaded by the marketplace page action — no extra API calls.
  - The `MarketplacePlayerListing` type now carries `currency`, `listingPrice`, and `status` fields (sourced from `/market/player/all_listings`).
  - Logic lives in `computeOutbidStatuses()` in `lib/shared/marketplace-assets.ts`, keyed on `assetName` so other non-card asset types can reuse it later.

## [v1.17.0] - 2026-09-04

### Added

- **Support page and dialog** — donate DEC, SPS, HIVE or HBD to `beaker007`, and vote for the
  `spl-stats.com` validator.
  - Donations are recorded only after the transaction is verified server-side: DEC/SPS through the
    shared SPL transaction-lookup parser, HIVE/HBD by reading the transfer back off the Hive chain.
    The amount, token, sender and recipient all come from the chain, never from the browser.
- **Skin market skin count** — the skin market now shows how many skins match the active filters,
  and how many of those the selected account owns.

### Changed

- Updated prisma dependencies

### Fixed

- Remove age from land harvest dialog
- Remove border from multiaccount dashboard
- Skin market flat and table layouts now honour the card filter (edition/rarity/element), matching
  the grouped layout and the displayed skin count.

---

## [v1.16.0] - 2026-08-28

### Added

- Added Role to Buy Missing CC page

### Changed

- Update from Foil letter to Foil image in the Buy missing CC page
- **Multi-account dashboard: consistent SPL token handling.** Sections that need a JWT (daily progress, land harvest, brawl fray selection, reward history) no longer issue calls that are bound to fail, and all report the same way.
  - Expired tokens are detected locally (`resolveUsableJwt`) before any authenticated request — no more 401/403 round trips, and failures are no longer cached for the cache window.
  - Token-dependent actions return one `AuthenticatedResult` shape, so "needs re-authentication" is distinguishable from a genuine error (a missing season row no longer reads as "not authenticated").
  - New shared `NeedsReAuthNotice`: one card-level banner with a Re-authenticate button plus a muted hint per affected section, replacing the previous mix of a blank section, a bare red "Error" chip, and a dropped error message.
  - Brawl degrades to the public response instead of vanishing — cycle/status/battles stay visible, only fray selection is flagged.
  - Token status is fetched once per dashboard via `AccountsContext` instead of once per card, and re-authenticating now expires that account's cached dashboard reads.
- **Worker: a token that dies mid-run now parks the account.** Expired tokens were already filtered out before a cycle starts, but a token expiring or being revoked _during_ a run was logged and retried indefinitely.
  - 401/403 responses (`isAuthFailure`) now propagate instead of being swallowed per token type / per battle format, so one dead token no longer produces a doomed request for every remaining token type.
  - The account is marked `invalid`, so the next cycle skips it and the dashboard shows the re-auth prompt; re-authenticating clears the flag and re-queues it.
  - `BALANCE_META.lastRunAt` and `lastSeasonProcessed` are no longer advanced by a run that collected nothing — previously the 24 h skip gate closed on a fully failed run and the season-rollover trigger was consumed.
- **Balance History: ** No longer need to press the load button, and older seasons are just as quick (now retrieved from db iso spl api). Changed sorting of the Older seasons Descending.

### Fixed

- Buy Missing CC: with Cross-Foil Progress on, missing cards now show the cheapest selected foil (regular first) instead of an arbitrary premium foil.
- `getPlayerSeasonHistory` now verifies the caller monitors the account before using its stored JWT, matching the other token-backed actions.
- Worker: battle-history sync no longer reports a rejected token as a successful, idle account ("no battles returned").

---

## [v1.15.0] - 2026-08-17

### Changed

- **Marketplace DEC prices now use the live DEC/USD rate**
  - DEC purchase amounts are now calculated from the listing's USD price using the live DEC rate instead of the DEC value returned by the listing API (wich has smmoothing average).
  - Marketplace listing selection is now consistently based on USD, with payment amounts converted to DEC or CREDITS afterward.
  - DEC purchases are disabled if a valid live DEC rate is unavailable.
  - The buy dialog now displays the USD total and applied DEC rate.

### Fixed

- Fixed Top Balances not appearing on certain tabs, including the Land Marketplace.
- **Card search now shows up to 50 results in a scrollable list**, instead of silently limiting results to 5.
- **Fixed card grid infinite scrolling stopping prematurely**, particularly when multiple accounts are selected.
  - Improved loading behavior while the scroll sentinel remains visible.
  - Increased the preload distance so additional cards load sooner.
  - Fixed market price updates resetting an already-scrolled grid back to the first batch.

---

## [v1.14.0] - 2026-08-16

### Added

- **Land Harvest Status in multi-account dashboard** — Each player card now shows how long ago the player last harvested their land. The status is determined by the oldest `last_claimed` timestamp across all of the player's regions (fetched from `vapi.splinterlands.com/land/resources/production/overview`). A colour-coded chip indicates urgency: green (`< 5 d`), orange (`5 d – < 7 d`), red (`≥ 7 d`). Age is displayed in hours when under 1 day, and in days (1 decimal) thereafter. An info icon opens a details dialog that lists every region with its own age and status chip, and shows how old the cached data is.
- **Land harvest data cached for 1 hour** — The land overview API response is wrapped in a `"use cache"` function (`getCachedLandHarvestData`) tagged with `spl:land-harvest:<username>` and using the `hours` cache profile. Normal re-renders and opening the details dialog do not trigger additional API calls. The `dashboard-account` cache-invalidation target now includes the land harvest tag so a per-card force refresh also refreshes land data.
- **60-second refresh cooldown** — The per-card force-refresh button is now rate-limited to once per 60 seconds. The guard lives in the refresh callback (not only the button's disabled state), so rapid clicks cannot bypass it. After a refresh completes the button shows a tooltip explaining the cooldown period until it expires.

## [v1.13.0] - 2026-08-11

### Added

- **Pool balances in dashboard DEC/SPS** — The multi-account dashboard DEC and SPS cards now include the player's underlying DEC/SPS held in DEC-SPS liquidity pools, using the same pool-share math as the portfolio snapshot (`calculateDECSPSPoolValue` for in-game vAPI pool 100 and for Hive Engine `marketpools`). Each card carries a `Wallet + Bound + Pool` / `Wallet + Staked + Pool` subtitle, and the tooltip breaks the total down per source (wallet, bound/staked, delegations, pool in-game, pool Hive Engine). `/players/balances` covers only the in-game wallet, so pool quantities are strictly additive — nothing is double-counted.
- **Per-account force refresh** — The dashboard card refresh button now performs a real force refresh: `forceRefreshDashboardAccount(username)` expires every cached dashboard read for **that account only** (`dashboard-account` cache-invalidation target) before re-fetching balances, pool balances, details, draws, season rewards, daily progress and collection. Other accounts' caches are untouched, so refresh stays cheap on a many-account dashboard.

### Changed

- **Dashboard reads now cached** — All multi-account dashboard data goes through `"use cache"` wrappers instead of hitting Splinterlands on every mount:
  - `hours`: DEC-SPS pool balances (collapses 4 upstream requests per account into one entry), global card listing prices, global PeakMonsters market prices, card collection.
  - `minutes`: player balances, player details, ranked/frontier draws, current-season rewards, daily progress (3 requests → 1 entry), brawl details.
- **Global price fetches shared across accounts** — `getPlayersCardCollection` previously re-fetched listing prices and PeakMonsters market prices once per dashboard card. Both are now globally cached, so a 10-account dashboard makes 2 of these calls instead of 20.
- **Energy deliberately not heavily cached** — Ranked/frontier energy is derived from the `ECR`/`FECR` entries of `/players/balances`, and energy is consumed per battle. Because one response feeds both the slow-moving wallet tokens and energy, the balances cache stays on the short `minutes` profile — the strictest freshness requirement wins. Same reasoning keeps player details, draws, season rewards and daily progress on `minutes`.
- **Single fetch per data source** — `CardCollection` and `PlayerDailies` no longer fetch on their own; `PlayerCard` owns `usePlayerCardCollection` and `useDailyProgress` and passes the results down. This removes the duplicate collection hook instance and lets the force refresh re-fetch daily progress along with everything else.
- **Authenticated cache wrappers** — New `lib/backend/cache/spl-authenticated-cache.ts` resolves the SPL JWT _inside_ the cached function, so the token never becomes part of a cache key. The shared `getDecryptedJwt` helper moved from `player-actions.ts` to `lib/backend/auth/jwt.ts`.

### Fixed

- **Swallowed prerender bailout in auth actions** — `getCurrentUser` and `getMonitoredAccounts` caught the internal abort signal Next throws when `cookies()` is reached during prerendering, and returned `null`/`[]` instead of letting the render bail out to its dynamic hole. Because `PageGuard` treats a null user as logged out, the prerendered shell for `/battles/*`, `/hive-blog`, `/portfolio`, `/season`, `/spl-metrics` and `/users` baked in the "Log in to view this page" alert (masked at runtime by the dynamic re-render). `getCurrentUser`'s guard also matched the obsolete `Dynamic server usage` message rather than Next 16's PPR wording, so the signal was logged as an `[ERROR]` on every build — 26 lines across 11 routes. Every `catch` in `auth-actions.ts` now calls the new `rethrowFrameworkErrors` helper (`lib/backend/next-errors.ts`, wrapping `unstable_rethrow`) before its own handling, so framework control-flow errors propagate while genuine errors keep the existing logging and fallback return. Build output is now free of `[ERROR]` lines and all routes keep their previous prerender mode.

## [v1.12.0] - 2026-08-07

### Added

- **Portfolio DEC-SPS detail split** — The DEC-SPS info dialog now shows explicit source rows (`DEC (InGame)`, `DEC (HE)`, `SPS (InGame)`, `SPS (HE)`) instead of combined fallback entries.

### Fixed

- **Land resource pool share detection** — Portfolio land resource pooling now reads player LP balances from symbol endpoints (for example `/land/liquidity/pools/<player>/WOOD`) and uses `DEC-<SYMBOL>` balances for share ownership, fixing `poolQty`/`poolValue` being zero when pool positions exist.
- **Land resource pool math typing** — Pool totals are now parsed numerically from vAPI payloads before ownership math, preventing malformed calculations when numeric fields arrive as strings.
- **Land pool valuation model** — Land resource portfolio values now exclude non-land pools (for example SPS) and include the DEC side of each resource pool ownership, so pool valuation reflects both underlying assets.

## [v1.11.0] -

### Added

- **Jackpot prizes** add bucket COMMUNITY_JACKPOT
- **Market Assets** add number circulation (directly from grouped api)
- **Investment notes** — Each investment entry now has an optional free-text notes field (max 140 chars). Notes can be set when recording a deposit/withdrawal and edited inline from the investment dialog.
- **Investment dialog pagination** — The investment entry list is now paginated (20 rows per page) instead of a fixed-height scrollable table.
- **Portfolio chart Y-axis** — All portfolio charts now use SI-prefix formatting (`$1.25M`, `$500k`) so large values are readable and no longer overflow the axis area.
- **Portfolio performance** — Portfolio snapshot and investment queries are now cached (`cacheLife("hours")`) per username. Cache is invalidated on investment mutations. Reduces repeated full-history DB scans on every page load.
- **Allow Extra Copies** — The Target Level tab in the Buy Card dialog shows an **Allow Extra Copies** checkbox when a card is already at max level. When enabled, all target levels show the cost to purchase a full BCX set from scratch, allowing users to buy additional copies (e.g. for Land).
- **Hard refresh collection** — A **Refresh** button with a 60-second cooldown is available on Collection → Cards and Collection → Buy Missing CC. Clicking it invalidates the Next.js collection cache for the selected account(s) and reloads the data.
- **Account X/remove button** — Locally-saved accounts in the account selector now show a ✕ button for direct removal, without needing to select the account first.
- **Collection cards – Show Prices** — A **Show Prices** checkbox on the Collection → Cards page fetches grouped market data and displays the number of listings, lowest price per BCX, and lowest 1-BCX price on each card tile (and in table mode columns).
- **Collection cards – Table mode** — The card grid on Collection → Cards now has a grid/table toggle. Table mode displays all visible cards in a sortable table with Name, Edition, Foil, Level, BCX, and optional price columns.
- Added reference to land.spl-stats.com

### Fixed

- **Combine availability (wagon cards)** Combine validation and card-selection now apply the same wagon rule: at most one wagon card can be used for a combine, and wallet cards are always consumed first. This fixes false "too many cards on wagon" rejections when only one wagon card was actually needed/allowed.

---

## [v1.10.0] - 2026-07-18

### Fixed

- **Buy CC – Combine to target level** The per-row **Combine** button now consumes only the minimum card UIDs required to reach that row's level, instead of combining the entire owned stack. Previously clicking "Combine to Level 5" could combine far more cards than needed (even past your highest reachable level).

### Added

- **Combine restriction – Listed cards** Cards currently listed on the marketplace (for rent or sale) can no longer be used for combining. Target levels that would require a listed card are disabled with an orange indicator and the tooltip _"One or more required cards are currently listed on the marketplace."_ — mirroring the existing delegated-card handling.
- **Buy Missing CC & Buy CC – Total CC breakdown** An info icon now appears next to the **Total CC** value when part of the owned BCX is delegated out or listed. Its tooltip breaks down total owned BCX, delegated BCX and listed BCX so unavailable copies are visible at a glance.
- **Buy CC – Upgrade Cost per BCX** The **Upgrade Cost** column now shows the average purchase price per BCX (e.g. `$3.00` / `($0.56 / BCX)`) with an explanatory tooltip.

### Changed

- **Buy CC – Manual Listings tab**
  - Default sort is now **USD (DEC) / CC** (cheapest per BCX first).
  - Removed the standalone **DEC** column.
  - The **USD** column is now **USD (DEC)** — the USD price with the equivalent DEC amount shown underneath.
  - The **DEC/CC** column is now **USD (DEC) / CC** — the per-BCX USD price with the equivalent DEC amount underneath, keeping both currencies visible in fewer columns.

---

## [v1.9.4] - 2026-07-17

### Fixed

- **Hive blog generation** Make title editable.

---

## [v1.9.3] - 2026-07-17

### Fixed

- Untamed promos minted with the legacy `tier=3` (Halfling Alchemist, Mighty Dricken) are now grouped, filtered and displayed as **Untamed** instead of falling through the filter. Their combine rates still resolve to legacy beta rates (the one intended exception).

---

## [v1.9.2] - 2026-07-16

### Fixed

- **Buy Missing CC** Sorting on 1 CC and Next Bracket.
- Fixed combine rates for alpha promo >=0 iso > 0

---

## [v1.9.1] - 2026-07-16

### Added

- **Buy Missing CC** Add warning when not the exact match (CC) is found on the market. potentially overbuying CC.

---

## [v1.9.0] - 2026-07-14

### Added

- Added new marketplace pages for trading assets on the selected account, reusing the existing marketplace components (live lowest prices, owned/listed status, name/price sorting, USD min/max and "listed only" filters, and transaction verification):
  - **Packs** — with a set-based filter (select one or more sets such as Chaos Legion to query all corresponding marketplace pack editions), using the existing set icons and names.
  - **Titles** — displays each title's description prominently.
  - **Consumables**.
  - **Collector Stickers**.
  - **Totems** — complete totems and totem fragments shown as two labelled sections on one page.
  - **Land** — land plots, deeds, and land resources (e.g. Time Crystals) shown as labelled sections on one page.
- Added collection sub-navigation entries for the new marketplace pages.
- Added a card/table layout toggle to all marketplace pages; the preference is remembered per user (localStorage). In table layout, skins show as flat rows without the base-card grouping.
- Supported buy, list, transfer, and delist across the new marketplace pages according to each asset's ownership model:
  - Instance/uid assets (titles, complete totems, collector stickers, deeds) list and transfer specific owned copies (per uid).
  - Fungible/quantity assets (packs, consumables, totem fragments, land resources, land) list and transfer by quantity — listing via `sm_marketplace_list` and transferring via `sm_token_transfer`.
- Added active skin and the possibility to change it in the marketplace pages.

### Changed

- Marketplace asset detail ids may now be non-numeric (e.g. pack `CHAOS`, consumable `MIDNIGHTPOT`, land resource `TC`); id parsing no longer throws on string ids, and owned-copy lookups match detail ids as strings.
- Generalized the marketplace list/transfer flow to route by asset ownership model (instance / skin / quantity) instead of skins-vs-music, so all asset types reuse the same dialogs.
- Consolidated the set → marketplace pack mapping into `edition-utils` (`SetDef.marketPackDetailIds`) so editions, sets, and their pack codes are maintained in one place.

### Fixed

- Fixed combine status not refreshing after a successful combine. Both the target-level combine flow and the Buy Missing CC combine dialog now invalidate the cached collection/balances before reloading, so the enabled/disabled combine state is recalculated against the post-combine collection instead of a stale cached snapshot.

---

## [v1.8.0] - 2026-07-13

### Added

- Added a new **Music** collection page with marketplace support, including owned/listed status, live lowest prices, and buy, list, transfer, and delist actions.
- Added a new **Skins** collection page with grouped skin ownership, marketplace support, transaction verification, and grouped/flat view modes.
- Added collection sub-navigation to all `/collection` pages for quick switching between Cards, Buy Missing CC, Skins, and Music.
- Redesigned the `/collection` landing page with icon-based navigation cards.
- Added marketplace filter controls for skins and music:
  - Name and price sorting
  - USD minimum/maximum price filters
  - "Listed only" filter
- Added transaction progress and automatic verification for all marketplace actions.
- Added paginated ownership selection (5 items per page) for listing and transferring individual assets, showing unavailable copies while preventing invalid selections.
- Added support for cancelling marketplace listings directly from the listing dialog.
- Added the shared top balances bar to the Skins and Music pages.
- Added support for ETN and EVP in multiaccount dashboard

### Changed

- Top balances now display skeleton placeholders while refreshing instead of a loading spinner.

### Fixed

- Improved combine-card validation by checking overall eligibility before evaluating land restrictions, resulting in more accurate tooltips.

## [v1.7.2] - 2026-07-12

### Changed

- When you do not own any copies the combine button is also disabled
- Fix filter Upgradeable Card

## [v1.7.1] - 2026-07-12

### Changed

- Combine validation now treats cards with `stake_ref_uid != null` as unavailable for combining and reports a new `on-land` disabled reason with the same orange warning treatment as wagon-blocked levels and buttons.

---

## [v1.7.0] - 2026-07-11

### Added

- **Combine Cards feature (Feature C)** — players can now combine cards directly from the collection pages.
  - **`CombineCardsDialog`** — new dialog showing a current → target card preview, animated arrow during processing, a level selector (color-coded: green = reachable, orange = blocked by wagon, disabled = not enough BCX), a new-abilities preview, and a `PurchaseTxProgressPanel` for broadcast/verify feedback.
  - **Combine column in Buy Missing CC table** — combine button enabled only when the card can actually be upgraded; tooltip explains the first blocking reason (`max-level`, `not-enough-copies`, `in-set`, `on-wagon`, `delegated-out`).
  - **Combine column in BuyCardDialog target-level tab** — per-level combine button with spinner during processing, reuses `checkCombineStatus` validation.
  - **"Upgradeable Cards" filter toggle** on Buy Missing CC — hides cards whose combine button is disabled, making it easy to find immediately combinable cards.
  - **`broadcastCombineCards`** in `splBroadcast.ts` — broadcasts `sm_combine_cards` custom-JSON via Hive Keychain active key.
  - **`checkCombineStatus` / `getCombineTooltipText`** shared functions in `buy-missing-cc.ts` — single source of validation for all combine entry points.

### Changed

- **`PurchaseTxProgressPanel`** refactored to a unified `status: "processing" | "verified" | "error"` model with `CircularProgress` spinner, `MdCheckCircle` success indicator, Hivehub.dev tx link, and inline error `Alert`; `buyBusy` prop removed.
- **`TargetLevelTabContent`** props split into `view` and `actions` objects; `onCombineAtLevel` added to `actions`.
- **`ManualListingsTabContent`** state mutators moved to an `actions` object passed as a single prop.
- **`CardDetail`** type gains `onWagon: boolean` and `inSet: boolean` fields; `name` field removed (already available on the parent `DetailedPlayerCardCollectionItem`).
- **Buy Missing CC table** gains a separate **`1 CC $`** column (lowest price for a single copy) and **`Price CC $`** column (lowest price per BCX), both sortable. Column header tooltips added.
- **`lowPriceUsd`** added to `Row` type (lowest price for one copy); cost estimate fields updated to use it instead of `lowPricePerBcxUsd`.
- `BuyMissingCcSortField` extended with `"cc"` and `"1bcx"` sort options.
- Purchase-cart progress panel replaced with `PurchaseTxProgressPanel`; duplicate error alert suppressed when progress already shows the error.
- Estimate formula label updated to "Lowest Price for 1 CC" for clarity.

---

## [v1.6.0] - 2026-07-10

### Added

- **Cross-Foil Progress** toggle on Buy Missing CC — combines foils of the same card and evaluates progress from owned-foil data, with a **Highest Level Only** option that keeps the foil whose highest owned copy has the highest level.
- Sticky collection sub-bar (balances + cart) that pins below the app bar on desktop.

### Changed

- Buy Missing CC table extracted into its own component and now fills the viewport height on desktop, scrolling internally instead of adding a second scrollbar on the page.
- `ScrollableTableContainer` now accepts a `minHeight` and responsive `maxHeight` to support fill-height layouts.
- `BuyCardDialog` shows the per-account balance in the actions bar, offsets below the sticky bars, and renders a condensed icon+tooltip card details summary.
- Active foil filter chip now shows a highlighted border.

### Fixed

- Bracket status **All** toggle now resets any specific-bracket selection instead of doing nothing.
- Buy Missing CC layout fixes so the table stays within the page and the bracket filter can be cleared.
- Card filters no longer cause a React hydration mismatch — persisted filter state (foil, edition, etc.) is now loaded after mount instead of during the first render, so server and client HTML match. Fixes all filter contexts (Battle, Card, Card Stats, Buy Missing CC).
- Card collection and ownership now refresh after a successful purchase. `BuyCardDialog` (both target-level and manual-listings modes) and the cart checkout dialog now reload the dialog's own ownership/target-level rows plus the underlying pages (Buy Missing CC table and `/collection/cards` grid) once the transaction is verified, instead of showing stale data.

---

## [v1.5.0] - 2026-07-06

### Added

- **Collection buying hub** with `/collection`, `/collection/cards`, and `/collection/buy-missing-cc` routes under the Cards navigation.
- **Buy from collection flow (Feature A)** on `/collection/cards`, letting users open market listings for a collection card, select individual listings, add them to a purchase plan, or buy directly.
- **Buy Missing CC planner (Feature B)** on `/collection/buy-missing-cc`, including account selection, shared card filters, bracket filters, owned/unowned card rows, bracket status, pagination, search, and estimated upgrade costs.
- **Reusable `BuyCardDialog`** with `manual-listings` and `target-level` tabs. Manual mode supports listing fetch, foil + level filters, row/range selection, pagination, totals, and cart markers. Target-level mode previews target levels, missing CC, stats, abilities, and exact listing plans.
- **Shared purchase plan/cart infrastructure** (`PurchasePlanContext`) with dedupe by `account + marketId`, multi-account grouping, global top-bar cart badge, removable cart rows, and checkout dialog.
- **Direct account-signed market purchases** via Hive Keychain Active key using `sm_market_purchase` custom-json, with DEC and CREDITS support.
- **Transaction verification polling** via the new `lookupTransaction` parser and `waitForTransactionsAction`, removing completed cart rows only after successful transaction confirmation.
- **Top-bar balance summary** for CREDITS, DEC, and SPS with per-account hover details.
- **Reusable account selector and scrollable table components** used by the collection-buying pages.
- **Storybook setup and ability icon story** for the Buy Missing CC ability display.

### Changed

- Collection links now point to `/collection/cards` from multi-dashboard entry points.
- SPL API clients now share centralized environment-aware config in `splApiConfig` (public/auth/vapi base URLs, app id, operation prefix).
- Card foil handling in the collection-buying flow now uses the `CardFoil` domain type in app/UI code and converts to numeric `0-4` values only at SPL API boundaries.
- Card image, foil label, and buy-missing-CC calculation helpers are centralized in shared utilities.
- Buy Missing CC excludes SoulKeep cards from the playable purchase/upgrade list.

### Fixed

- Market transaction lookup handling now supports raw `/transactions/lookup` payload wrappers consistently (including existing hive-blog market lookup usage).
- Buy Missing CC filter state now has its own storage key, and Modern/Wild/set toggles apply atomically so the first filter click works after page load.
- Added accounts on Buy Missing CC now correctly match owned cards by `card_detail_id + edition + CardFoil` instead of treating all cards as missing.
- `BuyCardDialog` target-level mode now uses resolved card stats/rarity consistently, handles max-only foil levels correctly, and enables purchase actions only when the target can be fulfilled.
- Alpha/Beta gold combine-rate calculations now respect the first obtainable gold level from the settings XP tables.
- Adding a listing from the dialog's manual-listings tab no longer closes the dialog unexpectedly.
- Account selector local-storage hydration no longer causes React hydration mismatches.
- Buy Missing CC table width now stays inside the page layout and scrolls inside `ScrollableTableContainer`.

---

## [v1.4.1] - 2026-06-30

### Fix

- Fix loading intial account for fortune winners

---

## [v1.4.0] - 2026-06-30

### Added

- **Fortune Winners page** (`/jackpot-prizes/fortune-winners`) — all-time top-ten ranked & frontier draw winners, plus an account search list to look up the cards specific players have won. Logging in while on the page resets the search list to your monitored accounts; logging out clears it.
- **`FortuneWinner` model / `fortune_winners` table** (migration `add_fortune_draw_winners`) storing verified ranked & frontier fortune-draw results.
- **Worker fortune-draw sync** — `updateRankedDrawWinners` / `updateFrontierDrawWinners` reproduce the official Splinterlands draw verifier (`generateFortuneDraw`) and persist winners on the 30-min public-sync cycle.
- **SPL fortune-draw API helpers** in `spl-api.ts` (`fetchCompletedFrontierDraws`, `fetchCompletedRankedDraws`, draw entries & available prizes).
- Add Verico as Edition Set

### Changed

- **SPL API base URL** switched from `api2.splinterlands.com` to `api.splinterlands.com` (v1) for all calls; the separate `splV1Client` is removed. Prepares for a future test environment that does not serve `api2`.
- **`getFortuneWinnersAction` / `getTopFortuneWinnersAction`** server actions wrapping the `fortune-winners` DB layer.

### Fixed

- **Multi-dashboard card collection** — cards printed in multiple editions (e.g. Alpha + Beta) now show a separate slot per edition. Previously `getDetailedPlayerCardCollection` keyed each card by `card_detail_id` only and took the edition from `distribution[0]`, so a missing card displayed just one of its editions. It now expands each card into one entry per edition from the `editions` field.
- **Card collection: missing cards now show when a foil filter is active.** Previously, selecting any foil (e.g. Gold, Black) hid all "Missing" placeholders. Now a missing placeholder is shown when you own none of the selected foils, and is suppressed only when the card was never printed in any of the selected foils for that edition (e.g. an Alpha card is no longer flagged as a missing Black foil, while its Beta variant still can be). Added per-edition `availableFoils` to `DetailedPlayerCardCollectionItem`, derived from the API card distribution.

---

## [v1.3.2] - 2026-06-03

### Added

- **Minor Jackpot Skins** — new section on the Jackpot Prizes Chests page showing skins from the `$MINOR_JACKPOT_SKINS` account (Minor chest, 0.05% odds).
- **`fetchAccountSkins(username)`** in `spl-api.ts` — generic helper for `/players/skins`; `fetchJackPotSkins` and `fetchMinorJackpotSkins` delegate to it (same pattern as `fetchAccountCardCollection`).
- **`getMinorJackpotSkins()`** server action in `jackpotSkins.ts`.

---

## [v1.3.1] - 2026-05-27

- Fix jackpot prizes seprate ETN and reward chest
- Added info on chances

## [v1.3.0] - 2026-05-27

### Added

- **`fetchAccountCardCollection(username)`** in `spl-api.ts` — generic function for fetching card collections from named SPL accounts (`$FRONTIER_JACKPOT`, `$JACKPOT`, `$ETN_REWARD_FOILS`, etc.). `fetchFrontierJackpotCollection` and `fetchJackpotCards` now delegate to it.
- **Generic `getAccountBucket(username)`** action (`accountBucket.ts`) — replaces the per-account bucket actions; cache key automatically scoped per account.
- **Generic `getEditionTierCards(edition, tier)`** action (`editionTierCards.ts`) — replaces per-tier card actions; fetches mint history for any edition × tier combination.
- **`BucketServer({ username })`** server component — renders a `FrontierBucketOverview` for any named account bucket.
- **`EditionTierCardsServer({ edition, tier, title, subtitle, recentWinnersLabel })`** server component — renders a `ClientCardGrid` for any edition × tier combination.
- **ETN bucket + Tier 14 cards on Jackpot Prizes Chests page** — `$JACKPOT` and `$ETN_REWARD_FOILS` bucket overviews plus Edition 17 Tier 14 card grid added to the "Jackpot Card Data" section.

---

## [v1.2.0] - 2026-05-25

### Added

- **Frontier Extra Rewards page** (`/jackpot-prizes/frontier-extra-rewards`) — Edition 17 Tier 15 special cards with real per-card `mint_history` data; nav entry added.
- **Frontier Jackpot bucket overview** — compact card grid at the top of the page showing NFTs remaining in the `$FRONTIER_JACKPOT` account, grouped per card × foil with a per-minute cache.
- **Multi-edition recent winners carousels** (`MultiRecentWinnersSection`) — renders multiple `RecentWinnersCarousel` instances with optional tier filtering; used on Frontier Reward Draws and Jackpot Prizes Chests pages. `ClientCardGrid` gains a `recentWinnersConfigs` prop as the multi-edition alternative to `showRecentWinnersForEdition`.

### Fixed

- **Black Foil shows `minted/total` on Edition 17 cards** — `Card.tsx` now includes edition 17 in the `showFullStats` condition (e.g. `30/150` instead of `150`).

---

## [v1.1.0] - 2026-05-24

### Changed

- **`fetchMintHistory` split into two functions** — the overloaded signature (with a dummy `cardDetailId: 0` when calling in by-date mode) has been replaced by two focused functions:
  - `fetchMintHistory(foil, cardDetailId)` — fetches mint history for a specific card, returns `MintHistoryResponse`.
  - `fetchMintHistoryByDate(foil, edition?)` — fetches recent winners sorted by date, returns `MintHistoryByDateItem[]`.
  - Caller in `mintHistory.ts` (`getRecentWinnersAction`) updated to use `fetchMintHistoryByDate` directly.

### Fixed

- **Stale error message persists after successful re-sync** — a per-token sync state row could end up as `{ status: "completed", errorMessage: "Request failed with status code 503" }` if the worker retried successfully _before_ the user re-authenticated (success path only wrote `status: "completed"`, never cleared `errorMessage`). `resetSyncStatesOnReAuth` only targets `status: "failed"` rows, so the stale message survived indefinitely. Fixed in `updateSyncState`: when `status: "completed"` is set and `errorMessage` is not explicitly provided, it is automatically cleared to `null`.

---

## [v1.0.0] - 2026-05-10

### Summary

Major security and architecture improvement: replaced the legacy SPL session `token` with a short-lived **JWT** (`jwt_token`), separated authenticated vs. public SPL API calls into distinct modules, and migrated the worker from a fixed 30-minute sleep cycle to a per-account **queue-based** sync approach.

### Changed

#### JWT Migration

- **SPL accounts now store a JWT** instead of the legacy persistent session token. `addMonitoredAccountWithKeychain` and `reAuthMonitoredAccount` now read `jwt_token` + `jwt_expiration_dt` from the SPL login response and store the encrypted JWT in the existing `encryptedToken`/`iv`/`authTag` fields. All authenticated API requests use `Authorization: Bearer <jwtToken>`.
- **`SplAccount` schema extended** — two new nullable fields added:
  - `jwtExpiresAt` (`jwt_expires_at`) — stores the JWT expiry so token validity can be checked locally without an API call.
  - `lastWorkerSyncAt` (`last_worker_sync_at`) — tracks when the worker last processed this account, enabling the queue approach.
- **Token verification is now free** — `verifyMonitoredAccountToken` checks `jwtExpiresAt` directly; the legacy API-verify fallback is retained for accounts without an expiry date (migrated accounts).
- **Re-authentication queues an immediate resync** — `reAuthMonitoredAccount` now calls `resetSplAccountWorkerSync` after storing the new JWT, setting `lastWorkerSyncAt = null` so the worker picks up the account in its next check cycle.

#### API Module Split

- New module `src/lib/backend/api/spl/spl-authenticated-api.ts` contains all SPL API functions that require authentication (Bearer JWT):
  - `fetchBalanceHistoryPage`, `fetchUnclaimedBalanceHistoryPage`, `fetchBrawlDetails`, `fetchBattleHistory`, `fetchDailyProgress`, `fetchPlayerHistory`, `fetchPlayerHistoryByDateRange`, `fetchMarketHistoryByDateRange`, `verifySplJwt`
- `spl-api.ts` retains only public (unauthenticated) functions. `verifySplToken` removed entirely.
- All callers updated: `player-actions.ts`, `hive-blog-rewards.ts`, `hive-blog-market.ts`, `scripts/lib/balance-sync.ts`, `scripts/lib/battle-history-sync.ts`, `scripts/lib/service/balance-history.ts`, `scripts/lib/service/unclaimed-balance-history.ts`.

#### Worker Queue-Based Sync

- The worker no longer sleeps for a fixed 30 minutes between cycles. Instead it runs a **queue check every 60 seconds**:
  - `getAccountsDueForSync(cutoff)` queries accounts where `lastWorkerSyncAt` is null or older than 30 minutes, and whose JWT has not expired — no separate token verify call needed.
  - After processing each account, `updateSplAccountLastSync` sets `lastWorkerSyncAt = now`.
  - Public syncs (leaderboard, portfolio) still run on a 30-minute timer tracked in memory.
- New DB helpers: `getAccountsDueForSync`, `updateSplAccountLastSync`, `resetSplAccountWorkerSync`.
- Worker no longer calls `verifySplToken` — JWT expiry is pre-filtered in the DB query.
- New constants in `worker-config.ts`: `WORKER_CHECK_INTERVAL_MS` (60 s), `SYNC_INTERVAL_MS` (30 min).

#### Re-authenticate All

- `useMonitoredAccounts` hook gains `reAuthAllInvalid()` — iterates through all accounts with `tokenStatus === "invalid"` and calls `reAuthAccount` for each.
- **Users page** (`UserManagementContent`) shows a "Re-auth All Invalid (N)" button when one or more accounts have an expired token.
- **Multi-account dashboard** (`PlayerStatusDashboard`) has a persistent "Re-authenticate All" button that checks each account's token status then triggers Keychain re-auth for any expired ones.

### Database Migration

- `prisma/migrations/20260430000000_add_jwt_token_fields/migration.sql` — adds `jwt_expires_at` and `last_worker_sync_at` columns to `spl_accounts`.

### Removed

- **CSV import feature removed from admin panel** — `PortfolioImport`, `InvestmentImport`, and `BattleImport` components and their corresponding Server Actions (`portfolio-import-action.ts`, `investment-import-action.ts`, `battle-import-action.ts`) have been deleted. Server Action body size limit removed (back to default) in `next.config.ts`.

### Fixed

- **Balance sync stuck in `pending` after re-auth** — `resetSyncStatesOnReAuth` was correctly marking `BALANCE_META` as `pending` but leaving its skip-gate timestamp (`lastRunAt`) intact. The worker would pick up the account, find no trigger (< 24 h since last run), skip all per-token syncs, and silently mark `BALANCE_META` completed — leaving the 11+ token rows stuck in `pending` indefinitely. Fixed by nulling `lastRunAt` on re-auth so the skip-gate opens immediately.

### Changed

- **`AccountSyncState` field split** — the overloaded `lastSyncedCreatedDate` field has been separated into two purpose-specific fields:
  - `lastSyncedCreatedDate` — data cursor only: the latest API `created_date` seen, used by per-token (`DEC`, `SPS`, etc.) and `UNCLAIMED` rows for incremental pagination. Never written by `BALANCE_META` or `PORTFOLIO`.
  - `lastRunAt` — operational timestamp only: wall-clock time of the last completed run, used by `BALANCE_META` (24-h skip-gate / claim-trigger) and `PORTFOLIO` (once-per-UTC-day gate).
  - Migration copies existing `lastSyncedCreatedDate` → `lastRunAt` for `BALANCE_META` and `PORTFOLIO` rows, then nulls `lastSyncedCreatedDate` on `BALANCE_META` rows.
- **Admin page — JWT Expiry column** — new "JWT Expiry" chip column added to the worker status account table:
  - Green: token expires in > `JWT_WARN_DAYS` (2) days, showing days remaining
  - Yellow: expires within 2 days, showing hours or days remaining
  - Red: no expiry stored, or already expired (shows "expired Xd ago")

---

## [v0.4.1] - 2026-04-24

### Changed

- **Worker splits account processing into two passes** — the cycle now runs two separate loops instead of one:
  1. **Token-dependent syncs** (`runTokenDependentSyncs`): balance history + battle history, only for accounts with a valid SPL token. Token verification still happens here; invalid tokens are marked and skipped.
  2. **Public syncs** (`runPublicSyncs`): leaderboard rankings + portfolio snapshots, for **all** monitored accounts regardless of token status. These endpoints are unauthenticated — accounts with an invalid or unknown token now continue to receive leaderboard and portfolio updates instead of being skipped entirely.
- Added `getDistinctMonitoredUsernames()` DB helper (`spl-accounts.ts`) that returns all monitored usernames without a token-status filter, used by the public sync pass.

### Fixed

- **Token invalidation no longer pollutes leaderboard/portfolio sync states** — when a token is detected as invalid, only the `BALANCE_META` sync state is marked `failed`. Previously all sync states were marked, causing leaderboard and portfolio states (which don't require a token) to show `{status: "completed", errorMessage: "Token invalidated"}` permanently, because `resetStaleSyncStates` skips `completed` rows and never cleared the stale message.
- **Re-authentication immediately clears the `BALANCE_META` error** — after a successful re-auth `clearBalanceMetaSyncError` resets `BALANCE_META` from `failed → pending` with `errorMessage: null`. Previously the error message lingered for up to 30 min until the next worker cycle called `resetStaleSyncStates`, causing a confusing mixed state (green token status, red sync status) in the UI.

---

## [v0.4.0] - 2026-04-23

### What's New

- **Unified card filter** — the three independent filter drawers (Dashboard, Battles, Card Stats) have been replaced by a single shared `UnifiedCardFilterDrawer` component. All pages now render the same filter UI from one source of truth, removing ~2 000 lines of duplicated drawer code.
- **Generic filter context factory** — a new `createFilterContext` utility generates a typed React context + provider from a set of defaults. All three filter contexts (`CardFilterContext`, `BattleFilterContext`, `CardStatsFilterContext`) are now thin wrappers produced by this factory, and each persists its state to `localStorage` automatically so filter selections survive page navigation.
- **Shared card-filter utilities** — `lib/shared/card-filter-utils.ts` centralises the Modern-edition preset, client-side `matchesFilter` logic, and a `clearAllFilterStorage` helper (called on logout to wipe all persisted filter state).
- **Hive Blog — action file split into services** — the single 900-line `hive-blog-actions.ts` file has been broken into focused service modules under `lib/backend/services/`: `hive-blog-earnings.ts`, `hive-blog-rewards.ts`, `hive-blog-tournaments.ts`, `hive-blog-markdown.ts`, and `hive-blog-icons.ts`. The action file now composes these services, making each concern independently readable and testable.

#### SeasonBalance earned/cost split

- **`SeasonBalance` model redesigned** — the single `amount` field (net sum, positive = earned, negative = spent) has been replaced by two separate fields: `earned` (sum of positive transaction amounts) and `cost` (sum of absolute negative transaction amounts). This preserves the breakdown for transaction types that have both positive and negative entries (e.g. `DEC market_purchase`), which was previously lost in the net sum.
- **Worker aggregation updated** — `aggregateItems()` in both `balance-history.ts` and `unclaimed-balance-history.ts` now splits amounts by sign into `earned`/`cost` instead of summing into a single `amount`. `incrementSeasonBalanceBatch()` increments the two fields independently.
- **Unclaimed delegation type keys cleaned up** — the `_to_<player>` suffix previously appended to the type key for delegation rows (e.g. `brawl_to_guildname`) has been removed. All delegations now aggregate into `cost` on the base type (`brawl`). The delegation target is no longer tracked.
- **Hive Blog earnings table fixed** — `buildEarningsSectionLines()` now merges earned and cost by `(token, label)` before rendering, so transaction types with both positive and negative amounts (e.g. `DEC market (buy/sell)`) appear as a single row with both columns filled instead of two separate rows.
- **DB migration** (`20260421000000_season_balance_earned_cost`) — adds `earned` and `cost` columns, drops `amount`, deletes all existing `season_balances` rows (data was invalid without the split), and resets balance/unclaimed `AccountSyncState` cursors to force a full worker re-sync. Runs automatically on `docker compose up` via `prisma migrate deploy`.

### Fixed

- Fix link to jackpot-prized-chests

---

## [v0.3.1] - 2026-04-19

### Fixed

- **survival_leaderboard_prizes** and **survival_bracket_rewards** part of spill over for glint (claimed in new season but are actual part of the previous one).. Manually fixed production DB for it.

## [v0.3.0] - 2026-04-18

### What's New

- **Card Stats page** — new section at `/card-stats` with three tabs:
  - **Distribution** — two charts: _Cards by Edition & Rarity_ and _Burned by Edition & Rarity_. Use the foil filter to show specific foil variants.
  - **Burned BCX** — detailed burned BCX analysis per edition and rarity with pivot table view.
  - **CP Analysis** — Collection Power breakdown by edition, rarity, and all five foil variants.
  - All tabs share a filter drawer: edition set, rarity, element, card type, and foil.
- **Foil filter redesigned** — the foil filter now covers all five foil variants with styled icon chips: Regular (gray card icon), Gold (gold card icon), GV / Gold Arcane (gold), Black (black card icon), BV / Black Arcane (black). Previously gold arcane was grouped with gold and black arcane with black; they are now separate filter options.
- **Foil filter added to Battles** — the battle filter drawer now includes a foil section (Regular / Gold) to filter card battle statistics by foil.
- **CP Analysis foil data** — all five foil variants (Regular, Gold, Gold Arcane GV, Black, Black Arcane BV) now appear individually in the _CP by Edition & Foil_ chart. Previously Gold Arcane was grouped under Gold and Black Arcane under Black; the underlying CP values were always correct.
- **Hive Blog — unclaimed season reward warning** — after generating a post, accounts that have no GLINT `season_rewards` entry in the database for the previous season now show a warning: _"Cannot find season rewards (Glint) for season X"_. This covers both the case where rewards haven't been claimed in Splinterlands yet and the case where the background worker hasn't picked them up yet.
- **Hive Blog — checkmark account selector** — the Accounts dropdown on the Hive Blog Generator now shows a checkbox next to each account, matching the style used on the Portfolio page.
- **Season Overview — hide current season** — a _Hide current season_ checkbox next to the account selector removes the in-progress season from all three tabs (Leaderboard, Earnings, Token Detail), preventing partial data from distorting charts.

### Fixed

- **Battle foil filter now works** — selecting a foil in the battle filter drawer now actually filters results. Previously the foil selection was stored in state but never passed to the database query, so all foils were always returned. Filtering now happens at the DB level before grouping.
- **Battle grouping split into two controls** — the single "Group card levels / foils" switch is replaced by two independent switches: _Group card levels_ and _Group card foils_. Previously ungrouped mode still silently merged foil variants because foil was not part of the grouping key; each flag now independently controls whether levels and foils are consolidated.
- **Dashboard collection foil filter now works** — selecting a foil on the collection page previously caused all cards to disappear. The `filterCard()` utility was checking foil but was never called with a foil value, so every card failed when a foil filter was active. Foil filtering is now handled separately at the card-group level where the foil information is actually available.
- **Battle foil tracking** — `PlayerBattleCard` and `OpponentBattleCard` now store a numeric `foil` field (0=Regular, 1=Gold, 2=Gold Arcane, 3=Black, 4=Black Arcane). Previously only a `gold: boolean` flag was recorded, making it impossible to distinguish Gold Arcane, Black, and Black Arcane foil types. A migration backfills existing rows: `gold=false` → `foil=0`, `gold=true` → `foil=1` (arcane/black information for older rows is lost). New imports from CSVs that include a `foil` column will record the precise foil; CSVs without a `foil` column fall back to the `gold` boolean. Battle stat filtering now uses the numeric foil directly.
- **Player Dashboard back button** — the Home button on `/multi-dashboard/collection` now navigates back to `/multi-dashboard` instead of the app root.
- **Database migration race condition** — `app` and `worker` both ran `prisma migrate deploy` simultaneously on startup, racing for PostgreSQL's advisory lock. If the lock wait timed out the `app` container failed without a restart policy, leaving it dead. A dedicated `migrate` init service now runs migrations exactly once before either service starts (`service_completed_successfully` dependency). Both entrypoint scripts no longer run migrations themselves.

---

## [v0.2.2] - 2026-04-13

### Updates

- Updated docker base image version + CI action versions.
- Updated versions prisma to 7.7.0

### Fixed

- **Top bar alert clears after re-auth** — the invalid-token warning icon in the top bar now disappears immediately when a monitored account is successfully re-authenticated on the Users page. Previously it only refreshed on the next page load. Fixed by adding a `reAuthVersion` counter to `AuthContext` that `useReAuth` bumps on success; `InvalidTokenAlert` re-fetches whenever the counter changes.

---

## [v0.2.1] - 2026-04-12

### What's New

- **Admin log search** — added a debounced search bar to the Application Logs section.
- **Configurable User-Agent** — the User-Agent sent to the Splinterlands API is now controlled by the `SPL_USER_AGENT` env var. The fallback is the generic `spl-stats-instance/1.0` so self-hosters who forget to set it no longer have their traffic attributed to spl-stats.com. Set `SPL_USER_AGENT` in your `.env` to identify your own instance.

### Fixed

- **Worker sync state stuck on "pending"** — after `resetStaleSyncStates()` resets an interrupted sync back to "pending", subsequent runs that had nothing new to do would leave it there indefinitely. Two cases fixed:
  - **Leaderboard**: when `buildSeasonsToProcess` returns nothing (all seasons already processed), the sync state is now explicitly marked "completed" instead of being skipped.
  - **Portfolio**: when the daily check finds the portfolio was already synced today, the sync state is now explicitly marked "completed" instead of just returning early.

---

## [v0.2.0] - 2026-04-10

### What's New

- **Balance sync optimisation** — the worker no longer re-fetches all 11 token types every 30 minutes for accounts that are already up to date. Syncs now only run when a trigger fires: first sync (always), season rollover (new completed season detected), daily refresh (24 h since last run), or claim detection (a `league_season` reward was claimed after the last sync, catching GLINT/token spillover). A single lightweight API call is made for the claim check; everything else is a free in-memory comparison. The first-time scan behaviour is unchanged.
- Improve Retry logging
- Improve worker sync (validate spl token before starting)
- **SPL Metrics page** — game-wide metrics dashboard with four chart tabs: Battle Metrics, Card Market, User Metrics, and Transactions. Includes a period selector (7 days → All time) and a join-date overlay: enable "Show join dates" to see your monitored accounts' join dates as vertical lines on every chart. Additional accounts can be added as chips and removed at any time.

#### Fixed

- GitHub release workflow: changelog section was rendered as literal

---

## [v0.1.0] - 2026-04-09

### What's New

- Initial release
- Docker setup with release notes
- Multi-account dashboard site migrated
- Jackpot prizes site migrated
- Portfolio tracking
- Hive Keychain authentication with HMAC-signed session cookies
- AES-256-GCM encrypted SPL token storage per account
- Season balance collection worker (SPS, VOUCHER, Credits, DEC, etc.)
- Leaderboard sync (Foundation / Wild / Modern)
- Admin page with worker status, DB size, and log viewer
- Battle Statistics
- Battle import, portfolio import, and investment import tools
- Three UI themes: Light, Dark, High-Contrast
- Persistent left sidebar navigation (desktop) + mobile drawer
