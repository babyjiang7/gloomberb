# Watchlist confirmation replay

Run python3 verify.py in this directory to check the supplied evidence. It asserts the observed behavior at 84172cd229b2151b0fd484e634b9efbd45606ec5. An assertion changing after a fix calls for review.

The 53 scenarios include 24 unmodified Web runs, 12 traced runs, 12 quote fallback controls and 5 search cache controls. Each results.json is reduced to stage names, diagnostic events and the synthetic 600519 row. The captured requests.json files contain the replay requests and responses for the target. The original full records were compared before reduction.

- bundle-480 and bundle-1280 use the unmodified application.
- trace-480 records the source price seen by the router and verification. Preview = 111, fresh response = 222. Inspect the first two verify events before reload.
- strict-480 aborts on a failed quote refresh for this fixture. The five fallback cases stop adding the stock.
- renew-480 additionally clears the targeted search cache. In wrongSearch, the service is now queried and returns a different venue. Only valid succeeds.

The offline fixture emits HTTP 503 for a replay miss. The http503 case supplies an explicit error. The staleQuote case uses a current replay timestamp and a stale flag. The normalized quote was accepted at 222. This case is excluded from the count of preview fallbacks. The correct-venue quote in wrongSearch stays valid. Check requests.json before interpreting the search result.

## Reproduction

Use a disposable checkout at the commit above with the project dependencies, desktop SDK and Chromium replay cache available. Set EVIDENCE_DIR to the absolute path of this extracted directory. Run from the checkout root. Use a fresh scratch directory for each rerun.

```sh
export GLOOMBERB_NO_TELEMETRY=1 DO_NOT_TRACK=1
export W="$PWD"
export OUT="$(mktemp -d)"
export GLOOMBERB_HOME="$OUT/profile"
bun scripts/build-web.ts --out bundle
MODE=bundle WIDTH=480 bun "$EVIDENCE_DIR/audit.ts"
MODE=bundle WIDTH=1280 bun "$EVIDENCE_DIR/audit.ts"
```

The diagnostic builder temporarily edits two or three files in the disposable checkout and restores them after building. Use it only on a clean export. For each of trace, strict and renew, set MODE to that name, run python3 "$EVIDENCE_DIR/diagnostic.py" "$MODE", then run MODE="$MODE" WIDTH=480 bun "$EVIDENCE_DIR/audit.ts". Profiles are specific to each build and width. The test uses the app's local replay server. The original capture restricted network access to loopback.

To verify a fresh full run, copy verify.py to the new output directory and run it there. No credentials or real portfolios are required.
