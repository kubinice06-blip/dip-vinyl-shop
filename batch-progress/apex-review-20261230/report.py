"""review.json → REPORT.md"""
import json,os,collections
H=os.path.dirname(os.path.abspath(__file__));d=json.load(open(H+'/review.json'))
T={'hall':'殿堂','pearl':'流亡','heresy':'異端'};V={'keep':'留','doubt':'有疑慮','drop':'建議降'}
c=collections.Counter((x['tier'],x['verdict']) for x in d);n=collections.Counter(x['tier'] for x in d);s=collections.Counter((x['tier'],x['strength']) for x in d)
K={x['tier']+':'+x['key']:x for x in d}
nm=lambda x:'{}《{}》'.format(*x['key'].split('|',1))
L=[]
p=L.append
p('# 頂點卡全面重看（2026-12-30）\n')
p('全部 778 張逐張看過。**2026-12-31 店主同意，「建議降」的 26 張已經降成一般卡**，紀錄在 `batch-progress/apex-demote-20261231/REPORT.md`；「有疑慮」的沒有動。\n')
p('## 一句話結論\n')
nk=sum(x['verdict']=='keep' for x in d);nd=sum(x['verdict']=='doubt' for x in d);nx=sum(x['verdict']=='drop' for x in d)
p(f'留 {nk}、有疑慮 {nd}、建議降 {nx}。\n\n**2026-12-31 改過一次**：店主說冷門的關鍵是「我聽過別人沒聽過」，流亡沒過的 148 張照這個重判，101 張改成留。第一版要求稀有有據，標準用錯了。\n')
p('| 等級 | 重看時 | 留 | （很有把握／可以） | 有疑慮 | 建議降 | 降完剩 |\n|---|---:|---:|---:|---:|---:|---:|')
for t in T: p(f"| {T[t]} | {n[t]} | {c[t,'keep']} | {s[t,3]}／{s[t,2]} | {c[t,'doubt']} | {c[t,'drop']} | {n[t]-c[t,'drop']} |")
p(f"| 合計 | 778 | {nk} | {sum(s[t,3] for t in T)}／{sum(s[t,2] for t in T)} | {nd} | {nx} | {778-nx} |\n")
p('## 判的標準\n')
p('- **殿堂**：跨類型的史上名盤，或某個類型、某個地方公認的第一步。後半句照店主 11 月「有歷史意義的」放寬；若只認前半句（最嚴的 7 星），只有「很有把握」那一欄過關。')
p('- **流亡**：「我聽過，別人沒聽過」。現在很少人知道，而且講得出一句讓人佩服的話：當年多紅、誰做的、哪裡特別、怎麼消失的都算。**不用稀有、不用絕版**；當年當地最紅、現在沒人記得，正是好例子。')
p('- **異端**：整張都難入耳，講得出怪在哪裡；照店主 11 月放寬過的標準。\n')
p('## 最該降的 10 張\n')
top=['heresy:不失者|不失者 (Double Live)','heresy:강태환|Live At Café Amores','heresy:Derek Bailey|Aida','heresy:John Zorn|Naked City','pearl:Johnny Osbourne|In Nah Disco Style','pearl:The Clark Sisters|Unworthy','pearl:Sly Boots|Notes on a Journey','heresy:Gato Barbieri|In Search of the Mystery','hall:Django Reinhardt|Djangology','hall:Dizzy Gillespie|Afro']
for i,k in enumerate(top,1): x=K[k]; assert x['verdict']=='drop',k; p(f"{i}. **{nm(x)}**（{T[x['tier']]}）{'〔'+x['ownerPick']+'〕' if x['ownerPick'] else ''}：{x['reason']}")
p('\n## 最讓人開心的 10 張\n')
joy=['pearl:한대수|고무신','pearl:楊祖珺|楊祖珺','pearl:Dzeltenie pastnieki|Man ļoti patīk jaunais vilnis','pearl:小久保隆|Get at the Wave','pearl:Philemon Arthur and the Dung|Philemon Arthur and the Dung','heresy:Hanatarash|Hanatarash 3','heresy:Arditti Quartet|Stockhausen: Helikopter-Streichquartett','hall:Keith Jarrett|The Köln Concert','hall:張雨生|口是心非','hall:J Dilla|Donuts']
for i,k in enumerate(joy,1): x=K[k]; assert x['verdict']=='keep' and x['joy']==3,k; p(f"{i}. **{nm(x)}**（{T[x['tier']]}）：{x['why']}")
p('\n## 遊戲「品味對決」用到的頂點卡（45 張）\n')
g=[x for x in d if x['inGame']];assert len(g)==45
p(f"{sum(x['verdict']=='keep' for x in g)} 張沒問題，下面 {sum(x['verdict']!='keep' for x in g)} 張要遊戲線留意：\n")
for x in sorted((x for x in g if x['verdict']!='keep'),key=lambda x:x['strength']): p(f"- **{nm(x)}**（{T[x['tier']]}，{V[x['verdict']]}）：{x['reason']}")
p('\n## 店主點名過、這次沒過的\n')
for x in d:
    if x['ownerPick'] and x['verdict']!='keep': p(f"- **{nm(x)}**（{T[x['tier']]}，{V[x['verdict']]}；{x['ownerPick']}）：{x['reason']}")
