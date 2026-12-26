# 身分第二輪：第一輪沒對到 release-group 的，用「作曲家＋曲名關鍵字＋演出者」放寬查，按軌數／字詞／演出者評分。自動收高分，其餘列候選給主線挑。
#   python3 03-ident2.py 1,2   → 寫回 data/ident.json 的 rg（how=search）；候選寫 data/ident2.json
import json,re,os,sys,time,importlib.util,unicodedata,urllib.parse
H=os.path.dirname(os.path.abspath(__file__)); D=H+'/../data/'; F2=D+'ident2.json'
import urllib.request
UA='dip-vinyl-shop/1.0 (+https://dipvinyl.tw)'
norm=lambda s:re.sub(r'\s+',' ',re.sub(r'[^a-z0-9 ]',' ',''.join(c for c in unicodedata.normalize('NFKD',(s or '').replace('ø','o').replace('Ø','O').replace('ł','l').lower()) if not unicodedata.combining(c)))).strip()
def mb(u):
    for i in range(4):
        time.sleep(1.1)
        try: return json.loads(urllib.request.urlopen(urllib.request.Request('https://musicbrainz.org/ws/2/'+u,headers={'User-Agent':UA}),timeout=25).read())
        except Exception as e:
            if getattr(e,'code',0) in (400,404): return {}
            time.sleep(2*i+1)
    return {}
STOP=set('the a an of and et de la le in for with from to op no nos vol volume edition remastered major minor flat sharp works complete music suite suites symphony symphonies concerto concertos sonata sonatas original soundtrack great recordings century legendary eloquence hob bwv rv k'.split())
C=[c for c in json.load(open(H+'/cards.json')) if c['b'] in {int(x) for x in sys.argv[1].split(',')}]; V={str(e['rec']['cid']):e['rec'] for e in json.load(open(D+'verified.json'))}
I2=json.load(open(F2)) if os.path.exists(F2) else {}; t0=time.time()
R=json.load(open(D+'ident.json'))
for c in C:
    k=str(c['cid']); 
    if R.get(k,{}).get('rg') or k in I2: continue
    v=V[k]; last=[norm(re.sub(r'[\u3000-\uffff]','',p)).split()[-1] for p in (c['people'] or [c['artist']]) if norm(re.sub(r'[\u3000-\uffff]','',p))][:2]
    if not last: last=norm(v['aa']).split()[-1:]
    W=[w for w in dict.fromkeys(norm(re.sub(r'\(.*?\)|\[.*?\]','',v['an'])+' '+c['album']).split()) if w not in STOP and len(w)>2 and w not in last][:7]
    cand={}
    cjk=re.findall(r'[\u3040-\u9fff]{2,}',c['artist']+' '+c['album']+' '+v['an'])
    for q in ([f"release:({' '.join(W)}) AND (artist:{l} OR creditname:{l})" for l in last] if last and W else [f'release:"{x}" OR artist:"{x}"' for x in dict.fromkeys(cjk[:3])]):
        for x in (mb('release/?'+urllib.parse.urlencode(dict(query=q,fmt='json',limit=25))).get('releases') or []):
            g=x['release-group']; T=set(norm(x['title']+' '+' '.join(a['name'] for a in x.get('artist-credit',[]))).split()); ov=sum(1 for w in W if w in T)/max(1,len(W)); s=ov*6+(4 if x.get('track-count')==c['tracks'] else 1.5 if abs((x.get('track-count') or 0)-c['tracks'])<=1 else 0)+(1 if c.get('py') and str(c['py']) in (x.get('date') or '') else 0)
            o=cand.get(g['id']); r=dict(s=round(s,1),rg=g['id'],rel=x['id'],t=x['title'],a=' '.join(a['name'] for a in x.get('artist-credit',[])),d=x.get('date'),n=x.get('track-count'),lab=((x.get('label-info') or [{}])[0].get('label') or {}).get('name'))
            if not o or r['s']>o['s']: cand[g['id']]=r
    L=sorted(cand.values(),key=lambda r:-r['s'])[:6]; I2[k]=dict(n=c['n'],W=W,last=last,cand=L)
    auto=L and L[0]['s']>=8 and (len(L)<2 or L[0]['s']-L[1]['s']>=1)
    print(c['n'],c['artist'][:18],'|',v['an'][:50],c['tracks'],'→','自動' if auto else '挑',' ‖ '.join(f"{r['s']} {r['t'][:46]} [{r['a'][:34]}] {r['d']} {r['n']}軌 {r['lab']}" for r in L[:1 if auto else 4]),flush=True)
    I2[k]['auto']=bool(auto); json.dump(I2,open(F2,'w'),ensure_ascii=False)
print('完成',f'{time.time()-t0:.0f}s')
