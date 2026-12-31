# 名單頁的三份資料：works.json、people.json、albums.json（一行一筆陣列）。用法：python3 tools/page-data.py <資料夾> <輸出資料夾>
import sys,os,json,re,collections
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from batches import O,st,order,bat,NAMES,gapw,gapp,add,have
from lib import *
OUT=sys.argv[2]; no={n:i for i,n in enumerate(order,1)}
C={}
for l in open(os.path.join(ROOT,'data/composers.txt'),encoding='utf8'):
    if l.strip() and not l.startswith('#'): c=l.rstrip('\n').split('|'); C[c[0]]=c
for l in read('composers-new.txt'):
    c=l.split('|'); C.setdefault(c[0],c)
ERA={'baroque':0,'classical-era':1,'romantic':2,'modern':3,'contemporary':4}
dot=lambda s:s.replace('·','・')
def card(k):
    a,b=k.split('~',1); return f'{a}《{b}》'
def hv(l): return [card(k) for k in l[:3]]+([len(l)] if len(l)>3 else [])
W=[]; first={}
for i,w in enumerate(st['works']): first.setdefault(w['comp'],i)
def wk(i):
    w=st['works'][i]; c=C.get(w['comp']); return (ERA[c[3]] if c else 5, first[w['comp']], i)
worder=sorted(range(len(st['works'])),key=wk); wno={st['works'][i]['id']:j for j,i in enumerate(worder)}
for i in worder:
    w=st['works'][i]; c=C.get(w['comp'])
    W.append([dot(c[2]) if c else '傳統與佚名',c[1] if c else '',ERA[c[3]] if c else 5,w['title'],hv(w['have']),sorted(no[n] for n in w['add'])])
KO=['鋼琴','大鍵琴','管風琴','小提琴','中提琴','大提琴','低音提琴','古大提琴','室內樂','吉他','魯特琴','曼陀林','豎琴','長笛','直笛','雙簧管','單簧管','低音管','薩克斯風','法國號','小號','長號','打擊','手風琴','特雷門琴','女聲','假聲男高音','男高音','男中低音','古樂與合唱','指揮']
assert {p['kind'] for p in st['people']}<=set(KO),{p['kind'] for p in st['people']}-set(KO)
porder=sorted(range(len(st['people'])),key=lambda i:(KO.index(st['people'][i]['kind']),i)); pno={i:j for j,i in enumerate(porder)}
RG={'日':'日本','台':'台灣','中':'中國','韓':'韓國','港':'香港','':''}
P=[]
for i in porder:
    p=st['people'][i]; P.append([p['kind'],p['zh'],p['en'],RG[p['reg']],hv(p['have']),[card(k) for k in p['role']],sorted(no[n] for n in p['add'])])
cjk=re.compile(r'[\u3040-\u30ff\u4e00-\u9fff]')
A=[]
for n in order:
    e=O[n]; g=gapw(n); pp=add[n]
    nm=norm(e['artist'])
    bill=[(nm.find(norm(p['en'])),p['zh']) for i,p in pp if norm(p['en']) in nm]
    zh='' if cjk.search(e['artist']) else '、'.join(z for _,z in sorted(bill))
    gp=[i for i,p in gapp(n)]
    A.append([no[n],bat[n],e['artist'],zh,e['album'],e['rec']['y'],e['rec']['cid'],[wno[i] for i in g],[wno[i] for i in e['works'] if i not in g],[pno[i] for i in gp]])
def dump(f,x): open(os.path.join(OUT,f),'w',encoding='utf8').write('[\n'+',\n'.join(json.dumps(r,ensure_ascii=False,separators=(',',':')) for r in x)+'\n]\n'); print(f,len(x),os.path.getsize(os.path.join(OUT,f))//1024,'KB')
dump('works.json',W); dump('people.json',P); dump('albums.json',A)
print('名曲已有',sum(1 for w in W if w[4]),'名家已有',sum(1 for p in P if p[4] or p[5]),'年份',min(a[5] for a in A),max(a[5] for a in A))
