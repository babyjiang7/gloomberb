// Run from the root of a prepared 59ecbd139 checkout. No browser or server required.
const root = process.cwd();
const {portfolioQuote} = await import(root + "/src/portfolio/valuation-quote");
const {createTestTicker} = await import(root + "/src/test-support/ticker");
const {createTestQuote} = await import(root + "/src/test-support/data-provider");
const {asOf, pairs} = await Bun.file(root + "/src/tickers/search/hk-counter-pairs.json").json();
const start = Date.parse(asOf + "T00:00:00+08:00");
const expiry = start + 90 * 86400000;
const clocks = {
  before: start - 1, start, control: Date.UTC(2026,11,28,3),
  last: expiry - 1, expired: expiry
};
const realNow = Date.now;
console.log("period,utc,code,listing_currency,saved_currency_field,quote_currency,input,accepted");
try {
  for (const [period, time] of Object.entries(clocks)) {
    Date.now = () => time;
    for (const [hk, rmb] of pairs) {
      for (const [code, currency, opposite] of [[hk,"HKD","CNY"], [rmb,"CNY","HKD"]]) {
        for (const saved of ["full","blank","absent"]) {
          const symbol = code + ":HKEX";
          const row = createTestTicker(symbol, "Synthetic", {
            exchange: "HKEX", currency, assetCategory: "EQUITY",
            positions: [{portfolio:"main", broker:"manual", shares:37, avgCost:1, currency}]
          });
          if (saved === "absent") delete row.metadata.currency;
          if (saved === "blank") row.metadata.currency = "";
          for (const input of [currency, opposite]) {
            const quote = createTestQuote({
              symbol, currency:input, exchangeName:"HKEX", listingExchangeName:"HKEX",
              instrumentType:"EQUITY", price:777.77
            });
            const accepted = Boolean(portfolioQuote(row, quote, "main"));
            console.log([period, new Date(time).toISOString(), code, currency, saved,
              input, input === currency ? "correct" : "swapped", accepted].join(","));
          }
        }
      }
    }
  }
} finally {
  Date.now = realNow;
}
