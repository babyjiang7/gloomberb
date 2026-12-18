// Run with Bun from the root of a configured gloomberb checkout.
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const home = mkdtempSync(join(tmpdir(), "gloom-collections-"));
process.env.GLOOMBERB_HOME = home;
process.env.GLOOMBERB_NO_TELEMETRY = "1";
process.env.DO_NOT_TRACK = "1";
globalThis.fetch = async () => { throw new Error("Network disabled in fixture"); };
const load = (path: string) => import(join(process.cwd(), "src", path + ".ts"));
const copy = value => JSON.parse(JSON.stringify(value));

async function main() {
  const { AppPersistence } = await load("data/app-persistence");
  const { TickerRepository } = await load("data/ticker-repository");
  const { hydrateTickerMetadata } = await load("tickers/metadata");
  const { sanitizeTickerMetadata } = await load("sync/ticker-payload");
  const { createDefaultConfig } = await load("types/config");
  const { createInitialState, appReducer } = await load("core/state/app/state");
  const { coreCollectionsSyncContributor: sync } = await load("sync/core-contributors");
  const { CloudSyncController } = await load("sync/controller");
  const { createSyncBaselineStore } = await load("sync/baseline");
  const { mergeSavedSuffixedListings, mergeSuffixedListings } = await load("portfolio/suffixed-listings");
  const cases = [];

  async function run(symbol: string, alias: string, exchange: string, currency: string, scenario: string) {
    const path = join(home, exchange + "-" + scenario + ".db");
    const config = createDefaultConfig(home);
    config.portfolios = [{ id: "main", name: "Fixture", currency }];
    const holding = (ticker: string, shares: number) => ({
      metadata: hydrateTickerMetadata({
        ticker, exchange, currency, portfolios: ["main"],
        positions: [{ portfolio: "main", broker: "manual", shares, avgCost: 300, currency }],
      }),
    });
    const destination = holding(symbol, 10);
    const old = holding(alias, 5);
    const payload = rows => ({ tickers: rows.map(row => sanitizeTickerMetadata(row.metadata)) });
    const snapshot = rows => copy({
      schemaVersion: 1, appId: "gloomberb", clientId: "simulated-peer",
      createdAt: "2026-12-17T01:00:00.000Z",
      contributors: { [sync.id]: { schemaVersion: 1, updatedAt: "2026-12-17T01:00:00.000Z", payload: payload(rows) } },
    });
    const inspect = rows => ({
      lots: rows.flatMap(row => row.positions.map(lot => [row.ticker, lot.shares])),
      total: rows.flatMap(row => row.positions).reduce((sum, lot) => sum + lot.shares, 0),
      receipts: rows.find(row => row.ticker === symbol)?.mergedLots?.[alias]?.length ?? 0,
      tags: rows.find(row => row.ticker === symbol)?.tags ?? [],
    });
    const pushes = [];
    const rounds = [];
    let revision = 4;
    const initial = new AppPersistence(path);
    try {
      createSyncBaselineStore(initial.pluginState).save(copy({ [sync.id]: payload([destination]) }));
      const local = copy(destination);
      if (scenario === "tag-edit") local.metadata.tags = ["local-tag"];
      await new TickerRepository(initial.tickers).saveTicker(local);
    } finally { initial.close(); }

    const migrated = mergeSuffixedListings([destination, old]).saves[0];
    let cloud = snapshot([migrated]);
    const inspectCloud = () => inspect(cloud.contributors[sync.id].payload.tickers);
    const transport = {
      id: "local-fixture",
      isAvailable: () => true,
      pullSnapshot: async () => ({ snapshot: copy(cloud), revision, updatedAt: cloud.createdAt }),
      pushSnapshot: async (proposal, options) => {
        assert.equal(options.baseRevision, revision);
        pushes.push({ revision, ...inspect(proposal.contributors[sync.id].payload.tickers) });
        cloud = copy(proposal);
        return { revision: ++revision, updatedAt: proposal.createdAt };
      },
    };

    async function start(attempts = 1) {
      const db = new AppPersistence(path);
      try {
        const tickerRepository = new TickerRepository(db.tickers);
        const baselineStore = createSyncBaselineStore(db.pluginState);
        await mergeSavedSuffixedListings(await tickerRepository.loadAllTickers(), config, {
          config: async () => {},
          tickers: async rows => { for (const row of rows) await tickerRepository.saveTicker(row); },
        });
        let state = createInitialState(config);
        state.tickers = new Map((await tickerRepository.loadAllTickers()).map(row => [row.metadata.ticker, row]));
        const controller = new CloudSyncController();
        const stop = controller.setRuntime({
          getState: () => state,
          dispatch: action => { state = appReducer(state, action); },
          tickerRepository, baselineStore,
          getContributors: () => [{ pluginId: "core", contributor: sync }],
          getTransport: () => ({ pluginId: "fixture", transport }),
        });
        try {
          for (let i = 0; i < attempts; i++) {
            const input = inspectCloud();
            await controller.requestSync({ reason: "startup" });
            const status = controller.getStatus();
            if (status.phase === "error" && !status.error?.includes("fixture rejection")) throw Error(status.error);
            rounds.push({
              input, phase: status.phase, baselineSaved: !!baselineStore.load()?.[sync.id],
              local: inspect([...state.tickers.values()].map(row => row.metadata)), cloud: inspectCloud(),
            });
          }
        } finally { stop(); }
      } finally { db.close(); }
    }
    async function readDisk() {
      const db = new AppPersistence(path);
      try {
        const rows = await new TickerRepository(db.tickers).loadAllTickers();
        return inspect(rows.map(row => row.metadata));
      } finally { db.close(); }
    }
    assert.equal(inspectCloud().receipts, 1);
    await start();
    const first = await readDisk();
    assert.equal(first.total, 15);
    if (scenario === "tag-edit") assert.deepEqual(first.tags, ["local-tag"]);
    cloud = snapshot([old]);
    revision++;
    await start();
    if (scenario === "unchanged") assert.equal(rounds[1].local.total, 15);
    const disk = await readDisk();
    assert.equal(rounds.at(-1).phase, "synced");
    assert.equal(disk.total, rounds.at(-1).local.total);
    assert.equal(disk.total, inspectCloud().total);
    cases.push({ symbol, alias, scenario, pushes, rounds, disk, expected: 15 });
  }

  for (const scenario of ["tag-edit", "unchanged"]) {
    await run("0700:XHKG", "0700.HK", "HKEX", "HKD", scenario);
    await run("600519:XSHG", "600519.SS", "SSE", "CNY", scenario);
  }
  console.log(JSON.stringify(cases, null, 2));
  if (process.argv.includes("--check")) {
    for (const result of cases) assert.equal(result.disk.total, result.expected, result.symbol + " " + result.scenario);
  }
}

try { await main(); }
finally { rmSync(home, { recursive: true, force: true }); }
