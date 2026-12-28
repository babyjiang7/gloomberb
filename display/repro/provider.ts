import { createTestDataProvider, createTestFinancials, createTestQuote } from "./test-support/data-provider";

function quote(key: string) {
  const code = key.split(/[.:]/)[0];
  if (code !== "0700" && code !== "80700") throw new Error("Outside fixture");
  const hkd = code === "0700";
  const currency = hkd ? "HKD" : "CNY";
  const wrong = (globalThis as any).swapCounter;
  const price = wrong ? 777.77 : (hkd ? 359 : 305);
  return createTestQuote({
    symbol: code + ":HKEX", exchangeName: "HKEX", listingExchangeName: "HKEX",
    currency: wrong ? (hkd ? "CNY" : "HKD") : currency,
    instrumentType: "EQUITY", name: "Tencent Holdings", marketState: "REGULAR",
    price, previousClose: price - 0.1, change: 0.1, changePercent: 10 / (price - 0.1)
  });
}

function history(key: string) {
  const price = quote(key).price;
  return Array.from({length: 60}, (_, i) => ({
    date: new Date(Date.now() - (59 - i) * 86400000),
    open: price, close: price, low: price, high: price, volume: 1000
  }));
}

export const syntheticProvider = createTestDataProvider({
  getExchangeRate: async code => ({USD: 1, HKD: 0.125, CNY: 0.14}[code] ?? NaN),
  getQuote: async key => quote(key),
  getPriceHistory: async key => history(key),
  getTickerFinancials: async key => createTestFinancials({quote: quote(key), priceHistory: history(key)}),
  getQuotesBatch: async targets => targets.map(target => {
    try { return {target, quote: quote(target.symbol)}; }
    catch (error) { return {target, error}; }
  }),
  subscribeQuotes: () => () => {}
});
