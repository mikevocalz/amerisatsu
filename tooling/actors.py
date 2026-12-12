"""Build performer profiles from archive JSON and locally saved directory pages."""
import calendar,json,re,sys,unicodedata
from pathlib import Path
from urllib.parse import urlparse,unquote
from lxml import html
archive,cache=map(Path,sys.argv[1:])
def key(name):
 return re.sub('[^a-z0-9]','',unicodedata.normalize('NFKD',name).lower())
records={}
for file in sorted(archive.glob('*.json')):
 a=json.loads(file.read_text())
 record=dict(id=a['id'],name=a['name'],birthday=a.get('birthday'),image=a.get('imageRemote'),credits=list(dict.fromkeys(x['label'] for x in a['credits'] if x.get('label'))),sources=a['sources'][:3],socials=[a['social']] if a.get('social') else [],seasons=[x['id'] for x in a.get('seasons',[])],episodes=[x['id'] for x in a.get('episode_performance_credits',[])])
 records[a['id']]=record
index={}
for a in records.values():index.setdefault(key(a['name']),[]).append(a)
for file in sorted(cache.iterdir()):
 el=html.parse(str(file))
 root=el.xpath('//*[contains(@class,"entry-content")]')
 canonical=el.xpath('//link[@rel="canonical"]/@href')
 if not root or not canonical:continue
 source=canonical[0]
 if 'birthdays' in source:
  for p in root[0].xpath('.//p'):
   m=re.fullmatch(r'(.{2,60}?)\s*Birthday:\s*([A-Za-z]+)\s+(\d{1,2})(?:st|rd|nd|th)?[.!]?', ' '.join(p.text_content().split()))
   if not m or m[2] not in calendar.month_name:continue
   matches=index.get(key(m[1]),[])
   if len(matches)!=1:continue
   a=matches[0]
   date='%02d-%02d'%(list(calendar.month_name).index(m[2]),int(m[3]))
   if a['birthday'] and not a['birthday'].endswith(date):
    a['disputed']=True; a['sources'].append(source)
    print('Review',a['name'],date,a['birthday']);continue
   a['birthday']=a['birthday'] or date
   a['sources'].append(source)
 else:
  a=None
  for link in root[0].xpath('.//a[@href]'):
   u=link.get('href')
   if '/uploads/' in u:
    filename=key(unquote(u.split('/')[-1]))
    matches=[v[0] for k,v in index.items() if len(v)==1 and filename.startswith(k) and len(k)>=7]
    a=matches[0] if len(matches)==1 else None
    continue
   if not a:continue
   parsed=urlparse(u)
   if parsed.hostname not in ('www.facebook.com','facebook.com','www.instagram.com','instagram.com','x.com','twitter.com','www.twitter.com','www.tiktok.com') or not parsed.path.strip('/'):continue
   if any(w in u.lower() for w in ('fanpage','share','/intent/','/sharer','/status/')):continue
   u=parsed._replace(scheme='https',fragment='',query='' if 'profile.php' not in u else parsed.query).geturl()
   if not any(x.rstrip('/').lower()==u.rstrip('/').lower() for x in a['socials']):a['socials'].append(u)
   a['sources'].append(source)
out=list(records.values())
for a in out:
 # Some source rows group several portraits before a block of handles.
 # Exclude ambiguous rows and fan pages even where the legacy snapshot linked them.
 exclude={'Barnie Duncan','Gerald Urquhart','Caitlin Murphy','Gareth Yuen','Katrina Devine','Peta Rutter'}
 def allowed(u):
  if a['name'] in exclude or re.search('fans|fanpage|magasivafan',u,re.I):return False
  if a['name']=='Paul Schrier':return bool(re.search('dasbulk|schrier',u,re.I))
  if a['name']=='Caleb Bendit':return 'chrisr3id' not in u
  return True
 a['socials']=[u for u in a['socials'] if allowed(u)]
 if a.get('disputed'):a['birthday']=None
 a['sources']=list(dict.fromkeys(a['sources']))
print(len(out),sum(bool(a['birthday']) for a in out),sum(bool(a['socials']) for a in out),sum(len(a['socials']) for a in out),sum(len(a['episodes']) for a in out))
Path('packages/data/actors.json').write_text(json.dumps(out,ensure_ascii=False,separators=(',',':')))
