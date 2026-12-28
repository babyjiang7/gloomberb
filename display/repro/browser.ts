import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
const root = process.cwd();
const out = process.argv[2];
const { launchBrowser, evaluate, sleep } = await import(root + "/scripts/pane-chrome/browser.ts");
const { createReplay, serveWebApp, routeDirectReads, loadLayout, shot } = await import(root + "/scripts/pane-chrome/web-app.ts");
const layouts = await Bun.file(import.meta.dir + "/layouts.json").json();
const plan = await Bun.file(import.meta.dir + "/plan.json").json();
const replay = createReplay(root + "/offline", { offline: true });
const app = serveWebApp(root + "/bundle", replay);
const browser = await launchBrowser("counter", 1280, 800, {profileDir: mkdtempSync(root + "/profile-")});
const { cdp } = browser;

async function capture(tag: string, code: string, date: string, saved: string, wrong: boolean) {
  const symbol = code + ":HKEX";
  const currency = code === "0700" ? "HKD" : "CNY";
  const input = wrong ? (currency === "HKD" ? "CNY" : "HKD") : currency;
  const record = {
    ticker: symbol, exchange: "HKEX", name: "Tencent Holdings", assetCategory: "EQUITY",
    currency: saved === "absent" ? undefined : saved === "blank" ? "" : currency,
    portfolios: ["main"], watchlists: ["watchlist"], custom: {}, tags: [],
    positions: [{portfolio: "main", broker: "manual", shares: 37, avgCost: 1, currency}]
  };
  const layout = structuredClone(layouts[tag]);
  const pane = layout.instances[0];
  if (pane.binding.kind === "fixed") pane.title = pane.binding.symbol = symbol;
  if (tag === "qq") Object.assign(pane.settings, {symbol, symbols: [symbol], symbolsText: symbol});
  const label = [tag, code, date, saved, wrong ? "swapped" : "correct"].join("-");
  replay.clock = async () => Date.parse(date + "T11:00:00+08:00");
  const hook = await cdp.send("Page.addScriptToEvaluateOnNewDocument", {source: `(() => {
    globalThis.swapCounter = ${wrong};
    const save = Storage.prototype.setItem;
    Storage.prototype.setItem = function(k,v) {
      if (k === "gloomberb.web.config.v1") {
        Storage.prototype.setItem = save;
        v = JSON.stringify({...JSON.parse(v), language: "en", timezone: "Asia/Shanghai"});
        save.call(this,"gloomberb.web.tickers.v1",JSON.stringify(${JSON.stringify({[symbol]:record})}));
      }
      return save.call(this,k,v);
    };
  })()`});
  await loadLayout(cdp, app.url, replay, layout, pane.instanceId,
                   {freshResources: true, onboardingComplete: true, fixedClock: true});
  await cdp.send("Page.removeScriptToEvaluateOnNewDocument", {identifier: hook.identifier});
  await sleep(1200);
  const state = await evaluate(cdp, `({
    time: new Date().toISOString(), text: document.body.innerText,
    rows: JSON.parse(localStorage.getItem("gloomberb.web.tickers.v1"))
  })`);
  assert.deepEqual(state.rows, JSON.parse(JSON.stringify({[symbol]:record})));
  assert.equal(Date.parse(state.time), await replay.clock());
  await Bun.write(out + "/" + label + ".json", JSON.stringify({symbol, input, ...state}, null, 2));
  if (wrong && saved === "absent") await shot(cdp, null, out + "/" + label + ".png", "png");
  console.log(label);
}

try {
  await routeDirectReads(cdp, replay);
  for (const code of ["0700", "80700"]) {
    for (const tag of plan.panes) {
      for (const date of plan.dates) {
        for (const saved of plan.saved) {
          for (const wrong of [true,false]) await capture(tag, code, date, saved, wrong);
        }
      }
    }
  }
} finally {
  await browser.close();
  app.stop();
}
