// Run with Bun from the root of a prepared Gloomberb checkout.
// Only in-memory repositories and a synthetic CSV are used.
import assert from "node:assert/strict";
const src = process.cwd() + "/src/";
const { AppPersistence } = await import(src + "data/app-persistence.ts");
const { TickerRepository } = await import(src + "data/ticker-repository.ts");
const { JsonTickerRepository } = await import(src + "data/json-ticker-repository.ts");
const { exportedListingSymbol } = await import(src + "portfolio/listed-symbol.ts");
const { parsePositionsFile } = await import(src + "portfolio/positions-import/parse.ts");
const { buildPositionsImportPlan } = await import(src + "portfolio/positions-import/plan.ts");
const { listingGroupKey } = await import(src + "portfolio/positions-import/row-match.ts");

function holding(ticker: string, shares: number) {
  return { metadata: {
    ticker, name: "Sample equity", exchange: "SSE", currency: "CNY", assetCategory: "EQUITY",
    watchlists: shares === 37 ? ["watchlist"] : [], portfolios: ["main"],
    positions: [{ portfolio: "main", broker: "manual", shares, avgCost: 12, currency: "CNY" }],
    custom: {}, tags: [], broker_contracts: [],
  } };
}

const records = [holding("600519:SSE", 37), holding("600519:XSHG", 83)];
const db = new AppPersistence(":memory:");
try {
  for (const { metadata } of records) db.tickers.save(metadata.ticker, metadata);
  const stores = [
    ["SQLite", new TickerRepository(db.tickers)],
    ["JSON", new JsonTickerRepository(undefined, records)],
  ];
  for (const [storage, repo] of stores) {
    const before = await repo.loadAllTickers("snapshot");
    assert.equal(before.length, 2);
    const selected = before.find(row => row.metadata.ticker === "600519:SSE");
    const csv = "Symbol,Shares,Cost Basis\n600519,50,600\n";
    const file = parsePositionsFile(csv, new Date("2026-01-01T00:00:00Z"));
    const plan = buildPositionsImportPlan({
      file, resolutions: new Map([["600519", { ticker: selected }]]),
      portfolio: { id: "main", name: "Main", currency: "CNY" },
      holdings: before, savedTickers: before, mode: "merge",
    });
    const keys = before.map(({ metadata: m }) => ({
      stored: m.ticker, exported: exportedListingSymbol(m.ticker, m.exchange, m.assetCategory),
      shares: m.positions[0].shares, watchlists: m.watchlists,
    }));
    assert.equal(listingGroupKey(before[0]), listingGroupKey(before[1]));
    assert.ok(keys.every(k => k.exported === "600519:SSE"));
    assert.equal(plan.rows.length, 0);
    assert.match(plan.skipped[0].reason, /Multiple holdings/);
    assert.deepEqual(await repo.loadAllTickers("snapshot"), before);
    console.log(JSON.stringify({ storage, keys, plannedRows: plan.rows.length, skipped: plan.skipped }));
  }
} finally {
  db.close();
}
