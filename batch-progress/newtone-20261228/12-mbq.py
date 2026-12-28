# MB 臨時查（會重試到成功）：python3 12-mbq.py 'arid 或查詢字串' …  例：'artist:"Slow Magic"'（列出該藝人的 release-group）
import json,sys,time,urllib.parse,urllib.request
UA='dip-vinyl-shop/1.0 (+https://dipvinyl.tw)'
for q in sys.argv[1:]:
    for i in range(60):
        try: r=json.loads(urllib.request.urlopen(urllib.request.Request('https://musicbrainz.org/ws/2/release-group/?'+urllib.parse.urlencode(dict(query=q,fmt='json',limit=40)),headers={'User-Agent':UA}),timeout=40).read());break
        except Exception as e: r=None;time.sleep(3)
    print('==',q,'查不到連線' if r is None else r.get('count'),flush=True)
    for g in (r or {}).get('release-groups',[]): print('  ',g['id'],''.join(x['name']+x.get('joinphrase','') for x in g.get('artist-credit',[])),'《'+g['title']+'》',g.get('primary-type'),g.get('secondary-types') or '',g.get('first-release-date'),flush=True)
