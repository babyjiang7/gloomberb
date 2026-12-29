// Copy this file into a Gloom checkout and run it with Bun.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { commands } from "./src/components/command-bar/commands/registry";
import { useCommandBarSelectionRuntime } from "./src/components/command-bar/selection-runtime";
import { buildAssistResultItems } from "./src/components/command-bar/assist/model";
import { chineseWritePhrase } from "./src/components/command-bar/routes/root/chinese-request";
import { namedAddCandidates } from "./src/components/command-bar/routes/root/chinese-write-items";
import { resolveTickerInput } from "./src/components/command-bar/workflow/tickers";
import { createTestTicker } from "./src/test-support/ticker";
import { createTestDataProvider } from "./src/test-support/data-provider";
import { JsonTickerRepository } from "./src/data/json-ticker-repository";
import { createInitialState } from "./src/state/app/context";
import { createDefaultConfig } from "./src/types/config";
import { setLanguage } from "./src/i18n";

setLanguage("zh-CN");
const focus = "600519:SSE";
const requested = "80700:HKEX";
const samples = [];

function Probe({ activeTickerSymbol }) {
  const { runRootQuery } = useCommandBarSelectionRuntime({
    env: { activeTickerSymbol, state: { config: { layout: {} } } },
    nav: { currentRoute: null, setRootQuery() {} },
    actions: {
      getAvailablePluginCommands: () => [],
      getAvailablePaneShortcutTemplates: () => [],
      executeCollectionCommand(command, arg) {
        calls.push({ command, arg: arg ?? null });
      },
    },
    availableCommands: commands,
    rootShortcutIntent: { kind: "none" },
    searchPending: false,
  });
  const calls = [];
  for (const query of ["我想添加自选", "我想添加持仓", "怎么添加自选"]) {
    const prefix = query.includes("持仓") ? "AP" : "AW";
    const wide = prefix === "AW" ? "ＡＷ" : "ＡＰ";
    for (const input of [prefix, wide, prefix + "\u3000" + requested, prefix + " " + requested]) {
      const answers = [{ prefix, input, confidence: 1, title: "Synthetic" }];
      // Match the filter in surface/index.tsx for a zh-CN root query.
      const candidates = chineseWritePhrase(query) ? namedAddCandidates(answers) : answers;
      const items = buildAssistResultItems({
        query, enabled: true, auto: true,
        state: { status: "answered", query, source: "auto", candidates },
        onAsk() {}, onSignUp() {},
        onRunCandidate: (value, code) => runRootQuery(value, { fallbackPrefix: code }),
      });
      const choice = items.find(x => x.id.startsWith("assist:candidate:"));
      calls.length = 0;
      if (choice) choice.action();
      samples.push({ activeTickerSymbol, query, input, shown: Boolean(choice), calls: [...calls] });
    }
  }
  return null;
}
for (const activeTickerSymbol of [focus, null]) {
  renderToStaticMarkup(createElement(Probe, { activeTickerSymbol }));
}

// Separate resolver control using synthetic saved rows. No collection commands run.
const tickerRepository = new JsonTickerRepository();
const state = createInitialState(createDefaultConfig(":memory:"));
for (const key of [focus, requested]) {
  const ticker = createTestTicker(key, "Synthetic", { exchange: key.split(":")[1], currency: "CNY" });
  state.tickers.set(key, await tickerRepository.createTicker(ticker.metadata));
}
const controls = [];
for (const active of [focus, null]) {
  for (const raw of [undefined, requested]) {
    const target = await resolveTickerInput(raw, active, null, {
      tickerRepository, getState: () => state, dataProvider: createTestDataProvider(),
      dispatch() {}, pluginRegistry: { events: { emit() {} } },
    });
    controls.push({ active, raw: raw ?? null, symbol: target?.symbol ?? null });
  }
}
console.log(JSON.stringify({ samples, controls }, null, 2));
