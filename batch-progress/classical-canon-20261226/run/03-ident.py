# 身分：條碼（圖檔名／Deezer／Spotify）→ MusicBrainz release → release-group、錄音日期地點。結果 data/ident.json（逐筆存，可續跑）
#   python3 03-ident.py [批次,…]
import json,re,os,sys,time,subprocess,threading,unicodedata,urllib.request,urllib.parse
from concurrent.futures import ThreadPoolExecutor
H=os.path.dirname(os.path.abspath(__file__)); D=H+'/../data/'; F=D+'ident.json'; UA='dip-vinyl-shop/1.0 (+https://dipvinyl.tw)'
R=json.load(open(F)) if os.path.exists(F) else {}; C=json.load(open(H+'/cards.json')); V={str(e['rec']['cid']):e['rec'] for e in json.load(open(D+'verified.json'))}
want={int(x) for x in sys.argv[1].split(',')} if len(sys.argv)>1 else set(range(1,15)); C=[c for c in C if c['b'] in want]
norm=lambda s:re.sub(r'\s+',' ',re.sub(r'[^a-z0-9 ]',' ',''.join(c for c in unicodedata.normalize('NFKD',(s or '').lower()) if not unicodedata.combining(c)))).strip()
def js(u,h={},tries=3):
    for i in range(tries):
        try: return json.loads(urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':UA,**h}),timeout=25).read())
        except urllib.error.HTTPError as e:
            if e.code==404: return None
            w=int(e.headers.get('Retry-After') or 3)+1
            if w>60: raise SystemExit(f'限流 {w} 秒：{u[:60]}')
            time.sleep(w)
        except Exception: time.sleep(2)
    return None
NOSP=os.environ.get('NOSP')   # Spotify 限流時（Retry-After 動輒一天）設 NOSP=1，只靠圖檔條碼／Deezer／MusicBrainz
tok='' if NOSP else json.loads(subprocess.run('curl -s -X POST https://accounts.spotify.com/api/token -d grant_type=client_credentials',shell=True,capture_output=True,text=True).stdout)['access_token']; SH={'Authorization':'Bearer '+tok}
Lk={'sp':threading.Lock(),'mb':threading.Lock(),'dz':threading.Lock()}; last={'sp':0,'mb':0,'dz':0}
def slow(k,g):
    with Lk[k]:
        w=last[k]+g-time.time()
        if w>0: time.sleep(w)
        last[k]=time.time()
def sp(u):
    if NOSP: return None
    slow('sp',0.25); return js('https://api.spotify.com/v1/'+u,SH)
def mb(u): slow('mb',1.15); return js('https://musicbrainz.org/ws/2/'+u)
def one(c):
    k=str(c['cid']); r=R.get(k,{}); v=V[k]
    if r.get('done'): return c,r
    m=re.search(r'/0*(\d{11,14})(?:_cover)?(?:\.rgb)?\.jpg/',v['img']); upc=m.group(1).lstrip('0') if m else ''
    if not upc and c.get('dz'):
        slow('dz',0.2); d=js(f"https://api.deezer.com/album/{c['dz']}") or {}; upc=(d.get('upc') or '').lstrip('0'); r['dzdate']=d.get('release_date')
    s=None
    if upc:
        for u in dict.fromkeys([upc,upc.zfill(12),upc.zfill(13)]):
            s=((sp('search?'+urllib.parse.urlencode(dict(q='upc:'+u,type='album',market='TW',limit=1))) or {}).get('albums') or {}).get('items') or None
            if s: break
    if not s:
        an=v['an']; per=c['people'][0] if c['people'] else c['artist']; q=re.sub(r'\(.*?\)|\[.*?\]','',an).strip()[:70]
        I=((sp('search?'+urllib.parse.urlencode(dict(q=f'{q} {per}'[:110],type='album',market='TW',limit=10))) or {}).get('albums') or {}).get('items') or []
        s=[x for x in I if x and x['total_tracks']==c['tracks'] and len(set(norm(x['name']).split())&set(norm(an).split()))>=max(1,len(set(norm(an).split()))//2)][:1]
    if s:
        a=sp('albums/'+s[0]['id']+'?market=TW') or {}; r.update(sp=s[0]['id'],spname=s[0]['name'],spart=[x['name'] for x in s[0]['artists']],spn=s[0]['total_tracks'],spdate=s[0]['release_date'],splab=a.get('label'),spimg=(a.get('images') or [{}])[0].get('url')); upc=upc or ((a.get('external_ids') or {}).get('upc') or '').lstrip('0')
    r['upc']=upc
    rel=None
    if upc:
        j=mb('release/?'+urllib.parse.urlencode(dict(query='barcode:(%s)'%' OR '.join(dict.fromkeys([upc,upc.zfill(12),upc.zfill(13)])),fmt='json',limit=5))); L=(j or {}).get('releases') or []
        if L: rel=L[0]['id']; r['how']='barcode'
    if not rel:
        last_=norm(re.sub(r'[\u3000-\uffff]','',(c['people'] or [c['artist']])[0])).split(); q=' AND '.join(x for x in norm(re.sub(r'\(.*?\)|\[.*?\]','',v['an'])).split() if len(x)>2)[:160]
        j=mb('release/?'+urllib.parse.urlencode(dict(query=f'release:({q}) AND (artist:{last_[-1]} OR creditname:{last_[-1]})' if last_ else f'release:({q})',fmt='json',limit=8))); L=(j or {}).get('releases') or []; r['cand']=[[x['id'],x['release-group']['id'],x['title'],' '.join(a['name'] for a in x.get('artist-credit',[])),x.get('date'),x.get('track-count'),x.get('score')] for x in L]
        good=[x for x in L if x.get('track-count')==c['tracks'] and x.get('score',0)>=70]
        if good: rel=good[0]['id']; r['how']='title+tracks'
    if rel:
        x=mb(f'release/{rel}?inc=release-groups+recordings+artist-credits+labels+recording-level-rels+place-rels+area-rels+artist-rels&fmt=json') or {}; g=x.get('release-group') or {}
        rec=set()
        for md in x.get('media',[]):
            for t in md.get('tracks') or []:
                for q in (t.get('recording') or {}).get('relations',[]):
                    if q.get('type')=='recorded at' or q.get('begin'): rec.add((q.get('type'),q.get('begin'),q.get('end'),((q.get('place') or q.get('area') or q.get('artist') or {}).get('name'))))
        r.update(rel=rel,rg=g.get('id'),rgtitle=g.get('title'),rgtype=g.get('primary-type'),rgsec=g.get('secondary-types'),rgdate=g.get('first-release-date'),reltitle=x.get('title'),relart=' '.join(a['name'] for a in x.get('artist-credit',[])),rec=[list(t) for t in sorted(rec,key=str) if t[0] in ('recorded at','recorded in','conductor','performing orchestra','instrument','vocal','engineer')][:14])
    r['done']=1; return c,r
t0=time.time()
with ThreadPoolExecutor(4) as ex:
    for i,(c,r) in enumerate(ex.map(one,C)):
        R[str(c['cid'])]=r; print(c['n'],c['artist'][:20],'|',c['album'][:34],'→',r.get('how'),r.get('rgdate'),r.get('sp','無SP')[:6],r.get('upc'),f'{time.time()-t0:.0f}s',flush=True)
        if i%10==9: json.dump(R,open(F,'w'),ensure_ascii=False)
json.dump(R,open(F,'w'),ensure_ascii=False); print('完成',len(C),'有 rg',sum(1 for c in C if R[str(c['cid'])].get('rg')),'有 SP',sum(1 for c in C if R[str(c['cid'])].get('sp')))
