# Inspecting duplicate listing keys — evidence for maintainers

Tested on macOS with Bun 1.4.4 and Gloomberb [0ebe93914](https://github.com/gloom-sh/gloomberb/commit/0ebe93914a5043ce2c806f62531322bc2156c1ea), December 28, 2026. All securities, lots and memberships below were seeded in isolated local fixtures. Counts describe deliberately constructed scenarios.

## 1. A skipped import gives the user no way to compare the two rows

From a prepared checkout of the revision above, run `bun /path/to/reproduce.ts`. The script creates two in-memory repositories, resolves a synthetic input row locally, calls the portfolio import planner, and compares the repository snapshots before and after. It uses no account or network data.

| Repository | Stored keys | Shares by key | Export helper output | Planned updates | Skipped |
| --- | --- | --- | --- | ---: | ---: |
| SQLite | 600519:SSE, 600519:XSHG | 37, 83 | 600519:SSE for both | 0 | 1 |
| Browser JSON | 600519:SSE, 600519:XSHG | 37, 83 | 600519:SSE for both | 0 | 1 |

Both trials reported `Multiple holdings match 600519 on SSE. Resolve the duplicate listings before importing.` Both snapshots were unchanged. The experiment calls the existing export symbol helper and import planner. It stops before applying an import.

See [reproduce.ts](reproduce.ts) and [planner-results.json](planner-results.json). Relevant source functions are `listingGroupKey` in src/portfolio/positions-import/row-match.ts, `buildPositionsImportPlan` in src/portfolio/positions-import/plan.ts and `exportedListingSymbol` in src/portfolio/listed-symbol.ts.

## 2. An empty row may be referenced by the workspace

In a fresh offline Chromium profile, populate an eight-card Quote Monitor board and nine synthetic records. Give one listing a position of 37 shares and watchlist membership. Configure the corresponding card with the other venue spelling. Double-click that card, wait for research to open, then reload. Compare all saved rows and the pane bindings. In the control with both spellings already present, give the exact row 83 shares and no watchlist membership.

The attached [browser observations](browser-results.csv) cover 688825, 002273, 510300, 0700 and 80700. For each listing, the card used each spelling in turn.

- In all ten single-record cases, the number of records went from nine to ten. The newly added row had no positions or watchlist membership. Both the Quote Monitor list and the opened research pane referenced that key.
- In all ten two-record controls, the exact key opened, the two lots stayed separate and the record count remained ten. Original metadata matched the pre-open snapshot in all twenty cases.

The HKD and RMB counters of Tencent have different stock codes and must stay separate even if they share an ISIN. Likewise, a broker-managed row or a row with conflicting currency or instrument type needs separate handling.

## 3. Boundaries for a diagnostic

A missing position says little about references in saved layouts, watchlist groups, target weights, formulas and plugin state. Show the two stored keys, their known references and the extent of the scan. Preserve lot boundaries, currencies, acquisition FX, notes and sync receipts. An incomplete scan should be visible to the user. Keep editing, combining lots and deleting records outside this first proposal.
