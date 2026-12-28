# 把寫作稿裡的藝人介紹轉成藝人介紹產線的檔（名冊、研究稿、成品、progress）。python3 14-intros.py ar-d-969 1
# 之後：cd desc-tools && node qa-artist.mjs out ar-d-969；repo 根 node scripts/build-artist-intros.mjs
import json,glob,sys,os,unicodedata,re
H=os.path.dirname(os.path.abspath(__file__))+'/';R=os.path.abspath(H+'../..')+'/';AR,b=sys.argv[1],sys.argv[2]
n=lambda s:unicodedata.normalize('NFC',s).strip().lower();J=lambda f,d={}:json.load(open(H+f)) if os.path.exists(H+f) else d
FX,DR=J('fix.json'),J('drop.json');T='newtone-20261228'
I={}
for f in glob.glob(R+'data/artist-intros/[0-9]*.json'): I.update(json.load(open(f))['entries'])
P=R+'desc-tools/batches/artist/progress.json';raw=open(P).read();pro=json.loads(raw);Q={k for x in pro['batches'] if x['batch']!=AR for k in x['keys']}
RS={x['n']:x for f in glob.glob(H+f'research/b{b}-*.json') for x in json.load(open(f))};W=[x for f in sorted(glob.glob(H+f'write/b{b}-*.json')) for x in json.load(open(f))]
seed=json.load(open(R+'seed_cards.json'));ro,res,out,skip={},[],[],[]
sc=lambda a:'latin' if not re.search('[\u3040-\u30ff\u4e00-\u9fff]',a) else 'ja'
for x in W:
    if not x.get('intro'): continue
    r=RS[x['n']];a=FX.get(str(x['n']),{}).get('artist') or x['artist'];k=n(a);C=[c for c in seed if n(c[0])==k]
    if not C or (k in I and k not in ro and not any(z['batch']==AR and k in z['keys'] for z in pro['batches'])) or k in Q or k in ro: skip.append(a);continue
    ys=[c[6] for c in C if c[6]];src=[u for u in dict.fromkeys([*x['introSources'],*[f.get('src') for f in r['artistInfo']['facts']]]) if u and u.startswith('http')]
    ro[k]=dict(key=k,name=a,variants=None,cards=len(C),tier='D',mainGenre=C[0][5][0] if C[0][5] else 'electronic',yearMin=min(ys),yearMax=max(ys),script=sc(a),collab=bool(re.search(r' & |, | x ',a)),sampleAlbums=[c[0]+'｜'+c[1] for c in C[:4]],shard=None,addedBy=T)
    sl={s:dict(status='none',facts=[]) for s in('origin','sound','legacy','era')}
    for f in r['artistInfo']['facts']: q=sl[f.get('slot') if f.get('slot') in sl else 'era'];q['status']='gap';q['facts'].append({'f':f['text'],'src':f.get('src'),**({'src2':f['src2']} if f.get('src2') else {'single':True}),'from':'new'})
    st='full' if len(x['intro'])>160 else 'thin';res.append(dict(key=k,name=a,slots=sl,milestones=[],conflicts=[],pubIssues=[],searches=0,status=st,notes='與專輯研究同一趟查（'+T+'）。'));out.append(dict(key=k,name=a,status=st,intro=x['intro'],src=src[:6] if len(src)>1 else src+[RS[x['n']]['year'].get('src') or ''] if src else []))
D=R+'desc-tools/batches/artist/'
w=lambda f,o:open(f,'w').write(json.dumps(o,ensure_ascii=False,indent=1)+'\n')
w(R+f'batch-progress/artist-intro/roster-newtone-{AR}.json',dict(generatedAt='2026-12-28',source=T,addedBy=T,artists=len(ro),entries=list(ro.values())))
open(D+f'cut/{AR}.txt','w').write('\n'.join(ro)+'\n');w(D+f'research/{AR}-g1.json',res);w(D+f'output/{AR}-out-1.json',out)
w(D+f'facts/{AR}-facts.json',[dict(key=k,name=v['name'],poolAlbums=v['sampleAlbums'],research=[],published=[]) for k,v in ro.items()])
pro['batches']=[z for z in pro['batches'] if z['batch']!=AR]+[dict(batch=AR,tier='D',genres=['newtone'],keys=list(ro),state='published',reviewFixes=0,note=f'Newtone downtempo 名單第 {b} 批的藝人，與專輯研究同一趟查寫，主線逐位審')]
open(P,'w').write(json.dumps(pro,ensure_ascii=False,indent=1)+('\n' if raw.endswith('\n') else ''))
print(AR,len(ro),'位；略過（已有介紹或卡沒上架）',skip)
