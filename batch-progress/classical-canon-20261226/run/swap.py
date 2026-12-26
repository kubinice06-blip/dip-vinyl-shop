# 換碟／改名：改 cards.json（換碟時連 Apple 資料一起換）。python3 swap.py '{"137":{"cid":1648302658,"album":"…","comp":["…"]},"129":{"album":"…"}}'
import json,sys,os,urllib.request
H=os.path.dirname(os.path.abspath(__file__)); P=H+'/cards.json'; Q=H+'/../data/compen.json'
def g(u): return json.load(urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'dip-vinyl-shop/1.0'}),timeout=40))['results']
C=json.load(open(P)); E=json.load(open(Q)); ed=json.loads(sys.argv[1])
for c in C:
    x=ed.get(str(c['n']))
    if not x: continue
    old=(c['artist'],c['album'],c['cid'])
    if x.get('cid') and x['cid']!=c['cid']:
        R=g(f"https://itunes.apple.com/lookup?id={x['cid']}&entity=song&country=tw&limit=200"); a=R[0]; s=[t for t in R[1:] if t.get('kind')=='song']
        f=H+f"/../data/covers/{c['n']}.jpg"; os.path.exists(f) and os.remove(f)  # 舊封面快取清掉，covers.py 會重抓
        c.update(cid=x['cid'],tracks=len(s),c=a.get('copyright'),py=int((a.get('releaseDate') or '0')[:4]) or None,dz=None,img=a['artworkUrl100'].replace('100x100','600x600'),url=a['collectionViewUrl'].split('?')[0])
        E[str(x['cid'])]={'cc':None,'t':[[t['trackName'],'','',t['artistName']] for t in s]}
    for k in ('artist','album','comp','lab','works','people'):
        if k in x: c[k]=x[k]
    if 'comp' in x: c['ncomp']=len(x['comp'])
    print(c['n'],old,'→',(c['artist'],c['album'],c['cid'],c['tracks'],c['c'],c['comp']))
json.dump(C,open(P,'w'),ensure_ascii=False); json.dump(E,open(Q,'w'),ensure_ascii=False)
