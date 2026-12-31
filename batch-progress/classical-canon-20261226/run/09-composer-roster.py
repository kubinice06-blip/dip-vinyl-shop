# 作曲家介紹批的名冊與卡單：python3 09-composer-roster.py 958 [每批人數=40] [--write]
# 收 data/composers.txt 裡「站上還沒有介紹、也沒在排隊」而且真的有卡（seed 或 cards.json）的作曲家，照張數多到少切批。
# 不加 --write 只列出來看。
import json,glob,re,sys,unicodedata
R='/home/user/dip-vinyl-shop/';H=R+'batch-progress/classical-canon-20261226/run/';T='classical-canon-20261226'
first=int(sys.argv[1]);size=int(sys.argv[2]) if len(sys.argv)>2 and sys.argv[2].isdigit() else 40;W='--write' in sys.argv
n=lambda s:unicodedata.normalize('NFC',s).strip().lower()
who={}
for l in open(R+'data/composers.txt',encoding='utf8'):
    l=l.strip()
    if not l or l.startswith('#'): continue
    p=(l.split('|')+['']*6)[:6]
    who[p[0]]=dict(full=p[1] or p[0],zh=p[2],era=p[3],alias=[a.strip() for a in p[4].split(';') if a.strip()])
I={}
for f in glob.glob(R+'data/artist-intros/[0-9]*.json'): I.update(json.load(open(f,encoding='utf8'))['entries'])
P=R+'desc-tools/batches/artist/progress.json';raw=open(P,encoding='utf8').read();pro=json.loads(raw)
mine={f'ar-d-{first+i}' for i in range(40)}
Q={k for b in pro['batches'] if b['batch'] not in mine for k in b['keys']}
seed=[c+[None]*(9-len(c)) for c in json.load(open(R+'seed_cards.json',encoding='utf8'))]
C=json.load(open(H+'cards.json',encoding='utf8'));NM=json.load(open(H+'name-fix.json',encoding='utf8'));inseed={(n(c[0]),n(c[1])) for c in seed}
rows=[(c[0],c[1],c[7] or '',c[6],c[2] or 0) for c in seed if c[7]]
for c in C:
    a=NM.get(str(c['n']),{}).get('artist') or c['artist'];b=NM.get(str(c['n']),{}).get('album') or c['album']
    if (n(a),n(b)) not in inseed: rows.append((a,b,' / '.join(c.get('comp') or []),c.get('py'),3))
ro={}
for a,b,cs,y,cl in rows:
    for s in cs.split(' / '):
        w=who.get(s.strip())
        if not w: continue
        k=n(w['full'])
        if k in I or k in Q: continue
        e=ro.setdefault(k,dict(key=k,name=w['full'],zh=w['zh'],era=w['era'],variants=w['alias'] or None,cards=0,tier='D',mainGenre='classical',yearMin=9999,yearMax=0,script='zh' if re.search('[\u4e00-\u9fff]',w['full']) else 'latin',classicalPerformer=False,collab=False,composer=True,_s=[],shard=None,addedBy=T))
        e['cards']+=1;e['_s'].append((cl,f'{a}｜{b}',dict(album=b,year=y,genres=['classical'],composer=cs,performer=a)));e['yearMin']=min(e['yearMin'],y or 9999);e['yearMax']=max(e['yearMax'],y or 0)
L=sorted(ro.values(),key=lambda e:(-e['cards'],e['key']))
for e in L:
    t=sorted(e.pop('_s'),key=lambda t:-t[0]);e['sampleAlbums']=[x[1] for x in t[:3]];e['_p']=[x[2] for x in t[:25]]
print('缺介紹的作曲家',len(L),'位；已有',sum(n(w['full']) in I for w in who.values()),'；排隊中',sum(n(w['full']) in Q and n(w['full']) not in I for w in who.values()))
for i in range(0,len(L),size):
    B=f'ar-d-{first+i//size}';part=L[i:i+size];print(B,len(part),'、'.join(e['zh'] or e['name'] for e in part))
    if not W: continue
    json.dump([dict(key=e['key'],name=e['name'],tier='D',cards=e['cards'],mainGenre='classical',yearRange=[e['yearMin'],e['yearMax']],script=e['script'],collab=False,classicalPerformer=False,composerIntro=True,zh=e['zh'],era=e['era'],poolAlbums=e.pop('_p'),stats={},slotsHint={},research=[],published=[]) for e in part],open(R+f'desc-tools/batches/artist/facts/{B}-facts.json','w',encoding='utf8'),ensure_ascii=False,indent=1)
    json.dump(dict(generatedAt='2026-12-26',source='data/composers.txt',addedBy=T,artists=len(part),entries=part),open(R+f'batch-progress/artist-intro/roster-composers-{B}.json','w',encoding='utf8'),ensure_ascii=False,indent=1)
    open(R+f'desc-tools/batches/artist/cut/{B}.txt','w',encoding='utf8').write('\n'.join(e['key'] for e in part)+'\n')
    pro['batches']=[b for b in pro['batches'] if b['batch']!=B]+[dict(batch=B,tier='D',genres=['classical'],keys=[e['key'] for e in part],state='cut',note='古典作曲家介紹（店主 2026-12-26「作曲家的介紹也要比照之前寫音樂家介紹的方式」）')]
if W: open(P,'w',encoding='utf8').write(json.dumps(pro,ensure_ascii=False,indent=1)+('\n' if raw.endswith('\n') else ''))
