# China Mobile A-share dividend dates · follow-up to gloom-sh/gloomberb #3436

The two Shanghai distributions below have the expected amount and ex-date. Each DVD row contains explicit null record and payment dates. Each corresponding events and service row omits both keys.

| Listing | Ex-date | Record date | Payment date | Role |
|---|---|---|---|---|
| 600941.SS | 2026-06-05 | 2026-06-04 | 2026-06-05 | A-share final |
| 600941.SS | 2026-09-30 | 2026-09-29 | 2026-09-30 | A-share interim |
| 0941.HK | 2026-06-05 | 2026-06-11 | 2026-06-24 | Hong Kong final |
| 0941.HK | 2026-08-25 | 2026-08-31 | 2026-09-30 | Hong Kong interim |
| 601398.SS | 2026-10-21 | 2026-10-20 | 2026-10-21 | Shanghai control |
| 300750.SZ | 2026-08-10 | 2026-08-07 | 2026-08-10 | Shenzhen control |

The two markets share the June ex-date but have different payment dates. For the interim distribution they share the September payment date but have different ex-dates and record dates. The HKEX form linked from the Shanghai interim row reports dates for the Hong Kong register. The evidence does not establish why the Shanghai dates are missing.

## Reproduce

Run in a configured checkout on macOS arm64 with Bun 1.4.4. The recorded tests used v0.21.3 and main, identified by full commit in captures.json. Each command used a separate temporary signed-out profile with telemetry disabled. For comparisons, substitute the other three symbols in the table.

```sh
gloom fn DVD 600941.SS --json --refresh
gloom events 600941.SS --json --refresh
```

Match by exDate. Read data.sections[].rows[] in DVD and data.dividends[] in events. DVD date strings for the controls use midnight UTC. Compare the first ten characters without converting to another time zone.

## Offline review

Run `python3 verify.py` and `shasum -a 256 -c SHA256SUMS` from this directory. The verifier confirms the captured failure pattern and positive controls. A live fix will require fresh captures.

- captures.json contains the selected dividend rows from 16 CLI runs, arguments, completion timestamps (UTC+08) and source revisions. The source commands used the Bun CLI entry point.
- service-*.json contain selected data.dividends rows from two additional refreshed events calls on main. A local fetch observer cloned the successful response before client formatting. Timestamps are UTC. The symbol was added from the command. No headers or credentials are included.
- notices.json lists the six issuer PDFs, dates transcribed from them, one-based page numbers and SHA-256 digests. All six PDFs were downloaded again on 2026-12-18 and checked against the earlier audit. The offline verifier checks the transcribed data. Source PDFs can be reviewed independently via the listed URLs.

All observations are from December 18, 2026. This is a targeted follow-up to the earlier sample.
