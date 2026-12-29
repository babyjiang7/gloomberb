// Run from the root of a Gloom checkout with Bun.
const src = process.cwd() + "/src/";
const { JsonTickerRepository } = await import(src + "data/json-ticker-repository");
const { createTestDataProvider } = await import(src + "test-support/data-provider");
const { createDefaultConfig } = await import(src + "types/config");
const { createInitialState } = await import(src + "state/app/context");
const { tickerDetailModule } = await import(src + "plugins/builtin/equities/ticker-detail");
const { createPaneTemplateOrThrow } = await import(src + "components/command-bar/workflow/ops");
const { resolveTickerListInput } = await import(src + "components/command-bar/workflow/tickers");

const symbol = "600519:SSE";
const results = [];
for (const code of ["HP", "FA", "QQ", "invalid-list"]) {
  const tickerRepository = new JsonTickerRepository();
  const ticker = await tickerRepository.createTicker({
    ticker: symbol, name: "Sample", assetCategory: "EQUITY", exchange: "SSE", currency: "CNY",
    positions: [{ portfolio: "main", shares: 10, avgCost: 1, currency: "CNY" }],
    portfolios: ["main"], watchlists: ["watchlist"], custom: {}, tags: [],
  });
  const state = createInitialState(createDefaultConfig(":memory:"));
  state.tickers.set(symbol, ticker);
  const template = tickerDetailModule.paneTemplates.find(
    item => item.shortcut?.prefix === (code === "invalid-list" ? "QQ" : code)
  );
  const actions = [];
  const deps = {
    getState: () => state,
    tickerRepository,
    dataProvider: createTestDataProvider(),
    pluginRegistry: {
      paneTemplates: new Map([[template.id, template]]),
      panes: new Map([[template.paneId, { id: template.paneId }]]),
      getPaneTemplatePluginId: () => undefined,
      getDisabledPaneTemplateOwner: () => null,
      events: { emit: (event, payload) => actions.push({ event, symbol: payload.symbol }) },
    },
    dispatch(action) {
      if (action.ticker) state.tickers.set(action.ticker.metadata.ticker, action.ticker);
    },
    buildPaneInstance: (paneId, options) => ({ paneId, ...options }),
    placePaneInstance: instance => actions.push(instance),
  };
  if (code === "invalid-list") {
    try {
      await resolveTickerListInput(symbol + ",ZZZXQ999999", null, deps, undefined,
        { paneId: "quote-monitor", maximum: 20 });
    } catch (error) {
      actions.push({ error: String(error) });
    }
  } else {
    const options = code === "QQ" ? { arg: symbol, symbols: [symbol] } : { arg: symbol, symbol, ticker };
    await createPaneTemplateOrThrow(template.id, options, deps);
  }
  const rows = (await tickerRepository.loadAllTickers()).map(({ metadata }) => ({
    key: metadata.ticker, shares: metadata.positions.map(position => position.shares),
  }));
  results.push({ code, actions, rows });
}
console.log(JSON.stringify(results, null, 2));
