# 看研究稿：python3 show.py research/b1-g4.json [編號,…]
import json,sys
only={int(x) for x in sys.argv[2].split(',')} if len(sys.argv)>2 else None
dom=lambda u:(u or '').split('/')[2].replace('www.','')[:28] if '//' in (u or '') else (u or '無')
for x in json.load(open(sys.argv[1])):
    if only and x['i'] not in only: continue
    print(f"\n## {x['i']} {x['artist']}｜{x['album']}  年 {x['year'].get('value')}／錄 {x['year'].get('recorded')}  {x['coverage']}")
    for f in x['facts']: print(' -',f['block'],f['text'],'〔'+dom(f.get('src'))+(' ＋ '+dom(f['src2']) if f.get('src2') else '')+'〕')
    for s in x.get('stature',[]): print(' ★',s['text'],'〔'+dom(s.get('src'))+'〕')
    print(' 註',x['notes'][:700])
