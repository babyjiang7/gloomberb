# HKEX valuation at the counter directory cutoff

## Reading the 48 captures

Compare the [March 16 position](results/t-0700-2027-03-16-absent-swapped.png) and [March 17 position](results/t-0700-2027-03-17-absent-swapped.png). Read Mark and Value in the Positions table separately from Last at the top. The quote stays at CN¥777.77. The portfolio total also changes from unavailable to HK$32,231 (rounded). For the other counter see [80700 on March 17](results/t-80700-2027-03-17-absent-swapped.png).

Synthetic FX rates are USD per unit. For 0700 the calculation is 37 × 777.77 × 0.14 / 0.125 = HK$32,230.79 rounded. For 80700 the reverse calculation gives CN¥25,694.19. The two samples have 37 units of cost in the local currency. Both displayed changes in value are reproducible with the same synthetic inputs on the two dates.

## Function-level test

Run from the pinned checkout with dependencies prepared. The script uses the project's portfolioQuote function and restores Date.now on exit.

```sh
bun /path/to/repro/boundary.ts > observed.csv
diff -u /path/to/boundary.csv observed.csv
```

[boundary.csv](boundary.csv) contains 1,440 calls. Each time point tests 48 codes, three listing-currency states and two quote currencies. Import the code column as text to retain leading zeros.

| Simulated time in Hong Kong | Correct accepted / 144 | Swapped accepted / 144 |
| --- | ---: | ---: |
| 2026-12-16 23:59:59.999 | 144 | 96 |
| 2026-12-17 00:00:00.000 | 144 | 0 |
| 2026-12-28 11:00:00.000 | 144 | 0 |
| 2027-03-16 23:59:59.999 | 144 | 0 |
| 2027-03-17 00:00:00.000 | 144 | 96 |

The same price is used for both currency inputs in the function test. This isolates the acceptance decision. The 96 accepted conflicts comprise 48 blank and 48 absent listing currencies. All 48 explicitly specified listing currencies rejected the conflicting input at every time point.

## Replaying the browser cases

Use a prepared local clone containing commit `59ecbd1394cd162faeeff2fa157084b4e8791822` with its matching dependencies, Bun 1.4.4, Python 3, Git, tar, the synced desktop SDK and the project's Chromium headless shell. The captures used macOS arm64. Set PANE_CHROME_CACHE to an existing browser cache for an offline run. From the checkout root, choose a fresh output path.

```sh
python3 /path/to/repro/replay.py /tmp/hk-expiry-run
```

The runner exports the pinned Git revision to a temporary directory, links the prepared dependencies, injects [a synthetic data provider](repro/provider.ts) into the market data coordinator there and builds the web client. Each case seeds an isolated browser profile with one manual holding. The script checks the clock and compares stored rows to the seed after rendering. All positions, quotes and FX rates in this package are synthetic.

[Browser results](browser.csv) summarize the captures. The [results](results) directory includes each rendered page's text and saved row, plus screenshots for swapped-currency cases with absent metadata. In the CSV, watch is Watchlist, book is Portfolio, qq is Quote Monitor and t is the research overview. Empty cells indicate fields outside the comparison for that view. A dash records the UI's unavailable value. Dates in file names use Hong Kong time. JSON timestamps use UTC.

Run `shasum -a 256 -c SHA256SUMS` from the extracted directory to verify the evidence files.
