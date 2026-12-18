# A local tag edit can make collection sync count a migrated purchase twice

The tag-edit case accepts 15 shares but drops the migration record during the first sync. The second sync counts the same five shares again. The unchanged control keeps the record and finishes at 15. A receipt is one fingerprint in the destination row's mergedLots entry for the old symbol.

## Run

Use the Gloomberb v0.21.3 source at b77e5da3710620b21af1489ca06e0e79027e550b. Observed on macOS 27.3 arm64 with Bun 1.4.4+38afee6c8 on 2026-12-18 (UTC+08). Use a configured checkout, with dependencies installed and `bun run desktop:sync` completed. Extract this archive outside the checkout. From the repository root run:

```sh
bun /path/to/collection-sync-double-count/repro.ts
bun /path/to/collection-sync-double-count/repro.ts --check
```

The first invocation prints a JSON trace. The second also checks that each final quantity is 15. On the affected revision it prints the trace before failing the quantity assertion. A fixed build should exit successfully. Compare the lots and migration records as well as the totals.

## Fixture

Only the core.collections contributor is registered. The transport simulates another client, serializes snapshots through JSON and validates the base revision. It does not contact a production account. The controller and SQLite stores come from the checkout. The test sets GLOOMBERB_HOME to a new temporary directory, disables telemetry, blocks fetch and removes the directory on exit.

The inputs are synthetic manual lots in a single portfolio. Each scenario starts with a separate database. Both HKEX and SSE are exercised. The alias is the historical symbol spelling, and the destination is the venue-qualified ticker.

## Files

- `repro.ts` runs the isolated scenario and control.
- `observed.json` is the full trace from the affected source. `pushes` contains every proposed upload, including rejected attempts. `rounds` shows the input and resulting local and simulated peer states. `disk` is read after reopening SQLite.
- `verify.py` checks the recorded observations offline with Python 3. Run it with `python3 verify.py` inside the extracted directory. Its success confirms the recorded failure and control, not a fix.
- `SHA256SUMS` covers all four files. Run `shasum -a 256 -c SHA256SUMS` in the same directory to check integrity.
