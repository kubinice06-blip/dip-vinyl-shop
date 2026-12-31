# Apple Music 網頁（台灣區）：search(詞) → 專輯清單；album(id) → 盤名、演出者、曲目、試聽、℗、日期、封面
import re,json,time,urllib.request,urllib.parse,threading
L=threading.Lock(); last=[0]
def page(u):
    for i in range(4):
        with L:
            w=last[0]+0.9-time.time()
            if w>0: time.sleep(w)
            last[0]=time.time()
        try: return urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0 dip-vinyl-shop/1.0'}),timeout=40).read().decode('utf8','ignore')
        except urllib.error.HTTPError as e:
            if e.code==404: return ''
            print('web',e.code,flush=True); time.sleep(20)
        except Exception as e: time.sleep(4)
    return ''
def data(h):
    m=re.search(r'<script[^>]*id="?serialized-server-data"?[^>]*>(.*?)</script>',h,re.S)
    if not m: return {}
    d=json.loads(m.group(1)); d=d.get('data',d) if isinstance(d,dict) else d
    return d[0].get('data',{}) if isinstance(d,list) and d else {}
def search(t):
    d=data(page('https://music.apple.com/tw/search?'+urllib.parse.urlencode(dict(term=t)))); out=[]
    for s in d.get('sections',[]):
        for it in s.get('items',[]) or []:
            c=it.get('contentDescriptor') or {}
            if c.get('kind')=='album':
                links=[x.get('title') for x in (it.get('titleLinks') or [])]+[x.get('title') for x in (it.get('subtitleLinks') or [])]
                r=(str(c.get('identifiers',{}).get('storeAdamID')),(links[0] if links else it.get('title')),' / '.join(x for x in links[1:] if x) or str(it.get('subtitle') or ''))
                if r[0] not in [o[0] for o in out]: out.append(r)
    return out
def album(i,cc='tw'):
    h=page(f'https://music.apple.com/{cc}/album/{i}')
    if not h: return None
    m=re.search(r'<script[^>]*id="?schema:music-album"?[^>]*>(.*?)</script>',h,re.S); j=json.loads(m.group(1)) if m else {}
    d=data(h); tr=[]; cp=''; 
    for s in d.get('sections',[]):
        for it in s.get('items',[]) or []:
            if it.get('trackNumber') is not None or s.get('itemKind')=='trackLockup': tr.append((it.get('title'),it.get('artistName') or '',bool(re.search('previewUrl',json.dumps(it)))))
            if s.get('itemKind')=='containerDetailFooterLockup' or 'description' in it: cp+=' '+str(it.get('description') or '')
    by=j.get('byArtist') or []; by=by if isinstance(by,list) else [by]
    g=re.search(r'℗[^"<\\]{4,90}',h); im=j.get('image') or ''
    n=len(j.get('tracks') or tr)
    return dict(cid=int(i),aname=(j.get('name') or '').strip(),aartist=' & '.join(x.get('name','') for x in by if isinstance(x,dict)),adate=j.get('datePublished') or '',c=g.group(0) if g else '',url=j.get('url') or f'https://music.apple.com/{cc}/album/{i}',img=im,an=n,prev=sum(1 for x in (j.get('tracks') or []) if (x.get('audio') or {}).get('contentUrl')) or len(re.findall('"previewUrl"',h)),tracks=[x[0] for x in tr] or [x.get('name') for x in (j.get('tracks') or [])],perf=sorted({x[1] for x in tr if x[1]})[:12])
if __name__=='__main__':
    import sys
    for t in sys.argv[1:]:
        print('#',t)
        for r in search(t)[:8]: print('   ',r)
