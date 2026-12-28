# 每張一份研究包 → data/packets/<n>.txt：python3 06-packet.py 1  （批次見 batches.json）
import json,os,sys,re,glob,unicodedata,html
H=os.path.dirname(os.path.abspath(__file__));D=H+'/data/';R=H+'/../../';os.makedirs(D+'packets',exist_ok=True)
J=lambda f:json.load(open(D+f)) if os.path.exists(D+f) else {}
B=json.load(open(H+'/batches.json'))[sys.argv[1]];L={c['n']:c for c in json.load(open(D+'list.json'))};mb,bc,ap=J('mb.json'),J('bc.json'),J('apple.json')
nk=lambda s:unicodedata.normalize('NFC',s).strip().lower()
I=set()
for f in glob.glob(R+'data/artist-intros/[0-9]*.json'): I|=set(json.load(open(f))['entries'])
seen=set();tot=0
for n in B:
    c=L[n];k=str(n);a=nk(c['a']);need=a not in I and a not in seen;seen.add(a)
    o=[f"### {n}　artist={c['a']}　album={c['b']}　{'要藝人介紹' if need else '不需要藝人介紹'}",f"廠牌 {c['lab']}｜格式 {c['fmt']}｜店家標籤 {'/'.join(c['t'] or [])}｜Last.fm {c['l']}｜{c['u']}",'Newtone 店家介紹（宣傳文）：'+html.unescape(c.get('why2') or '')]
    for g in (mb.get(k) or [])[:4]: o.append(f"MusicBrainz 候選：{g['a']}《{g['t']}》{g['p']}{'+'+'/'.join(g['s']) if g['s'] else ''} {g['d']} {' '.join(x for x in g['dis'] if x)} https://musicbrainz.org/release-group/{g['id']}")
    for x in (ap.get(k) or [])[:3]: o.append(f"Apple 候選：{x[1]}｜{x[2].split('·')[-1].strip()} https://music.apple.com/{x[4] if len(x)>4 and x[4]!='?' else 'tw'}/album/{x[0]}{'（待核對）' if x[-1]=='?' else ''}")
    for x in (bc.get(k) or [])[:2]: o.append(f"--- Bandcamp：{x['by']}《{x['name']}》發行者 {x['pub']}｜{(x['date'] or '')[:11]}｜{x['nt']} 首｜{x['u']}\n標籤：{', '.join(x['kw'] or [])}\n曲目（只供確認身分）：{' ／ '.join(x['tr'][:14])[:420]}\n說明：{x['desc'][:3200]}\n製作名單：{x['cred'][:1500]}")
    f=D+f'src/{n}.json';left=14000
    for x in (json.load(open(f))['items'] if os.path.exists(f) else []):
        t=x['text'][:3600][:left]
        if left<500: break
        left-=len(t);o.append(f"--- [{x['site']}] {x['title']}（{x.get('date','')}）{x['url']}\n{t}")
    s='\n'.join(o)+'\n';open(D+f'packets/{n}.txt','w').write(s);tot+=len(s);print(n,'介紹' if need else '','樂評',sum(1 for x in o if x.startswith('--- [')),len(s),c['a'][:20],c['b'][:26])
print('共',tot,'字元')
