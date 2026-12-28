# Same listing, two stored keys

Source revision cc76ced888cc070bbfab2b1f250d6e7300177878, Bun 1.4.4. The samples are synthetic.

## Run the command resolver replay

From the root of a checkout at the revision above, with project dependencies installed and the desktop SDK synced, run the extracted script by absolute path.

```sh
bun /path/to/reproduce.ts > actual.json
diff -u /path/to/workflow.json actual.json
```

The script uses the project's command resolver, a fresh in-memory JSON repository per scenario and a test provider. It seeds each of six holdings under each of two venue spellings, then resolves the same explicit input twice. It checks the original stored metadata on each pass and prints the selected key, position count and stored keys. The reference output records the observed bug. A fix should change that output.

## Web evidence

web.csv contains 18 independent command executions on the same upstream revision, including six controls seeded under the market identifier code (MIC). Each HK case also includes the other counter. example.json shows just the relevant fields for the Shanghai holding before typing, after typing and after Enter. Position counts are numbers of entries. Shares are units held. The Web captures and resolver replay used separate fixtures.

Only the command resolver replay is automated in this archive. The Web reproduction steps are in the issue. The tests cover local persistence and pane binding. Broker synchronization and portfolio valuation were outside the replay.
