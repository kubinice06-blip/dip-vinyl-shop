# 身分定案：MB 候選＋研究稿 → ident.json；印出要人工看的。python3 08-ident.py 1
# ident-pick.json：{"n":{"rg":"…","type":"Album|EP|Compilation|…"}} 或 {"n":{"none":true,"q":[兩條查詢],"why":"…"}}
import json,os,re,sys,glob,unicodedata
H=os.path.dirname(os.path.abspath(__file__))+'/';J=lambda f,d:json.load(open(H+f)) if os.path.exists(H+f) else d
import importlib.util
sp=importlib.util.spec_from_file_location('l',H+'02b-lidarr.py');LD=importlib.util.module_from_spec(sp);sp.loader.exec_module(LD)
b=sys.argv[1];MOD=0
B=J('batches.json',{})[b];mb=J('data/mb.json',{});PK=J('ident-pick.json',{});ID=J('ident.json',{})
R={x['n']:x for f in glob.glob(H+f'research/b{b}-*.json') for x in json.load(open(f))}
n=lambda s:re.sub(r'[^\w]|_','',''.join(c for c in unicodedata.normalize('NFKD',(s or '').lower().replace('&','and')) if not unicodedata.combining(c)))
bare=lambda s:re.sub(r'\s*[\(（\[].*?[\)）\]]|\s+(ep|lp)$','',s or '',flags=re.I).strip() or s
def cands(s,r,al,ar):
    C=[]
    for g in mb.get(s) or []:
        if al in [n(bare(t)) for t in [g['t'],*(g.get('al') or [])]] and (n(g['a'])in ar or ar in n(g['a']) or set(re.findall(r'\w{3,}',g['a'].lower()))&set(re.findall(r'\w{3,}',r['artist'].lower()))):
            y=int((g['d'] or '0')[:4] or 0);C.append((0 if g['p']=='Album' and not g['s'] else 1 if g['p'] in('Album','EP') else 2,abs(y-(r['year']['value'] or y)),g))
    C.sort(key=lambda x:x[:2]);return C
for k in B:
    r=R.get(k);s=str(k)
    if not r or s in J('drop.json',{}): continue
    if s in PK: ID[s]=PK[s];continue
    al,ar=n(bare(r['album'])),n(r['artist']);C=cands(s,r,al,ar)
    if not(C and C[0][1]<=1) and not any(g.get('x') for g in mb.get(s) or []):
        for q in(bare(r['album']),f"{r['album']} {r.get('label') or ''}"[:70],r['artist']):
            mb[s]=(mb.get(s) or [])+[dict(g,x=1) for g in LD.go(q) or []]
        MOD=1;C=cands(s,r,al,ar)
    if C and C[0][1]<=1 and C[0][0]<2:
        g=C[0][2];ID[s]=dict(rg=g['id'],type=g['p'],sec=g['s'],date=g['d'],a=g['a'],t=g['t'])
        if g['p']!='Album' or g['s'] or r['type'] not in('album','reissue'): print('看型別',k,r['artist'],'|',r['album'],'| MB',g['p'],g['s'],g['d'],'| 研究',r['type'],r.get('typeNote','')[:90])
        if n(g['a'])!=ar: print('  掛名不同',k,r['artist'],'↔',g['a'])
    else: ID.pop(s,None);print('未定',k,r['artist'],'|',r['album'],r['year']['value'],r['type'],'| 候選',[(g['a'],g['t'],g['p'],g['d'],g['id'][:8]) for g in (mb.get(s) or [])[:3]] if s in mb else '還沒查')
json.dump(ID,open(H+'ident.json','w'),ensure_ascii=False,indent=0)

if MOD: json.dump(mb,open(H+'data/mb.json','w'),ensure_ascii=False)
