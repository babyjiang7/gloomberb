import json
from pathlib import Path
root=Path(__file__).parent
def read(name):
    return json.loads((root/(name+'.json')).read_text())
checks=read('overlap')
assert len(checks)==6
for case in checks:
    assert case['preview'] and case['retry']
    assert ('confirm' not in case['calls'])==case['overlap']
    if case['kind']=='counter':
        assert bool(case['confirmation'])==case['overlap']
    else:
        assert case['confirmation']==(123 if case['overlap'] else None)
        assert case['retry']==222
for name in ('persist','repeat','latest','no-share'):
    rows=read(name)
    assert len(rows)==4
    assert {(r['kind'], r['overlap']) for r in rows}=={(k,v) for k in ('watchlist','counter') for v in (False,True)}
    for case in rows:
        joined=case['overlap'] and name!='no-share'
        assert ('confirm' not in case['calls'])==joined
        assert case['confirmation']==('added' if joined else 'failed')
        assert case['ambient']==123
        key=['600519','SSE'] if case['kind']=='watchlist' else ['80700','HKEX']
        assert case['saved']==([key+['CNY',['mine']]] if joined else [])
    print(name,'4 persistence checks OK')
print('All 22 archived cases verified')
