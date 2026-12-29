# Additional regression cases for #3669

All profiles were isolated, with synthetic manual holdings and an offline provider. Tested with Bun 1.4.4 on macOS.

- Run `bun /path/to/templates.ts > actual.json` from a configured Gloom checkout at c2a6bf590964206a5d15720a13fca42d98760123. Compare with templates.json. Each case starts with a fresh in-memory repository. The template probe passes the resolved ticker to HP and FA and a prefilled symbol list to QQ. The invalid-list case calls the list resolver directly.
- dual.csv reports three Chromium commands on cc76ced88 with two keys already saved for the same Shanghai listing. The focused pane started on 688825:SSE. The two saved lots held 10 and 83 shares respectively.
- cancel.csv tracks persisted keys at each stage. In Chromium (1280 px, c2a6bf590) start with 688825:SSE focused and 600519:SSE saved. Enter CMP 600519:SSE, press Enter, then dismiss the form with Esc. Repeat in a clean profile with SA 600519:SSE. The terminal replay (cc76ced88) starts with nine rows, then exits and reopens the same isolated SQLite profile. Both terminal widths retained the empty alias. No Web restart was required for the browser observation.

The script covers the template and list paths. The CSV files summarize separate UI runs.
