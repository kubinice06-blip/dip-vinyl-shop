# 演出者介紹批的名冊與卡單：python3 06-roster.py ar-d-945 1,2  （收這幾批裡站上還沒有介紹、也沒在排隊的演出者；卡片還沒進 seed 時用 cards.json 補卡池專輯）
import json,glob,re,sys,unicodedata
R='/home/user/dip-vinyl-shop/';H=R+'batch-progress/classical-canon-20261226/run/';B=sys.argv[1];bs={int(x) for x in sys.argv[2].split(',')};T='classical-canon-20261226'
n=lambda s:unicodedata.normalize('NFC',s).strip().lower()
JA='舘野|田部|五嶋|村治|中村|野島|反田|藤田|角野|小林|庄司|西崎|鮫島|米良|山下|吉野|朝比奈|佐渡|小澤';KO='白建宇|金本索里|張漢娜|鄭京和|趙成珍|孫烈音|姜珠美'
sc=lambda a:'latin' if not re.search('[\u3040-\u30ff\u4e00-\u9fff]',a) else 'ja' if re.search('[\u3040-\u30ff]|'+JA,a) else 'ko' if re.search(KO,a) else 'zh'
I={}
for f in glob.glob(R+'data/artist-intros/[0-9]*.json'): I.update(json.load(open(f,encoding='utf8'))['entries'])
P=R+'desc-tools/batches/artist/progress.json';raw=open(P,encoding='utf8').read();pro=json.loads(raw);Q={k for b in pro['batches'] if b['batch']!=B for k in b['keys']}
C=json.load(open(H+'cards.json',encoding='utf8'));NM=json.load(open(H+'name-fix.json',encoding='utf8'));YR=json.load(open(H+'year-fix.json',encoding='utf8')) if glob.glob(H+'year-fix.json') else {}
res={}
for f in glob.glob(H+'research/*.json'):
    for x in json.load(open(f,encoding='utf8')): res[x['i']]=x
seed=[c+[None]*(9-len(c)) for c in json.load(open(R+'seed_cards.json',encoding='utf8'))]
ro={}
for c in C:
    a=NM.get(str(c['n']),{}).get('artist') or c['artist'];k=n(a)
    if c['b'] not in bs or k in I or k in Q: continue
    y=(YR.get(str(c['n'])) or [None])[0] or ((res.get(c['n']) or {}).get('year') or {}).get('value') or c.get('py')
    e=ro.setdefault(k,dict(key=k,name=a,variants=None,cards=0,tier='D',mainGenre='classical',yearMin=y,yearMax=y,script=sc(a),classicalPerformer=True,collab=bool(re.search(r' & |, ',a)),composer=False,sampleAlbums=[],shard=None,addedBy=T))
    e['cards']+=1;e['sampleAlbums'].append(a+'｜'+(NM.get(str(c['n']),{}).get('album') or c['album']));e['yearMin']=min(e['yearMin'] or 9999,y or 9999);e['yearMax']=max(e['yearMax'] or 0,y or 0)
for k,e in ro.items():
    for c in seed:
        if n(c[0])==k: e['cards']+=1;e['yearMin']=min(e['yearMin'],c[6] or 9999);e['yearMax']=max(e['yearMax'],c[6] or 0)
L=list(ro.values())
json.dump(dict(generatedAt='2026-12-26',source=T,addedBy=T,artists=len(L),entries=L),open(R+f'batch-progress/artist-intro/roster-canon-{B}.json','w',encoding='utf8'),ensure_ascii=False,indent=1)
open(R+f'desc-tools/batches/artist/cut/{B}.txt','w',encoding='utf8').write('\n'.join(ro)+'\n')
pro['batches']=[b for b in pro['batches'] if b['batch']!=B]+[dict(batch=B,tier='D',genres=['classical'],keys=list(ro),state='cut',note=f'古典名曲名家補齊第 {sys.argv[2]} 批的演出者')]
open(P,'w',encoding='utf8').write(json.dumps(pro,ensure_ascii=False,indent=1)+('\n' if raw.endswith('\n') else ''))
print(B,len(L),[e['name'] for e in L])
