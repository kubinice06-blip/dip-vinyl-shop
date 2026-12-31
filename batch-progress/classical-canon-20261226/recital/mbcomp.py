# 沒有 Apple 編號的獨奏會卡：MusicBrainz 每軌掛名（古典慣例＝作曲家）→ mb.json。python3 mbcomp.py
import json,sys,re,os,unicodedata,collections,urllib.parse
H=os.path.dirname(os.path.abspath(__file__))+'/'; sys.path.insert(0,H+'../run'); from mb import mb
F=H+'mb.json'; O=json.load(open(F)) if os.path.exists(F) else {}
L=[('Byron Janis|The Mercury Masters','mercury masters','byron janis'),('Josef Hofmann|Casimir Hall Recital (1938)','casimir hall','josef hofmann'),("Luciano Pavarotti|King of the High C's",'king high','pavarotti'),('小澤征爾 Seiji Ozawa|Neujahrskonzert 2002','neujahrskonzert 2002','ozawa'),('Barry Tuckwell|Horn Concertos','horn concertos','barry tuckwell'),('Gary Karr|The World of Gary Karr','gary karr','gary karr'),('Sumi Jo 曹秀美|Opera Arias','sumi jo','sumi jo'),('Ernest Ansermet|The Royal Ballet Gala Performances','royal ballet gala','ansermet'),('Josef Lhévinne|The Complete Recordings','lhevinne','josef lhevinne'),('Jan Kubelík|Violin Recordings','kubelik','jan kubelik'),('Jacques Thibaud|French Violin Works','thibaud','jacques thibaud'),('Guilhermina Suggia|Cello Recordings','suggia','suggia'),('Beatrice Harrison|The Cello and the Nightingale','nightingale','beatrice harrison'),('Ching-Yun Hu 胡瀞云|Metamorphosis','metamorphosis','ching-yun hu'),('冨田勲|Firebird','firebird','tomita'),('Artur Schnabel|Schnabel Plays the Beethoven Piano Concertos','beethoven concertos','schnabel'),('Alfred Cortot|Victor Recordings of 1919-1926','victor recordings','cortot'),('Fritz Kreisler|The Berlin HMV Recordings, 1926-27','berlin hmv','kreisler'),('Nathan Milstein|Paganiniana: Violin Recital','paganiniana','milstein'),('Marian Anderson|The Lady From Philadelphia','lady from philadelphia','marian anderson'),('Fritz Wunderlich|Salzburger Liederabend','liederabend','wunderlich'),('Harvey Sollberger|Twentieth-Century Flute Music','flute music','sollberger'),('Ignaz Friedman|Great Pianists of the 20th Century: Ignaz Friedman','great pianists friedman','ignaz friedman'),('E. Power Biggs|Bach Organ Favorites','bach organ favorites','biggs')]
for k,t,p in L:
    if k in O: continue
    r=[x for x in mb('release/?'+urllib.parse.urlencode(dict(query=f'release:({t}) AND (artist:({p}) OR creditname:({p}))',fmt='json',limit=12))).get('releases') or []]
    if not r: O[k]=None; print('✗',k); continue
    b=r[0]; d=mb(f"release/{b['id']}?inc=recordings+artist-credits&fmt=json"); c=collections.Counter()
    for m in d.get('media') or []:
        for x in m.get('tracks') or []: c[' + '.join(a['name'] for a in x.get('artist-credit',[]))]+=1
    O[k]=dict(title=d.get('title'),date=d.get('date'),c=c.most_common(24)); print('##',k,'→',d.get('title'),d.get('date'),' '.join(f'{a}×{n}' for a,n in c.most_common(20)),flush=True)
    json.dump(O,open(F,'w'),ensure_ascii=False,indent=0)
