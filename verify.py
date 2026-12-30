from pathlib import Path
import json
root = Path(__file__).parent
expected = {'valid','falsevenue','offline','badSymbol','staleQuote','http503','noData','wrongSearch'}
for build in ['bundle-480','bundle-1280','trace-480','strict-480','renew-480']:
    d = root / build
    data = {x['tag']:x for x in json.loads((d/'results.json').read_text())}
    requests = json.loads((d/'requests.json').read_text())
    cases = [key[:-7] for key in data if key.endswith('-reload')]
    assert len(cases) == (5 if build.startswith('renew') else 12)
    added = set()
    for case in cases:
        before, preview, end, reload = [data[case+'-'+step]['records'] for step in ['before','action','end','reload']]
        assert before == preview and end == reload,(build,case)
        if before == end:
            continue
        added.add(case)
        row = end['rows']['600519']
        assert (row['exchange'],row['currency'],row['assetCategory']) == ('SSE','CNY','EQUITY')
        assert row['watchlists']==['watchlist'] and not row['positions'] and not row['portfolios']
        stripped = dict(end,rows={k:v for k,v in end['rows'].items() if k!='600519'})
        assert stripped == before
    want = {'valid'} if build.startswith('renew') else {'valid','wrongSearch','staleQuote'} if build.startswith('strict') else expected
    assert added == want, (build,added)
    wrong = [r for r in requests if r['state']=='wrongSearch' and '/search?' in r['label']]
    assert bool(wrong) == build.startswith('renew')
    if build=='trace-480':
        for case in ['offline','http503','noData','falsevenue','badSymbol','quoteFX','badType','valid']:
            events = data[case+'-end']['audit']
            checks = [e for e in events if e['event']=='verify']
            assert [e['price'] for e in checks] == [111,222 if case in ('valid','quoteFX','badType') else 111]
            assert checks[1]['valid'] == (case in added)
    print(build,len(cases),sorted(added))
