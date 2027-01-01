#!/usr/bin/env python3
"""2027-01-01 不插電／柔和版誤套「重的」分數：硬蕊度調回＋頻率換格（5 張）。冪等。用法：python3 batch-progress/rerate-20270101-acoustic/apply.py"""
import json,glob
D='batch-progress/rerate-20270101-acoustic/'
H=[('閃靈','失竊千年',(3,3,4),2,'《高砂軍》《武德》的民謠改編版，抽掉黑死金屬；11-02 已判 2，11-04 音量下限只看金屬標籤誤調到 4'),
   ('Airbridge','Paradise Moves',(2,5,3),2,'諾里奇的前衛搖滾團，不是 NWOBHM；11-04 音量下限被掛錯的金屬標籤誤導'),
   ('The Astronauts','Peter Pan Hits the Suburbs',(4,4,3),2,'快龐克、民謠、合成器流行、ska 混雜，不是整張失真；下限只在整張大部分如此時套')]
M=[('閃靈','失竊千年',2.6,-0.3,0.4,'店主「這是相對好入耳的民謠版，也不是暴躁」：旋律清楚、原聲編制，比照 Nirvana 不插電，放鬆'),
   ('閃靈','武德殿不插電演唱會實況',2.6,-0.4,0.3,'同一批歌的不插電現場，跟《失竊千年》同一把尺，放鬆'),
   ('Elend','Weeping Nights',2.4,1,-1,'這一版把前作男聲（嘶吼）全部抽掉，只剩女高音與弦樂，10-29 以嘶吼判暴躁的理由不成立，回頹靡')]
rar=lambda c,o,a:(lambda s:'legendary' if s>=9 else 'epic' if s>=8 else 'uncommon' if s>=7 else 'rare' if s>=6 else 'common')(c+a+(o>=5))
key=lambda a,b:(a+'|'+b).lower().replace('/','-').strip()
def fmt(raw,d0,d):
    for kw in ({'separators':(',',':')},{'indent':1},{'indent':2},{'indent':'\t'},{}):
        for nl in ('','\n'):
            if json.dumps(d0,ensure_ascii=False,**kw)+nl==raw: return json.dumps(d,ensure_ascii=False,**kw)+nl
    raise SystemExit('排版還原不了')
# seed：只動第 5 欄（整列文字精準替換）
raw=open('seed_cards.json',encoding='utf-8',newline='').read(); before=json.loads(raw); new=raw; hit=0
for a,b,o,v,_ in H:
    r=next(x for x in before if x[0]==a and x[1]==b)
    if r[4]==v: continue
    assert tuple(r[2:5])==o,r; q=r[:4]+[v]+r[5:]
    for kw in ({},{'separators':(',',':')}):
        x=json.dumps(r,ensure_ascii=False,**kw)
        if new.count(x)==1: new=new.replace(x,json.dumps(q,ensure_ascii=False,**kw)); hit+=1; break
    else: raise SystemExit('找不到整列 '+a+b)
after=json.loads(new); diff=[i for i,(x,y) in enumerate(zip(before,after)) if x!=y]
assert len(before)==len(after) and len(diff)==hit and all(before[i][:4]+before[i][5:]==after[i][:4]+after[i][5:] for i in diff)
if hit: open('seed_cards.json','w',encoding='utf-8',newline='').write(new)
print('seed 改',hit)
# manifest
mc=0
for p in glob.glob('onboarding-manifest-*.json')+glob.glob('batch-progress/*/onboarding-manifest.json'):
    raw=open(p,encoding='utf-8',newline='').read()
    if not any(b in raw for _,b,*_ in H): continue
    d=json.loads(raw); d0=json.loads(raw); n=0
    for c in d.get('albums') or d.get('cards') or []:
        for a,b,o,v,why in H:
            r=c.get('ratings')
            if (c.get('artist'),c.get('album'))==(a,b) and r and r.get('accessibility')!=v:
                r['previousAccessibility']={'accessibility':r['accessibility'],'rarity':c.get('rarity'),'at':'2027-01-01'}; r['accessibility']=v; r['loudFloorNote']='2027-01-01 撤回音量下限：'+why
                if 'rarity' in c: c['rarity']=rar(o[0],o[1],v)
                n+=1
    if n: open(p,'w',encoding='utf-8',newline='').write(fmt(raw,d0,d)); mc+=n; print(' ',p,n)
print('manifest 改',mc)
# 頻率
p='data/mood/overrides.json'; raw=open(p,encoding='utf-8',newline='').read(); d=json.loads(raw); d0=json.loads(raw); V=json.load(open('data/mood/card-moods-v0.json',encoding='utf-8'))['cards']; n=0
for a,b,x,y,z,why in M:
    k=key(a,b); q=d.get(k); cur=(q['x'],q['y'],q['z']) if q else tuple(V[k][:3])
    if cur!=(x,y,z): d[k]={'x':x,'y':y,'z':z,'why':'2027-01-01 不插電／柔和版重看：%s。原 (%s, %s, %s)'%((why,)+cur)}; n+=1
if n: open(p,'w',encoding='utf-8',newline='').write(fmt(raw,d0,d))
print('頻率改',n)
json.dump({'hard':[dict(key=a+'|'+b,docId=key(a,b),old=dict(zip(('classic','obscurity','accessibility'),o)),new=v,oldRarity=rar(*o),newRarity=rar(o[0],o[1],v),why=w) for a,b,o,v,w in H],'mood':[dict(key=a+'|'+b,x=x,y=y,z=z,why=w) for a,b,x,y,z,w in M]},open(D+'applied.json','w',encoding='utf-8'),ensure_ascii=False,indent=1)
