# 待審的 Spotify 連結看過都對時，一次收：python3 15-accept.py 2 [不收的編號,…] → 印出並寫裁定檔 work/dec-b2.json
import json,sys,os
H=os.path.dirname(os.path.abspath(__file__))+'/';b=int(sys.argv[1]);no={int(x) for x in sys.argv[2].split(',')} if len(sys.argv)>2 and sys.argv[2] else set();D=[]
for e in json.load(open(H+f'../spotify-links/newtone-b{b:02d}.json'))['albums'].values():
    if e['status']!='review': continue
    c=(e.get('candidates') or e.get('cands') or [None])[0]
    if e['n'] in no or not c: D.append(dict(n=e['n'],id='retry',why='候選都不是這張專輯，再找別的'));continue
    D.append(dict(n=e['n'],id=c['id'],why='主線看過：盤名、歌手、年份與曲目對得上'))
json.dump(D,open(H+f'work/dec-b{b}.json','w'),ensure_ascii=False);print(len(D),D[:3])
