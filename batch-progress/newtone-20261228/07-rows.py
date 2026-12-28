# 主線審稿用：把研究事實和簡介並排印出來。python3 07-rows.py 1 [w1]
import json,glob,sys,os
H=os.path.dirname(os.path.abspath(__file__))+'/';b=sys.argv[1];w=sys.argv[2] if len(sys.argv)>2 else 'w*'
R={x['n']:x for f in glob.glob(H+f'research/b{b}-*.json') for x in json.load(open(f))}
for f in sorted(glob.glob(H+f'write/b{b}-{w}.json')):
    for x in json.load(open(f)):
        r=R[x['n']];print(f"\n#{x['n']} {x['artist']}｜{x['album']}｜{r['type']} {r['year']['value']} {r.get('label')}｜{r['axes']['classic']}/{r['axes']['accessibility']} {r['genres']} mood {r['mood']['x']},{r['mood']['y']},{r['mood']['z']}")
        for q in r['facts']: print(' ·'+('②' if q.get('src2') else '')+q['text'][:56])
        if r.get('notes'): print(' notes:',r['notes'][:130])
        print(' ►',x['desc'])
        if x.get('intro'):
            print('   ⁂',' ／ '.join(('②' if q.get('src2') else '')+q['text'][:44] for q in r['artistInfo']['facts']))
            print('   ▷',x['intro'])
