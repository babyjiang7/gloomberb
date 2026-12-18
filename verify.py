"""Run with Python 3. No network or project dependencies required."""
import json
from pathlib import Path

root = Path(__file__).resolve().parent
def read(name):
    return json.loads((root / name).read_text())

notices = read("notices.json")
dates = {(n["symbol"], n["ex"]): (n["record"], n["pay"]) for n in notices}
assert len(dates) == len(notices) == 6
shanghai = "600941.SS"
hong_kong = "0941.HK"
assert dates[shanghai, "2026-06-05"] == ("2026-06-04", "2026-06-05")
assert dates[shanghai, "2026-09-30"] == ("2026-09-29", "2026-09-30")
cash = {"2026-06-05": 2.2012, "2026-09-30": 2.51}
hk_form = next(n["url"] for n in notices if n["symbol"] == hong_kong and n["ex"] == "2026-08-25")

def check(symbol, rows, dvd):
    expected = {day for ticker, day in dates if ticker == symbol}
    assert len(rows) == len(expected)
    assert {r["exDate"] for r in rows} == expected
    payment = "paymentDate" if dvd else "payDate"
    for row in rows:
        ex = row["exDate"]
        if symbol != shanghai:
            assert (row["recordDate"][:10], row[payment][:10]) == dates[symbol, ex]
            continue
        assert row["amount"] == cash[ex]
        if dvd:
            assert row["currency"] == "CNY"
            assert row["recordDate"] is None and row[payment] is None
        else:
            assert "recordDate" not in row and payment not in row
        if ex == "2026-09-30":
            link = row["sourceUrl"] if dvd else row["parts"][0]["form"]["url"]
            assert link == hk_form

snapshot = read("captures.json")
assert set(snapshot["commits"]) == {"main", "release"}
seen = set()
for capture in snapshot["captures"]:
    args = capture["args"]
    symbol = args[-3]
    assert args[-2:] == ["--json", "--refresh"]
    assert args[:-3] in (["fn", "DVD"], ["events"])
    dvd = args[0] == "fn"
    check(symbol, capture["rows"], dvd)
    seen.add((capture["build"], symbol, dvd))
assert len(snapshot["captures"]) == len(seen) == 16
assert seen == {(build, ticker, dvd) for build in snapshot["commits"]
                for ticker, _ in dates for dvd in (False, True)}
for symbol in (shanghai, hong_kong):
    service = read("service-" + symbol + ".json")
    assert service["symbol"] == symbol and service["path"] == "/market/corporate-actions"
    check(symbol, service["dividends"], False)
    for capture in snapshot["captures"]:
        if capture["args"][:2] == ["events", symbol]:
            assert capture["rows"] == service["dividends"]
print("Verified 16 CLI captures (24 rows), 2 service excerpts and 6 notice references.")
print("Both Shanghai dates are missing on each target row. All four control rows match.")
