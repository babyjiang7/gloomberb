# Collection names and Enter in command search

These 56 cases use a local Chromium build, Bun 1.4.4, synthetic records and offline replay. Each case starts with a fresh test layout. The only security is 000001:SZSE. Watchlist cases seed one member. Portfolio cases seed one manual position of 10 shares at CNY 3. The script inserts the entire query, presses Enter once without navigation and reloads.

- old = af33c3613eab2c5230174fac4a9eb5d29462569b
- new = 1efc63bc7c0b08a3c1993963a1392cb477180730
- active = current collection has the exact query as its name
- inactive = another collection has that name
- security = only the security has that name
- explicit = remove from watchlist or remove from portfolio

matrix.csv lists the default result and membership after reloading. snapshots.json contains the relevant configuration and row before Enter, after Enter and after reloading. Run python3 verify.py in this directory to check the archived data.

To reproduce in a disposable checkout at either commit, install the locked dependencies, sync the desktop SDK and prepare the repo's Chromium replay cache. Set EVIDENCE to the extracted directory and run the following from the checkout root. Use a fresh checkout for each commit.

```sh
export W="$PWD" OUT="$(mktemp -d)"
export GLOOMBERB_NO_TELEMETRY=1 DO_NOT_TRACK=1
export GLOOMBERB_HOME="$OUT/profile"
bun scripts/build-web.ts --out bundle
for MODE in RW RP
do
  for WIDTH in 480 1280
  do
    MODE="$MODE" WIDTH="$WIDTH" bun "$EVIDENCE/replay.ts"
  done
done
```

Inspect the results.json files under OUT. The original capture allowed only loopback network access. This checks the exact names and single-Enter behavior in this matrix. It does not cover every possible collection name.
