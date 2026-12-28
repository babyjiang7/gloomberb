**What happened**

I injected a synthetic CNY quote of 777.77 for Tencent’s HKD counter, `0700:HKEX`. Watchlist displayed **777.77 HKD**. Quote Monitor and the research overview showed **CN¥777.77** for that same code. The portfolio correctly withheld the price and valuation. The reverse case reproduced on the RMB counter.

| Listing | Injected quote | Watchlist Last / CCY | Quote Monitor and overview Last | Position mark |
| --- | --- | --- | --- | --- |
| `0700:HKEX` | CNY 777.77 | 777.77 HKD | CN¥777.77 | — |
| `80700:HKEX` | HKD 777.77 | 777.77 CNY | HK$777.77 | — |

I’d expect the price and currency to agree across these views. When a quote conflicts with a known counter, could the UI withhold the price or flag the conflict explicitly? The current display makes the same number look like a valid price in two currencies.

**Steps to reproduce**

1. In a disposable profile, add one manual equity holding to both the portfolio and watchlist. Use `0700:HKEX`, exchange HKEX, 37 shares at HKD 1. Omit the listing-level `metadata.currency` and keep HKD on the lot.
2. Set the replay clock to December 28, 2026 at 11:00 Hong Kong time, within the bundled directory’s validity window. Return a quote for the same code, venue and instrument type with currency CNY and price 777.77.
3. Compare Watchlist, Portfolio, Quote Monitor and the Last and Positions sections of the research overview. Open each view directly.
4. Repeat with `80700:HKEX`, a CNY lot and an HKD quote. As controls, use HKD 359 for 0700 and CNY 305 for 80700. Both controls display the expected price and currency.

**Version and platform**

Gloomberb 0.21.9, [commit 59ecbd139](https://github.com/gloom-sh/gloomberb/commit/59ecbd1394cd162faeeff2fa157084b4e8791822), local web build, English UI, Chromium headless shell 155.0.8059.39 at 1280 × 800, macOS 27.3.1 arm64, Bun 1.4.4.

**Anything else**

The fixture deliberately swaps the quote currency to test the client’s handling of inconsistent data. I have no evidence of a live feed returning these inputs. The saved rows matched their initial contents in all 16 captures.

One place to check is [rowQuote](https://github.com/gloom-sh/gloomberb/blob/59ecbd1394cd162faeeff2fa157084b4e8791822/src/portfolio/column-values.ts#L445-L448). The watchlist can use the incoming quote directly while a portfolio row goes through the listing checks. This reproduces without opening a card or resolving an alias.
