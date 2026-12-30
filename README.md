# Confirmation overlapping a regular quote request

The probes use Bun 1.4.4 on macOS, local SQLite, Gloomberb's real cloud provider and router, and the built-in test transport. No credentials or external quotes are needed. Use a clean disposable checkout at 3104388c125dad0453ceed3d23cab95a3d66066a with dependencies installed and desktop:sync complete. Set EVIDENCE to an absolute writable copy of this folder. Run from the checkout root with a new temporary directory each time.

```sh
export GLOOMBERB_NO_TELEMETRY=1 DO_NOT_TRACK=1
export GLOOMBERB_HOME="$(mktemp -d)/profile"
bun "$EVIDENCE/overlap.ts" local-verification
bun "$EVIDENCE/write.ts" local-persistence
```

The original runs also used macOS sandbox-exec to deny external networking. Preview prices are synthetic markers. The pending response is released after 250 ms. In a slow environment check the recorded phase sequence before interpreting a result. Each new confirmation GET would receive 503. A joined read never sends that request. A terminal failure may involve multiple requests due to retries.

- overlap.json covers the watchlist and portfolio verification helper and the HKEX counter resolver. Confirmation 123 indicates a joined read. The counter resolver returns a boolean here. A separate retry checks recovery.
- persist.json and repeat.json capture two independent runs of write.ts. The script calls addSymbol with a watchlist mutation, closes the temporary database, then reads the stored row from a newly opened connection. The counter case uses the same watchlist destination. No portfolio position was written.
- latest.json repeats the persistence probe at 93dc164ad57f2db8f42f7cefeeaf966400ebf68c.
- no-share.json is a diagnostic control at 3104388c1. In a separate export, change only the single-quote request in src/api-client/data.ts, inside getCloudQuote, from this.request<CloudMarketResponse<CloudQuotePayload>>(path) to this.request<CloudMarketResponse<CloudQuotePayload>>(path, { cache: "no-store" }). Run write.ts with a fresh profile. This broad override isolates the cause. A production change should be scoped to verification reads.

Run python3 verify.py to check the archived results. The script checks the observed behavior, including the reported problem. It does not access a service.
