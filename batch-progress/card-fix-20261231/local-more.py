# 改名、重複卡連動的本機檔：試聽對照、試聽狀態、子曲風快取、情緒座標、心情選片與遊戲卡的年份
import json,re,unicodedata
D='batch-progress/card-fix-20261231/';J=lambda f:json.load(open(f,encoding='utf8'))
REN=J(D+'renames.json');Y=J(D+'years.json');seed={(r[0]+'|'+r[1]).lower().replace('/','-').strip():r for r in J('seed_cards.json')}
ID=lambda a,b:(a+'|'+b).lower().replace('/','-').strip();KV=lambda a,b:(a+'|'+b).lower()
def an(v):
    v=unicodedata.normalize('NFKD',v).lower();v=re.sub('[\u0300-\u036f]','',v)
    return re.sub(r'[^a-z0-9\u3400-\u9fff\u3040-\u30ff\u1100-\u11ff\u3130-\u318f\uac00-\ud7af\u0370-\u03ff\u1f00-\u1fff\u0400-\u052f]+','',v)
AK=lambda a,b:an(a)+'\0'+an(b)
def save(p,d,raw):
    for kw in ({'separators':(',',':')},{'indent':1},{'indent':2},{}):
        for nl in ('','\n'):
            if json.dumps(json.loads(raw),ensure_ascii=False,**kw)+nl==raw: open(p,'w',encoding='utf8').write(json.dumps(d,ensure_ascii=False,**kw)+nl);return True
    raise SystemExit('排版自檢失敗 '+p)
def mv(d,o,n,f=None):
    if o not in d or n in d: return 0
    it=[(n if k==o else k,(f(v) if f and k==o else v)) for k,v in d.items()];d.clear();d.update(it);return 1
p='data/apple-audio-map-v1.json';raw=open(p,encoding='utf8').read();d=json.loads(raw)
c=[mv(d['entries'],AK(*r['from']),AK(*r['to']),lambda v,r=r:{**v,'artist':r['to'][0],'album':r['to'][1]}) for r in REN];save(p,d,raw);print(p,c)
p='data/youtube-preview-runtime-v1.json';raw=open(p,encoding='utf8').read();d=json.loads(raw);c=[mv(d['entries'],AK(*r['from']),AK(*r['to'])) for r in REN]
if any(c): save(p,d,raw)
print(p,c)
p='data/rawgenres-cache.json';raw=open(p,encoding='utf8').read();d=json.loads(raw);t=d.get('entries',d);c=[mv(t,KV(*r['from']),KV(*r['to'])) for r in REN];w=KV('王菲 Faye Wong','浮躁');w2=KV('王菲','浮躁')
if w in t and w2 not in t: t[w2]=t[w];c.append('王菲')
save(p,d,raw);print(p,c)
for p in ('data/mood/card-moods-v0.json','data/mood/overrides.json'):
    raw=open(p,encoding='utf8').read();d=json.loads(raw);t=d['cards'] if 'cards' in d else d;c=[mv(t,ID(*r['from']),ID(*r['to'])) for r in REN]
    if p.endswith('v0.json'):
        gone=[k for k in t if k not in seed];print('座標裡不在卡池的',gone[:6],len(gone))
        for k in gone: del t[k]
    save(p,d,raw);print(p,c)
s=open('card-preview-status.js',encoding='utf8').read();c=[]
for r in REN:
    o,n=json.dumps(ID(*r['from']),ensure_ascii=False)+':',json.dumps(ID(*r['to']),ensure_ascii=False)+':';c.append(s.count(o));s=s.replace(o,n)
open('card-preview-status.js','w',encoding='utf8').write(s);print('preview-status',c)
p='mood-bank.json';raw=open(p,encoding='utf8').read();d=json.loads(raw);n=0
for x in Y:
    k=ID(x['artist'],x['album'])
    if k in d['cards'] and d['cards'][k].get('y')!=x['to']: d['cards'][k]['y']=x['to'];n+=1
save(p,d,raw);print(p,n)
s=open('game-lab/cards.js',encoding='utf8').read();n=0
for x in Y:
    k=json.dumps(ID(x['artist'],x['album']),ensure_ascii=False)
    s,m=re.subn('('+re.escape(k)+r':\s*\{[^\n]*?"year":\s*)'+str(x['from'])+r'\b',lambda m:m.group(1)+str(x['to']),s);n+=m
open('game-lab/cards.js','w',encoding='utf8').write(s);print('game-lab 年份',n)
