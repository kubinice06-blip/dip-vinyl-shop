# 每張選片每一軌的曲名與演出者（拉丁字拼法，iTunes lookup）→ lkall.json；只抓還沒有的。用法：python3 tools/lkall.py [資料夾，預設 data]
import json,urllib.request,concurrent.futures as cf,time,os,sys
S=(sys.argv[1] if len(sys.argv)>1 else os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','data'))+'/'
O=json.load(open(S+'verified.json')); ids=[e['rec']['cid'] for e in O]
F=S+'lkall.json'; R=json.load(open(F)) if os.path.exists(F) else {}
def call(b,c):
    u=f"https://itunes.apple.com/lookup?id={','.join(map(str,b))}&entity=song&limit=200&country={c}&lang=en_us"
    for k in range(3):
        try: return json.loads(urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0'}),timeout=40).read())['results']
        except Exception as e: err=e; time.sleep(2)
    print('fail',c,b[:2],err); return []
for c in ('us','gb','ca','de','fr','au'):
    todo=[i for i in ids if str(i) not in R]
    if not todo: break
    B=[todo[i:i+8] for i in range(0,len(todo),8)]
    with cf.ThreadPoolExecutor(5) as ex:
        for res in ex.map(lambda b:call(b,c),B):
            for x in res:
                i=str(x.get('collectionId'))
                r=R.setdefault(i,{'c':c,'an':'','aa':'','t':[]})
                if x['wrapperType']=='collection': r['an']=x['collectionName']; r['aa']=x['artistName']
                elif x['wrapperType']=='track': r['t'].append([x['trackName'],x['artistName']])
    json.dump(R,open(F,'w'),ensure_ascii=False); print(c,len(todo),'→ 還缺',sum(1 for i in ids if str(i) not in R),flush=True)
