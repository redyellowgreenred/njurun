import json,statistics,pathlib
root=pathlib.Path(__file__).resolve().parents[1]/'docs/results'
for mode,label in [('-fixed','校巴定稿'),('-run','界面版'),('','漫游')]:
 for key,name in [('xianlin','仙林'),('gulou','鼓楼')]:
  for v,tag in ([('old','前'),('new','后')] if mode=='-fixed' else [('before','前'),('after','后')]):
   data=[json.loads(x) for x in (root/(v+mode+'.jsonl')).read_text().splitlines()]
   rows=[r for r in data if r['campus']==key]
   assert len(rows)==3 and not any(r['errors'] for r in rows)
   print('|'+label+name+tag+'|'+''.join(f"{statistics.median(r[k] for r in rows):.2f}|" for k in ['fps','ms','p95','calls','triangles','upload','heapMiB','home']))