for v,h in (('drop','建議降：全部名單'),('doubt','有疑慮：全部名單')):
    p(f'\n## {h}\n')
    for t in T:
        r=[x for x in d if x['tier']==t and x['verdict']==v]
        p(f'### {T[t]} {len(r)} 張\n\n| 專輯 | 一句話 | 原因 | 上網查過 |\n|---|---|---|---|')
        for x in sorted(r,key=lambda x:(x['joy'],x['key'])): p(f"| {nm(x).replace('|','／')} | {x['why']} | {x['reason']} | {'是' if x['checked'] else ''} |")
        p('')
p('## 可以改放別級的\n')
p('- Django Reinhardt、Dizzy Gillespie：人是殿堂沒錯，選錯張。換成 1930 年代、1947 年那批錄音會更站得住。\n')
p('## 順手發現的資料問題（沒有改）\n')
p('- 《A Charlie Brown Christmas》年份寫 1978，應為 1965。')
p('- 流亡有 3 張的聽眾數不符合「有效數值、低於 300」：David Lewis《Just Mollie and Me…》是 0，菊地雅章《Hairpin Circus》與楊祖珺《楊祖珺》這次查無數值（楊祖珺 11 月查到 43）。')
p('- Jezzreel《Rockers Showcase Volume 2》簡介寫「沒有再版」，另有兩處資料列出 2006 年版，要查證。')
p('- The Clark Sisters《Unworthy》、Stan Tracey《Captain Adventure》的聽眾數低得不合理，可能沒對到，未證實。\n')
ck=sum(x['checked'] for x in d);dk=sum(x['checked'] for x in d if x['verdict']=='drop')
nv=[x for x in d if x['prev']['audit1'] is None and x['prev']['audit7'] is None]
a7=lambda t:(sum(x['prev']['audit7']==t for x in d if x['tier']==t),sum(x['prev']['audit7'] not in(None,t) for x in d if x['tier']==t))
p('## 怎麼查的、哪裡不夠\n')
p(f"- 先讀每張現有的簡介、研究稿和 11 月的稽核，拿不準的才上網，共 {ck} 張這次另外查過（建議降的查過 {dk} 張）。其餘靠 11 月研究稿裡已附出處的內容。")
p('- 流亡「建議降」和「有疑慮」多半是**翻遍資料也想不出一句能拿來炫耀的話**。知道內情的話，講得出來就該留。')
p('- Discogs 現在要登入才能查，這次沒拿到最新的成交價和持有人數。')
p('- 有些查過的卡只找到一個出處，或完全沒找到，都寫在各張的原因裡。')
h7,p7,x7=a7('hall'),a7('pearl'),a7('heresy')
p(f"- 11 月其實審過兩輪：第一輪用 5 星標準，第二輪才用 7 星。第二輪看過的現役卡裡，殿堂過 {h7[0]}、沒過 {h7[1]}；流亡過 {p7[0]}、沒過 {p7[1]}（那輪對流亡加了更嚴的條件，店主後來沒採用）；異端過 {x7[0]}、沒過 {x7[1]}。之後店主擴充過三級，所以那些卡還在。")
p(f"- 沒有出現在那兩輪稽核檔裡的有 {len(nv)} 張，這次全部補判；它們當時是由後來的擴充和新上架流程收的。\n")
p('逐張資料：`review.json`（每張有判定、強度、驚喜度、一句話、原因、網址）。主線改判：`rulings.json`。')
open(H+'/REPORT.md','w').write('\n'.join(L)+'\n')
