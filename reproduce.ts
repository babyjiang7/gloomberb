// Run with Bun from the root of a Gloom source checkout.
import assert from "node:assert/strict";

const src = process.cwd() + "/src/";
const { JsonTickerRepository } = await import(src + "data/json-ticker-repository");
const { createTestDataProvider } = await import(src + "test-support/data-provider");
const { resolveTickerInput } = await import(src + "components/command-bar/workflow/tickers");
const { createInitialState } = await import(src + "state/app/context");
const { createDefaultConfig } = await import(src + "types/config");

const samples = [
  ["600519:SSE", "600519:XSHG", "CNY", "EQUITY"],
  ["002273:SZSE", "002273:XSHE", "CNY", "EQUITY"],
  ["510300:SSE", "510300:XSHG", "CNY", "ETF"],
  ["159919:SZSE", "159919:XSHE", "CNY", "ETF"],
  ["0700:HKEX", "0700:XHKG", "HKD", "EQUITY"],
  ["80700:HKEX", "80700:XHKG", "CNY", "EQUITY"],
] as const;

const results = [];
for (const [query, micKey, currency, assetCategory] of samples) {
  for (const saved of [query, micKey]) {
    const tickerRepository = new JsonTickerRepository();
    const state = createInitialState(createDefaultConfig(":memory:"));
    const row = await tickerRepository.createTicker({
      ticker: saved, exchange: query.split(":")[1], currency, assetCategory,
      name: "Sample " + query, portfolios: ["main"], watchlists: ["watchlist"],
      positions: [{ portfolio: "main", shares: 10, avgCost: 1, currency }],
      tags: [], custom: {},
    });
    state.tickers.set(saved, row);
    const before = structuredClone((await tickerRepository.loadTicker(saved)).metadata);
    const deps = {
      tickerRepository,
      dataProvider: createTestDataProvider(),
      getState: () => state,
      dispatch(action: { type: string; ticker: typeof row }) {
        if (action.type === "UPDATE_TICKER") {
          state.tickers.set(action.ticker.metadata.ticker, action.ticker);
        }
      },
      pluginRegistry: { events: { emit() {} } },
    };
    const runs = [];
    for (let pass = 0; pass < 2; pass++) {
      const target = await resolveTickerInput(query, null, null, deps, { preserveListingKey: true });
      assert.ok(target);
      const rows = await tickerRepository.loadAllTickers();
      assert.deepEqual((await tickerRepository.loadTicker(saved)).metadata, before);
      runs.push({
        target: target.symbol, targetPositions: target.ticker.metadata.positions.length,
        keys: rows.map((r: typeof row) => r.metadata.ticker).sort(),
      });
    }
    results.push({ saved, query, runs });
  }
}
console.log(JSON.stringify(results, null, 2));
