"""Conservative release check for matching captures. Non-zero means hold."""
import json,sys,statistics
from pathlib import Path
root=Path(__file__).resolve().parents[1]/'docs/results'
files=sys.argv[1:] or [root/'old-fixed.jsonl',root/'new-fixed.jsonl']
if len(files)!=2: sys.exit('expected a reference and a candidate file')
sets=[[json.loads(line) for line in Path(f).read_text().splitlines()] for f in files]
issues=[]
for campus in ('xianlin','gulou'):
    old,new=([x for x in rows if x['campus']==campus] for rows in sets)
    if len(old)!=len(new) or len(new)<3: sys.exit('missing paired trials')
    if any(x['errors'] or not x.get('race') for x in old+new): sys.exit('browser errors or missing race')
    if len({r['chrome'] for r in old+new})!=1: sys.exit('different browser versions')
    for key,agg,sign,digits in [('fps',statistics.median,-1,1),('fps',min,-1,1),
                                ('p95',statistics.median,1,1),('p95',max,1,1),
                                ('calls',statistics.median,1,0),('triangles',statistics.median,1,0)]:
        vals=[round(agg(x[key] for x in rows),digits) for rows in (old,new)]
        if sign*vals[1]>sign*vals[0]: issues.append((campus,key,agg.__name__,vals))
print('HOLD' if issues else 'Desktop sample passed. Device checks still required.',issues)
sys.exit(int(bool(issues)))
