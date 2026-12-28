"""Run from a prepared checkout. All writes go to a temporary source copy and a new output directory."""
import os
from pathlib import Path
import subprocess
import sys
import tempfile

source = Path.cwd()
kit = Path(__file__).resolve().parent
revision = "59ecbd1394cd162faeeff2fa157084b4e8791822"
output = Path(sys.argv[1]).resolve()
output.mkdir(parents=True, exist_ok=False)
with tempfile.TemporaryDirectory(prefix="hk-replay-") as tmp:
    work = Path(tmp)
    with subprocess.Popen(["git", "archive", revision], stdout=subprocess.PIPE) as archive:
        subprocess.run(["tar", "xf", "-", "-C", work], stdin=archive.stdout, check=True)
        if archive.wait():
            raise RuntimeError("git archive failed")
    for name in ["node_modules", ".hutch"]:
        (work / name).symlink_to((source / name).resolve(strict=True))
    coordinator = work / "src/market-data/coordinator/index.ts"
    original = coordinator.read_text()
    entry = "constructor(private readonly dataProvider: DataProvider, options: MarketDataCoordinatorOptions = {}) {"
    assert original.count(entry) == 1
    injection = '\n    this.dataProvider = dataProvider = syntheticProvider;'
    coordinator.write_text('import {syntheticProvider} from "../../counter-fixture";\n' +
                           original.replace(entry, entry + injection))
    (work / "src/counter-fixture.ts").write_bytes((kit / "provider.ts").read_bytes())
    env = dict(os.environ, GLOOMBERB_NO_TELEMETRY="1", DO_NOT_TRACK="1",
               GLOOMBERB_HOME=str(work / "isolated"))
    subprocess.run(["bun", "run", "scripts/build-web.ts", "--out", "bundle"],
                   cwd=work, env=env, check=True)
    subprocess.run(["bun", str(kit / "browser.ts"), str(output)], cwd=work, env=env, check=True)
