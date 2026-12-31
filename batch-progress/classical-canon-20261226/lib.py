# 共用：讀名曲表、卡池，字串正規化
import json,re,unicodedata,os
HERE=os.path.dirname(os.path.abspath(__file__))
ROOT=os.path.abspath(os.path.join(HERE,'..','..'))
SPECIAL=str.maketrans({'ø':'o','Ø':'O','æ':'ae','Æ':'AE','œ':'oe','Œ':'OE','ß':'ss','đ':'d','Đ':'D','ł':'l','Ł':'L','ı':'i','’':"'",'‘':"'",'“':'"','”':'"','–':'-','—':'-','‐':'-','♭':'b','♯':'#'})
def norm(s):
    s=(s or '').translate(SPECIAL)
    s=''.join(c for c in unicodedata.normalize('NFD',s) if unicodedata.category(c)!='Mn')
    s=unicodedata.normalize('NFC',s)
    return re.sub(r'\s+',' ',s).lower().strip()
def pool():
    return json.load(open(os.path.join(ROOT,'seed_cards.json')))
def comps(r):
    c=r[7] if len(r)>7 else ''
    return [x.strip() for x in (c or '').split(' / ')] if c else []
def read(name):
    out=[]
    for l in open(os.path.join(HERE,name),encoding='utf8'):
        l=l.rstrip('\n')
        if l and not l.startswith('#'): out.append(l)
    return out
def cut(l):
    """用 | 切欄，但括號裡的 | 是正則的一部分，不切"""
    out=[''];d=0;prev=''
    for ch in l:
        if ch=='(' and prev!='\\': d+=1
        elif ch==')' and prev!='\\': d-=1
        prev=ch
        if ch=='|' and d<=0: out.append('')
        else: out[-1]+=ch
    return out
def works_raw():
    """每首名曲：id、作曲家、曲名、關鍵字（同時拿來比對池裡盤名與新專輯曲目）、另外指定的池裡卡"""
    W=[]
    for f in ('works-a.txt','works-b.txt','works-c.txt'):
        for l in read(f):
            head=l.split('|',3); wid,comp,title=head[:3]; rest=cut(head[3])
            extra=[x for x in rest[-1].split(';') if x]; mid=rest[:-1]
            if len(mid)==2: tr,pr=[mid[0]],[mid[1]]
            else: tr=pr=mid
            W.append(dict(id=wid,comp=comp,title=title,track=[x for x in tr if x],pool=[x for x in pr if x],extra=extra,amb=len(mid)>2))
    return W
