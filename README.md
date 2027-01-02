# Scoped visual comparison

Base f4a3c41dc. Offline Chromium. Prices and dates are synthetic.

| Change | Check | Result |
| --- | --- | --- |
| Saved names | Command bar, 640 and 1280 px | Both images identical. The generic runner did not capture DES. See the dedicated DES example below. |
| One-year commands | GP, HP and command bar, 640 and 1280 px | All nine available pairs matched on the first run. The offline HP detail capture was unstable during loading. |
| One-year commands | GP and HP with fixed time and local history, 480 and 1280 px | 20/20 identical before and after images for existing commands, manual 1Y, reload, manual 3M and second reload. |

The captures were compared using decoded RGB pixels. The intended changes are illustrated below.

![Saved name](saved.png)

![One year chart](chart.png)

![One year history](prices.png)
