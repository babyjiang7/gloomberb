# HKEX quote display across four views

## Reading the 16 captures

Use the same code and date in each image. The CNY marker quote appears as 777.77 with an HKD label in the [0700 watchlist](results/watch-0700-2026-12-28-absent-swapped.png), as CN¥777.77 in [Quote Monitor](results/qq-0700-2026-12-28-absent-swapped.png), and as CN¥777.77 with an empty Mark in [Overview](results/t-0700-2026-12-28-absent-swapped.png). Compare the [unpriced portfolio](results/book-0700-2026-12-28-absent-swapped.png). For the opposite direction, start with the [80700 watchlist](results/watch-80700-2026-12-28-absent-swapped.png).

The marker price is unique to the swapped-currency fixture. The same-symbol controls use 359 HKD and 305 CNY. Both symbols have a manual lot with its own cost currency. The listing currency is absent. All four panes were opened directly with the same stored key. The clock is fixed within the active directory window.

## Replaying the browser cases

Use a prepared local clone containing commit `59ecbd1394cd162faeeff2fa157084b4e8791822` with its matching dependencies, Bun 1.4.4, Python 3, Git, tar, the synced desktop SDK and the project's Chromium headless shell. The captures used macOS arm64. Set PANE_CHROME_CACHE to an existing browser cache for an offline run. From the checkout root, choose a fresh output path.

```sh
python3 /path/to/repro/replay.py /tmp/hk-display-run
```

The runner exports the pinned Git revision to a temporary directory, links the prepared dependencies, injects [a synthetic data provider](repro/provider.ts) into the market data coordinator there and builds the web client. Each case seeds an isolated browser profile with one manual holding. The script checks the clock and compares stored rows to the seed after rendering. All positions, quotes and FX rates in this package are synthetic.

[Browser results](browser.csv) summarize the captures. The [results](results) directory includes each rendered page's text and saved row, plus screenshots for swapped-currency cases with absent metadata. In the CSV, watch is Watchlist, book is Portfolio, qq is Quote Monitor and t is the research overview. Empty cells indicate fields outside the comparison for that view. A dash records the UI's unavailable value. Dates in file names use Hong Kong time. JSON timestamps use UTC.

Run `shasum -a 256 -c SHA256SUMS` from the extracted directory to verify the evidence files.
