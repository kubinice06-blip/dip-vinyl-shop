# MusicBrainz 忙線時的備援：Lidarr 的 MusicBrainz 鏡像（同一組 release-group MBID）→ data/mb.json。可續跑；q "字" 臨時查
import json,os,re,sys,time,subprocess,urllib.parse
from concurrent.futures import ThreadPoolExecutor
H=os.path.dirname(os.path.abspath(__file__));F=H+'/data/mb.json';D=json.load(open(F)) if os.path.exists(F) else {}
def go(q):
    for i in range(5):
        r=subprocess.run(['curl','-s','-m','25','-A','dip-vinyl-shop/1.0 (+https://dipvinyl.tw)','-w','\n%{http_code}','https://api.lidarr.audio/api/v0.4/search?type=album&query='+urllib.parse.quote(q)],capture_output=True).stdout.decode('utf8','ignore');t,_,k=r.rpartition('\n')
        if k=='200': return [dict(id=x['id'],t=x['title'],p=x.get('type'),s=x.get('secondarytypes') or [],d=x.get('releasedate'),a=(x.get('artists') or [{}])[0].get('artistname',''),dis=[(x.get('artists') or [{}])[0].get('disambiguation') or ''],lab=sorted({l for r in x.get('Releases') or [] for l in r.get('Label') or []})[:3],al=x.get('aliases') or []) for x in json.loads(t)]
        time.sleep(3*(i+1))
    return None
if __name__=='__main__':
    if len(sys.argv)>2:
        for q in sys.argv[2:]:
            print('==',q)
            for g in (go(q) or [])[:10]: print('  ',g['id'],g['a'],'《'+g['t']+'》',g['p'],g['s'] or '',g['d'],g['lab'],g['al'][:2])
        sys.exit()
    def one(c):
        ar=re.split(r'\s*/\s*',c['a'])[0];al=re.sub(r'\s*[\(（\[].*?[\)）\]]','',c['b']).strip() or c['b'];time.sleep(.5)
        G=go(f'{ar} {al}');return c['n'],G and G[:6] if G else G
    L=[c for c in json.load(open(H+'/data/list.json')) if not c['drop'] and not D.get(str(c['n']))];t=time.time()
    with ThreadPoolExecutor(3) as ex:
        for i,(k,g) in enumerate(ex.map(one,L)):
            if g is not None: D[str(k)]=g
            if i%25==0: json.dump(D,open(F,'w'),ensure_ascii=False);print(i,k,f'{time.time()-t:.0f}s',flush=True)
    json.dump(D,open(F,'w'),ensure_ascii=False);print('done',len(D),'空',sum(1 for v in D.values() if not v))
