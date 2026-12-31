# Bandcamp 找專輯頁：搜尋＋讀頁（說明、製作名單、日期、廠牌、曲數、封面）→ data/bc.json。可續跑。
import subprocess,json,os,re,time,html,unicodedata,urllib.request,urllib.parse
from difflib import SequenceMatcher as S
from concurrent.futures import ThreadPoolExecutor
H=os.path.dirname(os.path.abspath(__file__));F=H+'/data/bc.json';D=json.load(open(F)) if os.path.exists(F) else {}
UA='dip-vinyl-shop/1.0 (+https://dipvinyl.tw)'
def go(u,d=None):
    for i in range(4):
        time.sleep(.6)
        r=subprocess.run(['curl','-s','-L','-m','25','-A',UA,'-w','\n%{http_code}',u]+(['-X','POST','-H','Content-Type: application/json','-d',d.decode()] if d else []),capture_output=True).stdout.decode('utf8','ignore')
        t,_,k=r.rpartition('\n')
        if k=='200' and 'Client Challenge' not in t[:3000]: return t
        if k in('404','410'): return ''
        time.sleep(8*(i+1))
    return ''
n=lambda s:re.sub(r'[^\w]|_','',''.join(c for c in unicodedata.normalize('NFKD',(s or '').lower()) if not unicodedata.combining(c)))
def one(c):
    ar=re.split(r'\s*/\s*',c['a'])[0];al=re.sub(r'\s*[\(（\[].*?[\)）\]]','',c['b']).strip() or c['b'];cs=[]
    for q in(f'{ar} {al}',al):
        try: R=json.loads(go('https://bandcamp.com/api/bcsearch_public_api/1/autocomplete_elastic',json.dumps(dict(search_text=q,search_filter='a',full_page=False,fan_id=None)).encode()))['auto']['results']
        except Exception: R=[]
        for r in R:
            sa=S(None,n(r['name']),n(al)).ratio();sb=S(None,n(r['band_name']),n(ar)).ratio();inn=n(ar) in n(r['band_name']+r['item_url_root']+r['name'])
            if (sa>.75 or n(al) and n(al) in n(r['name'])): cs.append((sa+max(sb,.9 if inn else 0),r))
        if any(x[0]>1.6 for x in cs): break
    cs.sort(key=lambda x:-x[0]);seen=set();O=[]
    for s,r in cs:
        u=r['item_url_path']
        if u in seen or len(O)>=2: continue
        seen.add(u);h=go(u);m=re.search(r'<script type="application/ld\+json">(.*?)</script>',h,re.S)
        try:j=json.loads(m.group(1))
        except Exception: continue
        tr=((j.get('track') or {}).get('itemListElement') or []);pub=(j.get('publisher') or {}).get('name')
        O.append(dict(s=round(s,2),u=u,name=j.get('name'),by=(j.get('byArtist') or {}).get('name'),pub=pub,date=j.get('datePublished'),desc=j.get('description','')[:4500],cred=j.get('creditText','')[:2500],kw=j.get('keywords'),img=j.get('image'),tr=[t['item']['name'] for t in tr][:40],nt=len(tr),dur=[t['item'].get('duration') for t in tr][:40],rev=[x.get('reviewBody','')[:300] if isinstance(x.get('reviewBody'),str) else '' for x in (j.get('comment') or [])][:0]))
    return c['n'],O
L=[c for c in json.load(open(H+'/data/list.json')) if str(c['n']) not in D];t=time.time()
with ThreadPoolExecutor(3) as ex:
    for i,(k,o) in enumerate(ex.map(one,L)):
        D[str(k)]=o
        if i%15==0: json.dump(D,open(F,'w'),ensure_ascii=False);print(k,len(o),f'{time.time()-t:.0f}s',flush=True)
json.dump(D,open(F,'w'),ensure_ascii=False);print('done',len(D),'空',sum(1 for v in D.values() if not v))
