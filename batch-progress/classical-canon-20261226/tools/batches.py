# 把選片排成 14 批（每批約 40 張），輸出 batches.txt：批次|序號|鍵值|Apple 專輯 id
# 用法：python3 tools/batches.py <verified.json、stats.json 所在資料夾>
import json,sys,os,collections
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
from lib import *
D=sys.argv[1]; O=json.load(open(os.path.join(D,'verified.json'))); st=json.load(open(os.path.join(D,'stats.json')))
have={w['id'] for w in st['works'] if w['have']}; WI={w['id']:i for i,w in enumerate(st['works'])}
add=collections.defaultdict(list)
for i,p in enumerate(st['people']):
    for n in p['add']: add[n].append((i,p))
def gapw(n): return [i for i in O[n]['works'] if i not in have]
def gapp(n): return [(i,p) for i,p in add[n] if not(p['have'] or p['role'])]
kind={n:('曲' if gapw(n) else '家' if gapp(n) else '厚') for n in range(len(O))}
NAMES=['管弦樂名曲','巴洛克與古樂','鋼琴名曲','小提琴與大提琴','歌劇','歌曲、合唱與跨界','交響曲與交響詩','室內樂與管樂','二十世紀、吉他與管風琴','鋼琴與鍵盤名家','弦樂與室內樂名家','歌手與合唱名家','指揮與管樂名家','名版加收']
AS={}
for l in read('batch-assign.txt'):
    b,k=l.split('|',1); AS[k]=int(b)
bat={n:AS[e['key']] for n,e in enumerate(O)}
def key(n):
    g=gapw(n)
    if g: return (min(WI[i] for i in g),n)
    q=gapp(n)
    if q: return (min(i for i,_ in q),n)
    return (min([WI[i] for i in O[n]['works']] or [9999]),n)
order=sorted(range(len(O)),key=lambda n:(bat[n],)+key(n))
if __name__=='__main__':
    seenw=set(); seenp=set(); out=[]
    for k,n in enumerate(order,1): out.append(f"{bat[n]}|{k}|{O[n]['artist']}~{O[n]['album']}|{O[n]['rec']['cid']}")
    open(os.path.join(HERE,'batches.txt'),'w',encoding='utf8').write('# 批次|序號|演出者~盤名|Apple 專輯 id\n'+'\n'.join(out)+'\n')
    for b in range(1,15):
        L=[n for n in order if bat[n]==b]; w={i for n in L for i in gapw(n)}-seenw; p={x['en'] for n in L for _,x in gapp(n)}-seenp; seenw|=w; seenp|=p
        print(b,NAMES[b-1],len(L),'新名曲',len(w),'新名家',len(p))
    print(len(order),len(seenw),len(seenp))
