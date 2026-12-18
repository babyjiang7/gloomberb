"""Verify the captured failing revision, not a patched checkout."""
import json
from pathlib import Path

records = json.loads(Path(__file__).with_name("observed.json").read_text())
markets = {"0700:XHKG": "0700.HK", "600519:XSHG": "600519.SS"}
expected = {"restart": 10, "conflict": 10, "same-process": 15}
assert len(records) == len(markets) * len(expected)
assert {(row["symbol"], row["scenario"]) for row in records} == {
    (symbol, scenario) for symbol in markets for scenario in expected
}
for row in records:
    symbol = row["symbol"]
    scenario = row["scenario"]
    assert row["alias"] == markets[symbol]
    assert row["expected"] == 15
    rounds = row["rounds"]
    final = rounds[-1]
    assert final["phase"] == "synced"
    assert final["local"] == final["cloud"] == row["disk"]
    assert row["disk"]["total"] == expected[scenario]
    assert [item["total"] for item in row["pushes"]] == [15, expected[scenario]]
    assert all(ticker == symbol for ticker, _ in row["disk"]["lots"])
    assert [lot[1] for lot in row["disk"]["lots"]] == ([10, 5] if scenario == "same-process" else [10])
    assert row["disk"]["receipts"] == 1
    if scenario == "conflict":
        assert [p["revision"] for p in row["pushes"]] == [4, 5]
        assert final["local"]["tags"] == ["concurrent-tag"]
    else:
        assert rounds[0]["phase"] == "error"
        assert not rounds[0]["baselineSaved"]
        assert rounds[0]["local"]["total"] == 15
        assert [p["revision"] for p in row["pushes"]] == [4, 4]
print(f"Verified {len(records)} recorded scenarios including controls.")
