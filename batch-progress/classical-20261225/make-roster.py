# 作曲家介紹批：名冊＋事實庫（卡池專輯＝作曲家欄或盤名前綴對到的卡）。之後照 dip-artist-intro 的步驟跑
import json,re,sys
R='/home/user/dip-vinyl-shop/';B=sys.argv[1];want=sys.argv[2].split('|')
T={}
for l in open(R+'data/composers.txt',encoding='utf8'):
    l=l.rstrip('\n')
    if not l or l[0]=='#':continue
    p=l.split('|');T[p[0]]=p
seed=[c+[None]*(9-len(c)) for c in json.load(open(R+'seed_cards.json',encoding='utf8'))]
ro=[];fa=[]
for w in want:
    name=T[w][1];key=name.lower();al=[w,w.split('. ')[-1]] if '. ' in w else [w]
    rx=re.compile(r'(^|[ /])('+'|'.join(map(re.escape,al))+r')(:|,| /|$)')
    cs=[c for c in seed if c[5][0]=='classical' and ((c[7] and any(x in al or x==name for x in re.split(' / |, ',c[7]))) or (not c[7] and ':' in c[1] and rx.search(c[1])))]
    ys=[c[6] for c in cs] or [0]
    ro.append(dict(key=key,name=name,variants=None,cards=len(cs),tier='D',mainGenre='classical',yearMin=min(ys),yearMax=max(ys),script='latin',classicalPerformer=False,collab=False,composer=True,sampleAlbums=[c[0]+'｜'+c[1] for c in cs[:3]],shard=None,addedBy='classical-20261225'))
    fa.append(dict(key=key,name=name,tier='D',cards=len(cs),mainGenre='classical',yearRange=[min(ys),max(ys)],script='latin',collab=False,classicalPerformer=False,composerIntro=True,poolAlbums=[dict(album=c[1],year=c[6],genres=c[5],composer=c[7],performer=c[0]) for c in cs],stats={},slotsHint={},research=[],published=[]))
json.dump(dict(generatedAt='2026-12-25',source='data/composers.txt',addedBy='classical-20261225',artists=len(ro),entries=ro),open(R+f'batch-progress/artist-intro/roster-composers-{B}.json','w',encoding='utf8'),ensure_ascii=False,indent=1)
D=R+'desc-tools/batches/artist/'
json.dump(fa,open(D+f'facts/{B}-facts.json','w',encoding='utf8'),ensure_ascii=False,indent=1)
open(D+f'cut/{B}.txt','w',encoding='utf8').write('\n'.join(r['key'] for r in ro)+'\n')
print(len(ro),' '.join(f"{r['name']}={r['cards']}" for r in ro))
