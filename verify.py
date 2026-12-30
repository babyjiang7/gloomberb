import json
from pathlib import Path

cases = json.loads((Path(__file__).parent/'snapshots.json').read_text())
assert len(cases)==56
assert len({(c['version'],c['mode'],c['width'],c['case']) for c in cases})==56
for c in cases:
    before=c['before']
    assert c['end']==c['reload']
    book=c['mode']=='RP'
    assert before['positions'][0]['shares']==10 if book else before['watchlists']==['watchlist']
    if c['case'].endswith('-active'):
        assert c['collections'][0]['name']==c['query']
    if c['case'].endswith('-inactive'):
        assert c['collections'][1]['name']==c['query']
    if c['case'].endswith('-security'):
        assert before['name']==c['query']
    removed=c['case']=='explicit' or (c['version']=='old' and
        (c['case']=='Remove Capital-active' or (not book and c['case']=='自选移除-active')))
    if removed:
        assert c['default']==c['mode']
        assert not any(c['reload'][k] for k in ['watchlists','positions','portfolios'])
    else:
        assert c['reload']==before
print('56 checks passed')
