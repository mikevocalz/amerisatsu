"""Convert a downloaded Ranger Archive API snapshot into public catalog metadata."""
import hashlib
import json
from pathlib import Path
import sys
from zipfile import ZipFile

data = Path(__file__).resolve().parents[2] / 'packages/data'
archive = ZipFile(sys.argv[1])

def read(url):
    return json.loads(archive.read(url.lstrip('/')))

def write(name, items):
    (data / (name+'.json')).write_text(json.dumps(items,ensure_ascii=False,separators=(',',':'))+'\n')

def collection(url):
    while url:
        page=read(url)
        yield from page['results']
        url=page.get('next')

def episode(e):
    return [e.get('episode_number',e.get('number')),e['name'],e.get('air_date') or e.get('date'),e['page'],e.get('source') or e['sources'][0]]

def topic(key,name,year,page,description,source,cover=None,parent=None,episodes=None):
    topics.append(dict(id=key,name=name,year=year,page=page,description=description,source=source,cover=cover,parent=parent,episodes=episodes or []))

def credit(person,role,series,source,page):
    if not role or not person:return
    uid=hashlib.sha256(json.dumps([person,role,series],ensure_ascii=False).encode()).hexdigest()[:24]
    roles[uid]=dict(id=uid,person=person,role=role,series=series,source=source,page=page)

topics=[]
roles={}
seasons=sorted((read(x['url']) for x in collection('/api/v1/seasons.json')),key=lambda s:s['id'])
covers=json.loads((data/'covers.json').read_text())
topic('power-rangers','Power Rangers','1993–2023','/eras/','Follow the teams from Angel Grove to Cosmic Fury across thirty television seasons.',seasons[0]['sources'][0],covers['s01'])
for s in seasons:
    episodes=[episode(read(x['url'])) for x in collection('/api/v1/seasons/'+s['id']+'/episodes.json')]
    topic(s['id'],s['name'],s.get('year'),s['page'],s['description'],s['sources'][0],covers.get(s['id']),'power-rangers',sorted(episodes))
for item in collection('/api/v1/actors.json'):
    actor=read(item['url'])
    for c in actor.get('credits',[]):
        if c.get('seasons'):
            credit(actor['name'],c['label'],'power-rangers',c.get('source') or actor['sources'][0],actor['page'])
for item in read('/api/v1/tokusatsu/index.json')['results']:
    if item['id']=='power-rangers' or 'film' in item['type'].lower() or item['type']=='Live show':continue
    s=read(item['url'])
    key=s['id']
    cover=s.get('cover')
    if cover and cover.startswith('/'):cover=s.get('original_cover')
    topic(key,s['name'],s['years'],s['page'],s['description'],s['sources'][0],cover)
    for chapter in s.get('seasons',[]):
        entry=read(chapter['url'])
        episodes=[episode(read(x['url'])) for x in entry['episodes']]
        topic(key+'-s'+str(chapter['number']),chapter['name'],s['years'],chapter['page'],'',s['sources'][0],cover,key,episodes)
    if s.get('collections',{}).get('actors'):
        for ref in collection(s['collections']['actors']['url']):
            actor=read(ref['url'])
            for role in actor.get('roles',[]):
                if role['series']['id']==key:
                    credit(actor['name'],role['name'],key,role['source'],actor['page'])
assert len({t['id'] for t in topics})==len(topics)
assert len([t for t in topics if t['parent']=='power-rangers'])==30
assert len(roles)>600
write('topics',topics)
write('roles',list(roles.values()))
print(len(topics),'topics,',sum(len(t['episodes']) for t in topics),'episodes,',len(roles),'performer and role links')
