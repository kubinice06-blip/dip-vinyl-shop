# MusicBrainz 臨時查：python3 mb.py q "suppe overtures" paray 〔片名字詞 演出者〕…｜python3 mb.py t <release-group id>…（印最早一版的曲目）
import sys,json,time,re,urllib.parse,urllib.request
UA='dip-vinyl-shop/1.0 (+https://dipvinyl.tw)'
def mb(u):
    for i in range(4):
        time.sleep(1.1)
        try: return json.loads(urllib.request.urlopen(urllib.request.Request('https://musicbrainz.org/ws/2/'+u,headers={'User-Agent':UA}),timeout=25).read())
        except Exception as e:
            if getattr(e,'code',0) in (400,404): return {}
            time.sleep(2*i+1)
    return {}
if __name__=='__main__':
    m,a=sys.argv[1],sys.argv[2:]
    if m=='q':
        for t,p in zip(a[::2],a[1::2]):
            G={}
            for x in mb('release/?'+urllib.parse.urlencode(dict(query=f'release:({t}) AND (artist:({p}) OR creditname:({p}))',fmt='json',limit=40))).get('releases') or []:
                g=x['release-group']; G.setdefault(g['id'],[g,[]])[1].append((x.get('date') or '?',x.get('track-count'),((x.get('label-info') or [{}])[0].get('label') or {}).get('name'),x['title'][:70],' '.join(c['name'] for c in x.get('artist-credit',[]))[:70]))
            print('==',t,'｜',p)
            for i,(g,r) in list(G.items())[:9]: r.sort(key=str); print('  ',i,g.get('primary-type'),g.get('secondary-types') or '',' ‖ '.join(f'{d} {n}軌 {l} 《{tt}》{c}' for d,n,l,tt,c in r[:2]),f'（{len(r)} 版）')
    else:
        for g in a:
            d=mb(f'release?release-group={g}&inc=recordings+artist-credits+labels&fmt=json&limit=25'); R=sorted(d.get('releases') or [],key=lambda r:r.get('date') or '9')
            if not R: print(g,'無'); continue
            r=R[0]; print('==',g,r['title'],r.get('date'),[ (l.get('label') or {}).get('name') for l in r.get('label-info',[])],len(R),'版',r.get('barcode'))
            for md in r['media']:
                for t in (md.get('tracks') or [])[:45]: print('    ',t['number'],t['title'][:80],'·',''.join(c['name']+c.get('joinphrase','') for c in t.get('artist-credit',[]))[:60],round((t.get('length') or 0)/1000))
