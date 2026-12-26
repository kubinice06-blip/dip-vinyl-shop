# 情緒三軸：scores.txt 的 x|y|z → mood-axes/score-cc<批>/scored-cc<批>.json，之後跑 build-priors → build-scale → build-card-moods。python3 07-moods.py 1
import json,os,sys
H=os.path.dirname(os.path.abspath(__file__))+'/'; b=int(sys.argv[1]); t=f'cc{b:02d}'
M=json.load(open(H+f'../../../onboarding-manifest-classical-canon-b{b:02d}.json'))['albums']
S={int(p[0]):p for p in (l.rstrip('\n').split('|') for l in open(H+'scores.txt',encoding='utf8') if l[:1].isdigit())}
O=[]
for a in M:
    p=S[a['_n']]; O.append(dict(id=f"{a['artist']}|{a['album']}".lower().replace('/','-').strip(),x=float(p[4]),y=float(p[5]),z=float(p[6]),conf='mid',note=f'古典擴充第 {b} 批，依編制、速度、曲目明暗評'))
D=H+f'../../mood-axes/score-{t}/'; os.makedirs(D,exist_ok=True); json.dump(O,open(D+f'scored-{t}.json','w'),ensure_ascii=False,indent=1); print(len(O),'筆 → score-'+t)
