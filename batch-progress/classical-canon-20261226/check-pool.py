# 把名曲表對到現有卡池：同一位作曲家的卡，盤名符合關鍵字就算有；再加上人工指定的卡
# 用法：python3 check-pool.py [資料夾，預設 data]（輸出 works_raw.json）
import sys,json
from lib import *
D=sys.argv[1] if len(sys.argv)>1 else os.path.join(HERE,'data')
P=pool(); W=works_raw(); key=[r[0]+'~'+r[1] for r in P]; bad=0
for w in W:
    hit=[]
    for r in P:
        if w['comp'] and w['comp'] in comps(r):
            a=norm(r[1])
            if any(re.search(x,a) for x in w['pool']): hit.append(r[0]+'~'+r[1])
    for e in w['extra']:
        k=[x for x in key if x==e or x.startswith(e)]
        if not k: print('!! 找不到額外卡',w['id'],e); bad+=1
        hit+= [x for x in k if x not in hit]
    w['have']=hit
json.dump(W,open(os.path.join(D,'works_raw.json'),'w'),ensure_ascii=False)
if __name__=='__main__':
    print('總數',len(W),'已有',sum(1 for w in W if w['have']),'缺',sum(1 for w in W if not w['have']),'額外卡錯',bad)
    for w in W:
        if w['have']:
            print(('*' if w['amb'] else ' ')+w['id'],'=>',' ; '.join(re.sub(r'^(.*?)~',lambda m:m.group(1)[:13]+'~',h) for h in w['have'])[:300])
