# 名盤系列名單（MusicBrainz 系列頁）→ ../data/series.json：[{s:系列,title,artist,label,cat,date}]。python3 series.py；查卡片：python3 series.py m <批>
import json,re,sys,time,os,html,urllib.request,unicodedata
H=os.path.dirname(os.path.abspath(__file__))+'/'; F=H+'../data/series.json'
S={'Decca Legends':'1abe5c54-b5df-4270-b8c0-a3f2292a4bf8','DG The Originals':'3eec5213-6e04-4982-8a54-4539ab469f11','Decca/Philips The Originals':'7266b872-9540-470c-a55e-a8bad8afec15','EMI Great Recordings of the Century':'096c110a-e0f4-4628-b3f4-46c7bbf8458b','Living Stereo':'5281b5ef-b864-4cb9-b55b-18fb8bdff562','Living Stereo RG':'9eb05f3c-7fa5-494e-b8ee-c81ff17feba2','Mercury Living Presence':'1f21e0a7-ecf7-4952-88c1-f29145c89b45','Philips 50':'d520556a-b2cc-4dd7-b776-47567705967a','Decca The Classic Sound':'9d82ac03-e02c-4882-8660-a56689e12fdc','Sony Masterworks Heritage':'c3a7d410-3ede-4cca-9cf7-d6f1697a092c','企鵝帶花 Rosette Collection':'ac575278-9e8e-4f76-bc1e-de3fb0a7abd2','企鵝帶花 Rosette Recording':'e67014ec-076a-4177-92fa-5e1e091591b1','Hurwitz Greatest Recordings':'3ca4783c-2a2b-4687-a260-df22273cbdbd','Living Stereo 60CD':'e58306d3-c1f2-4854-8e44-c5e56755aee7'}
def get(u):
    for k in range(5):
        try: time.sleep(1.2); return urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'dip-vinyl-shop/1.0 (+https://dipvinyl.tw)'}),timeout=40).read().decode()
        except Exception as e: print(' 重試',u[-60:],e); time.sleep(4*k+2)
    return ''
if __name__=='__main__' and len(sys.argv)<2:
    O=json.load(open(F)) if os.path.exists(F) else {}
    for s,i in S.items():
        if s in O: continue
        L=[]; p=1
        while True:
            h=get(f'https://musicbrainz.org/series/{i}?page={p}'); t=re.search(r'<tbody>(.*?)</tbody>',h,re.S)
            R=re.findall(r'<tr[^>]*>(.*?)</tr>',t.group(1),re.S) if t else []
            for r in R: L.append([re.sub(r'\s+',' ',html.unescape(re.sub(r'<[^>]+>',' ',c))).strip() for c in re.findall(r'<td[^>]*>(.*?)</td>',r,re.S)])
            m=[int(x) for x in re.findall(r'[?&](?:amp;)?page=(\d+)',h)]
            if not R or p>=max(m or [1]): break
            p+=1
        O[s]=L; print(s,len(L),L[:2],flush=True); json.dump(O,open(F,'w'),ensure_ascii=False)
