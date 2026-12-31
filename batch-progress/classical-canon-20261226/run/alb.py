# Apple 專輯逐軌：python3 alb.py <collectionId> [國] …  印盤名、版權、曲目、演出者、作曲家（lookup，不用 search）
import json,sys,urllib.request
def g(u): return json.load(urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'dip-vinyl-shop/1.0'}),timeout=40))['results']
for i in sys.argv[1:]:
    r=g(f'https://itunes.apple.com/lookup?id={i}&entity=song&country=tw&limit=200')
    if not r: print(i,'無'); continue
    a=r[0]; print('==',i,a.get('collectionName'),'|',a.get('artistName'),'|',a.get('copyright'),'|',a.get('trackCount'),a.get('releaseDate','')[:10]); print('  ',a.get('artworkUrl100','').replace('100x100','600x600'))
    for t in r[1:]:
        if t.get('kind')=='song': print('  ',t.get('trackNumber'),t['trackName'][:90],'|',t['artistName'][:60],'|',round(t.get('trackTimeMillis',0)/60000,1))
