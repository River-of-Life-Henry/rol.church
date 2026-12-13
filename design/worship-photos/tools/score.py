# Score labeled Facebook photos for worship / preaching / sanctuary content.
# usage: python3 score.py <export_dir>   -> <export_dir>/cands.json, newest first:
#   [date, file, score, 'in'|'out']   ('out' = outdoor labels like Park/Tent/Grass)
# A photo is a candidate at score >= 4. The score only shortlists: every pick was checked by eye.
import json, sys, collections
d = sys.argv[1]
L = json.load(open(f'{d}/labels.json')); idx = json.load(open(f'{d}/index.json'))
W={'Church':3,'Altar':3,'Prayer':3,'Concert':3,'Stage':2,'Music':2,'Musician':2,'Musical Instrument':2,'Guitar':2,'Piano':2,'Drum':2,'Microphone':2,'Singing':3,'Performer':2,'Dancing':2,'Applause':2,'Audience':2,'Crowd':1,'Lecture':2,'Speech':2,'Seminar':1,'Hall':1,'Auditorium':2,'Theater':1,'Projection Screen':2,'Spotlight':1,'Bench':1}
OUT={'Park','Tent','Outdoors','Grass','Lawn','Yard','Field'}
BAD={'Text':0,'Advertisement':-3,'Poster':-3,'Publication':-2,'Food':-2,'Meal':-2,'Wedding':-1}
rows=[]
for p in idx:
    l=L.get(p['id'],{}).get('labels',{}); s=sum(w for k,w in W.items() if k in l)+sum(w for k,w in BAD.items() if k in l)
    outdoor=bool(OUT & set(l)); 
    if L.get(p['id'],{}).get('people',0)>=3 and ('Crowd' in l or 'Audience' in l): s+=1
    if s>=4: rows.append((p['created_time'][:10],p['file'],s,'out' if outdoor else 'in'))
rows.sort(reverse=True)
json.dump(rows,open(f'{d}/cands.json','w'))
print(len(rows)); import collections; print(collections.Counter(r[0][:4] for r in rows))
