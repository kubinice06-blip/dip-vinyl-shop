# 卡片盤名 vs Apple 盤名：python3 names.py 5
import json,sys,os,urllib.request
H=os.path.dirname(os.path.abspath(__file__)); C=[c for c in json.load(open(H+'/cards.json')) if c['b']==int(sys.argv[1])]
def g(u): return json.load(urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'dip-vinyl-shop/1.0'}),timeout=40))['results']
R={x['collectionId']:x for x in g('https://itunes.apple.com/lookup?country=tw&id='+','.join(str(c['cid']) for c in C)) if x.get('collectionId')}
for c in C:
    a=R.get(c['cid'],{}); print(c['n'],c['artist'][:40],'|',c['album'],'\n      →',a.get('collectionName'),'|',a.get('releaseDate','')[:10],a.get('trackCount'),(a.get('copyright') or '')[:56])
