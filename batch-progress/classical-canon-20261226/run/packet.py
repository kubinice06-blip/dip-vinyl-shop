# 每張卡一份研究包：身分資料＋預抓樂評（過濾、截短）→ data/packets/<編號>.txt（不入版控）。python3 packet.py 1
import json,re,os,sys,unicodedata
H=os.path.dirname(os.path.abspath(__file__)); D=H+'/../data/'; os.makedirs(D+'packets',exist_ok=True)
C=[c for c in json.load(open(H+'/cards.json')) if c['b'] in {int(x) for x in sys.argv[1].split(',')}]
R=json.load(open(D+'ident.json')); I2=json.load(open(D+'ident2.json')) if os.path.exists(D+'ident2.json') else {}; E=json.load(open(D+'compen.json')); LK=json.load(open(D+'lkall.json')) if os.path.exists(D+'lkall.json') else {}
norm=lambda s:re.sub(r'\s+',' ',re.sub(r'[^a-z0-9 ]',' ',''.join(c for c in unicodedata.normalize('NFKD',(s or '').replace('ø','o').replace('ł','l').lower()) if not unicodedata.combining(c)))).strip()
import importlib.util
sp=importlib.util.spec_from_file_location('src',H+'/src.py'); S=importlib.util.module_from_spec(sp); sp.loader.exec_module(S)
tot=0
for c in C:
    k=str(c['cid']); r=R.get(k,{}); i2=I2.get(k,{}); o=[f"### {c['n']} {c['artist']}｜{c['album']}"]
    o.append(f"作曲家：{' / '.join(c['comp']) or '（多人或傳統）'}｜演出者：{'、'.join(c['people'])}｜廠牌：{c['lab']}｜Apple ℗：{c['c']}｜{c['tracks']} 軌｜{c['url']}")
    t=(E.get(k) or {}).get('t') or []
    if t: o.append('曲目（只供確認身分，不要寫進 facts）：'+' ／ '.join(dict.fromkeys(re.split(r': [IVX]+\.|: No\.|, Act',x[0])[0][:60] for x in t))[:700]); o.append('Apple 標的演出者：'+' ／ '.join(dict.fromkeys(x[3] for x in t if x[3]))[:400])
    if r.get('rg'): o.append(f"MusicBrainz：{r.get('relart')}《{r.get('rgtitle')}》首發 {r.get('rgdate')}；錄音 {r.get('rec')}"[:900])
    elif i2.get('auto'): x=i2['cand'][0]; o.append(f"MusicBrainz（字面比對，要核對）：{x['a']}《{x['t']}》{x['d']} {x['lab']} https://musicbrainz.org/release-group/{x['rg']}")
    f=D+f"src/{c['n']}.json"; items=json.load(open(f))['items'] if os.path.exists(f) else []; ns=[x for x in (S.surname(x) for x in re.split(r' & |, |／| / ',c['artist'])) if x][:3]; left=19000
    for x in items:
        t=norm(x['text']); ht=norm(x['title']); cnt=sum(t.count(n) for n in ns); inT=any(n in ht for n in ns)
        if len(x['text'])<160 or not(inT or cnt>=2) or left<600: continue
        b=x['text'][:4300 if inT else 2600][:left]; left-=len(b); o.append(f"--- [{x['site']}] {x['title']}（{x.get('date','')}）{x['url']}\n{b}")
    open(D+f"packets/{c['n']}.txt",'w').write('\n'.join(o)+'\n'); tot+=len('\n'.join(o)); print(c['n'],c['artist'][:22],'|',c['album'][:36],'| 樂評',sum(1 for x in o if x.startswith('---')),'|',19000-left)
print('共',tot,'字元')
