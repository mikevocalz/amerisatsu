"""Create a compact API read model from the Ranger Archive export."""
import json,sys,gzip
from zipfile import ZipFile
from pathlib import Path
z=ZipFile(sys.argv[1])
records={}
def names(rows):
 return list(dict.fromkeys(t['id'] for t in rows if isinstance(t,dict) and 'id' in t))
for filename in sorted(z.namelist()):
 p=filename.split('/')
 if not filename.endswith('.json') or p[:2]!=['api','v1']:continue
 companion=len(p)==6 and p[2]=='tokusatsu' and p[4] in ('episodes','toys','characters','equipment')
 if not companion and not(len(p)==4 and p[2] in 'episodes rangers allies villains monsters vehicles weapons morphers zords movies specials locations toys comics'.split()):continue
 a=json.loads(z.read(filename))
 if 'id' not in a or 'name' not in a:continue
 uid=a['id']
 kind=p[4] if companion else p[2]
 seasons=names(a.get('seasons',[]))
 if companion:
  uid=p[3]+'-'+('' if kind=='episodes' else kind+'-')+uid
  seasons=[p[3]]+([p[3]+'-s'+str(a['season'])] if a.get('season') else [])
 story=a.get('story_paragraphs') or [a.get('description','')]
 if companion and kind=='toys':story=[' · '.join(str(a[k]) for k in ['manufacturer','line','number','year'] if a.get(k))]
 groups={k:names(a.get(k) or []) for k in ('rangers','villains','allies','monsters','episode_appearances','related','toys','equipment','characters')}
 if companion:groups={k:[p[3]+'-'+('' if k=='episode_appearances' else k+'-')+i for i in v] for k,v in groups.items()}
 assert uid not in records,uid
 records[uid]=dict(id=uid,kind=kind,name=a['name'],seasons=seasons,story=story,groups=groups,sources=a.get('sources') or [a['source']],image=a.get('imageRemote'),date=a.get('air_date') or a.get('date'))
for a in records.values():
 a['groups']={k:[dict(id=i,name=records[i]['name']) for i in v if i in records] for k,v in a['groups'].items() if v}
print(len(records),sum(a['kind']=='episodes' for a in records.values()))
Path('packages/data/reference.gz').write_bytes(gzip.compress(json.dumps(list(records.values()),ensure_ascii=False,separators=(',',':')).encode(),mtime=0))
