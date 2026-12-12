"""Import factual issue fields from saved Comic Book Roundup runs and BOOM! announcements."""
import re,sys,json
from pathlib import Path
from lxml import html
from collections import Counter
from urllib.parse import urljoin
root=Path(sys.argv[1])
# Preserve independently researched works when refreshing the Roundup feed.
records={i['id']:i for i in json.loads(Path('packages/data/issues.json').read_text())
         if not i['source'].startswith('https://comicbookroundup.com/')}
for p in sorted(root.glob('cb-*')):
 d=html.parse(str(p))
 title=d.xpath('//title/text()')[0].split(' Reviews')[0]
 if title.startswith('Comic Book'):continue
 for row in d.xpath('//tr[td/a[contains(@href,"/reviews/")]]'):
  url=row.xpath('.//a[contains(@href,"/reviews/")]/@href')[0]
  slug=url.split('/')[-1]
  file=root/'issues'/(p.name[3:]+'_'+slug)
  if not file.exists():continue
  issue=html.parse(str(file))
  pic=issue.xpath('//meta[@property="og:image"]/@content')
  date=issue.xpath('//a[@title and contains(@href,"/release-dates/")]/@href')
  if not pic or '/covers/' not in pic[0] or not date:continue
  name=issue.xpath('//title/text()')[0].split(' Reviews')[0]
  cells=row.xpath('./td')
  def crew(cell):return [a.text_content().strip() for a in cell.xpath('.//a[contains(@href,"writer-artist")]')]
  price=issue.xpath('//td[normalize-space()="Cover Price"]/following-sibling::td/text()')
  run=url.split('/')[-2].replace('(','').replace(')','')
  vol=re.match(r'(iii|ii)-(\d+)$',slug)
  series=title
  if vol:run+='-'+vol[1];series+=' '+vol[1].upper()
  number=vol[2] if vol else slug
  pub='IDW Publishing' if 'idw-publishing' in url else 'DC Comics' if '/dc-comics/' in url else 'BOOM! Studios'
  uid=run+'-'+number
  records[uid]=dict(id=uid,run=series,runId=run,name=name,number=number,publisher=pub,writers=crew(cells[-2]),artists=crew(cells[-1]),date=date[0].split('/')[-1],price=price[0].strip() if price else None,source=urljoin('https://comicbookroundup.com',url),covers=[pic[0]],publisherSources=[])
def key(pic):
 f=re.sub('[^a-z0-9]','',pic.split('/')[-1].lower())
 for prefix,show in [('mmprtmntiii','mighty-morphin-power-rangers-teenage-mutant-ninja-turtles-iii'),('mmprtmntii','mighty-morphin-power-rangers-teenage-mutant-ninja-turtles-ii'),('mmprtmnt','mighty-morphin-power-rangers-teenage-mutant-ninja-turtles'),('powerrangersprime','power-rangers-prime-2024'),('prprime','power-rangers-prime-2024'),('mightyMorphin'.lower(),'mighty-morphin-2020'),('powerrangersuniverse','power-rangers-universe'),('rangeracademy','ranger-academy-2023'),('powerrangers','power-rangers-2020'),('mmpr','mighty-morphin-power-rangers')]:
  match=re.search(prefix+r'(\d{1,3})(?:cover|cvr|second|2nd|3rd|4th)',f)
  if match:
   n=int(match[1])
   if prefix=='mmpr':show+='-2022' if n>=100 else '-2016'
   return show+'-'+str(n)
for p in sorted((root/'posts').glob('*')):
 d=html.parse(str(p))
 for u in d.xpath('//img/@src'):
  u=u.replace('dev-temp-boom-2.pantheonsite.io','www.boom-studios.com')
  if 'boom-studios.com/wp-content/uploads/' not in u or not re.search('cover|_cvr',u,re.I) or re.search('interior|header|newsblock',u,re.I):continue
  item=records.get(key(u))
  if not item:continue
  if u not in item['covers']:item['covers'].append(u)
  ref='https://www.boom-studios.com/archives/'+p.name+'/'
  if ref not in item['publisherSources']:item['publisherSources'].append(ref)
out=sorted(records.values(),key=lambda x:x['date'],reverse=True)
print(len(out),sum(len(x['covers']) for x in out),len(set(x['runId'] for x in out)),Counter(x['publisher'] for x in out))
print([(x['name'],x['date']) for x in out[:3]])
print([(x['runId'],len(x['covers'])) for x in out if x['number']=='122'])
Path('packages/data/issues.json').write_text(json.dumps(out,ensure_ascii=False,separators=(',',':')))
