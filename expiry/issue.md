**What happened**

In an offline replay, moving the clock across the bundled HKEX counter directory’s 90-day cutoff changed a position from unpriced to valued using the opposite currency. The quote, stored holding and FX rates were identical on both sides of the cutoff.

For `0700:HKEX` I saved 37 shares at HKD 1 and omitted the listing-level currency. I supplied a CNY 777.77 quote for the same symbol and venue. Here is what the research overview’s Positions table showed with the December 17, 2026 directory held fixed.

| Simulated Hong Kong time | Mark | Value | P&L |
| --- | ---: | ---: | ---: |
| March 16, 2027, 11:00 | — | — | — |
| March 17, 2027, 11:00 | CN¥777.77 | HK$32,230.79 | +HK$32,193.79 |

The portfolio total changed too. The reverse case reproduced with `80700:HKEX` and an HKD quote. An explicit matching listing currency on the saved record prevented both mismatches.

**Steps to reproduce**

1. Use the pinned revision below with its original `hk-counter-pairs.json`. In a disposable profile, create the manual HKEX equity holding above. Keep the lot currency and leave `metadata.currency` absent or blank.
2. Inject the synthetic quote above. Use USD-per-unit fixture rates of 0.125 for HKD and 0.14 for CNY.
3. Load Portfolio and the research overview at each simulated time. Compare the position mark, value and P&L. Repeat with the listing currency set to HKD.
4. For a narrower check, call `portfolioQuote` with the same record and quote immediately before and at March 17, 2027, 00:00 UTC+08:00.

**Version and platform**

Gloomberb 0.21.9, [commit 59ecbd139](https://github.com/gloom-sh/gloomberb/commit/59ecbd1394cd162faeeff2fa157084b4e8791822), local web build, English UI, Chromium headless shell 155.0.8059.39 at 1280 × 800, macOS 27.3.1 arm64, Bun 1.4.4.

**Anything else**

The [90-day limit](https://github.com/gloom-sh/gloomberb/blob/59ecbd1394cd162faeeff2fa157084b4e8791822/src/portfolio/valuation-quote.ts#L28-L32) accounts for withdrawn counters and reused codes. Once the [directory check expires](https://github.com/gloom-sh/gloomberb/blob/59ecbd1394cd162faeeff2fa157084b4e8791822/src/portfolio/valuation-quote.ts#L50-L56), could the client require fresh listing evidence before valuing an ambiguous holding, or leave it unpriced until the user confirms the listing currency? A lot’s cost currency can legitimately differ from its trading currency.

Across all 24 pairs, one millisecond before expiry the function rejected all 144 swapped-currency cases. At expiry it accepted the 96 cases with blank or absent listing currency and rejected the 48 with an explicit currency. All 144 correctly denominated controls passed at both times.

These are synthetic inputs and simulated dates with the same directory. Updating the directory changes the cutoff. I have no evidence of a live quote mismatch.
