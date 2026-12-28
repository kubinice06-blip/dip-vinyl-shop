# python3 pick.py 編號=<rg 前幾碼> … 從 data/mb.json 找完整 id 寫進 ident-pick.json；編號=none:原因 寫人工身分
import json,sys,os
H=os.path.dirname(os.path.abspath(__file__))+'/';P=json.load(open(H+'ident-pick.json'));M=json.load(open(H+'data/mb.json'));L={str(c['n']):c for c in json.load(open(H+'data/list.json'))}
al={g['id']:g for v in M.values() for g in v or []}
for a in sys.argv[1:]:
    k,v=a.split('=',1)
    if v.startswith('none'): c=L[k];P[k]=dict(none=True,q=[f'releasegroup:"{c["b"]}" AND artist:"{c["a"]}"',f'artist:"{c["a"]}" AND primarytype:Album'],why=v.partition(':')[2] or 'MusicBrainz 以藝人與專輯名兩個方向查過，都沒有這張（只有別人的同名或別的專輯）。');continue
    v,_,note=v.partition(':');h=[g for i,g in al.items() if i.startswith(v)]
    if len(h)!=1 and len(v)==36: h=[dict(id=v,p='Album',s=[],d='',a='',t='')]
    if len(h)!=1: print('找不到',a,len(h));continue
    g=h[0];P[k]=dict(rg=g['id'],type=g['p'],sec=g['s'],date=g['d'],a=g['a'],t=g['t'],**({'note':note} if note else {}));print(k,g['a'],g['t'],g['p'],g['s'],g['d'])
json.dump(P,open(H+'ident-pick.json','w'),ensure_ascii=False,indent=0)
