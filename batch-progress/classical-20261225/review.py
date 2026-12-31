# 主線審稿：逐處替換，記進 rulings.md
import json,sys
D='batch-progress/classical-20261225/'
E={4:[('用的是學者 Robbins Landon 整理的版本，也是它第一次錄成唱片：','用的是學者 Robbins Landon 整理的版本，這個版本是第一次錄成唱片：')],
5:[('後來也有廠牌用原始母帶重新做成黑膠。','')],
12:[('這幾首較後期的奏鳴曲最出色','這幾首奏鳴曲最出色')],
19:[('賈凱·德·拉蓋爾大約五歲','法國作曲家賈凱·德·拉蓋爾大約五歲')],
26:[('成為第一位拿到羅馬大獎首獎的女性','成為第一位拿到羅馬大獎音樂類首獎的女性')],
27:[('這首後來有好幾種錄音，到 2021 年還有人最喜歡這一版。','')],
30:[('集中營裡排練的一齣歌劇，納粹不准演','一齣在集中營裡排練的歌劇，納粹不准演')],
35:[('和其他幾個版本放在一起聽，這張馬捷爾指揮得特別投入','和其他幾個版本比，馬捷爾這次指揮得特別投入')],
40:[('錄下這三首馬替努。','錄下馬替努的這三首曲子。')]}
E.update({int(k):[tuple(p) for p in v] for k,v in (json.load(open(sys.argv[1])) if len(sys.argv)>1 else {}).items()})
for g in (1,2,3,4):
    try: d=json.load(open(D+f'write/g{g}.json'))
    except FileNotFoundError: continue
    for x in d:
        for a,b in E.get(x['i'],[]):
            if a in x['desc']: x['desc']=x['desc'].replace(a,b);print('改',x['i'])
            elif not b or b not in x['desc']: print('找不到',x['i'],a)
    json.dump(d,open(D+f'write/g{g}.json','w'),ensure_ascii=False,indent=1)
