# 試聽曲稽核題目（pv-trackcheck.jsonl → rv-batches/tk-NNN.json，每檔 40 題）
# 選題：Deezer 判不出原盤範圍（no-shorter／no-deezer／order-mismatch）且有風險旗標的，加上機器判定要換曲（replace）的。
# 每題附完整 Apple 曲目（位置從 1 連號，換片處標 — disc N —），審核回的 replacement 就是這個位置。
# 用法：python3 rv-trackitems.py [--start=N]   （tk 檔號從 N 開始，預設接在現有最大號之後）
import json, os, re, sys, time, glob, urllib.request
D = os.path.dirname(os.path.abspath(__file__)) + '/'
rows = [json.loads(l) for l in open(D + 'pv-trackcheck.jsonl') if l.strip()]
done = set()
for f in glob.glob(D + 'rv-batches/tk-*.json'):
    for x in json.load(open(f)):
        done.add(x['k'])
idf = {}
for l in open(D + 'identify.jsonl'):
    if not l.strip():
        continue
    try:
        r = json.loads(l)
    except Exception:
        continue
    if (r.get('best') or {}).get('tracks'):
        idf[r['mapKey']] = r
RM = re.compile(r'remaster', re.I)

def apple_tracks(cid, sf):
    for i in range(4):
        try:
            u = f'https://itunes.apple.com/lookup?id={cid}&entity=song&country={sf or "TW"}&limit=200'
            d = json.load(urllib.request.urlopen(u, timeout=30))['results']
            t = [x for x in d if x.get('wrapperType') == 'track' and str(x.get('collectionId')) == str(cid)]
            t.sort(key=lambda x: (x.get('discNumber', 1), x.get('trackNumber', 0)))
            time.sleep(3.2)
            return [{'id': str(x['trackId']), 'name': x['trackName'], 'disc': x.get('discNumber', 1), 'n': x.get('trackNumber', 0), 'url': x.get('previewUrl', '')} for x in t]
        except Exception:
            time.sleep(6)
    return None

sel = []
for r in rows:
    k = 'track:' + r['kvKey']
    if k in done or r['status'] == 'in-original' or r['status'] == 'no-apple':
        continue
    fl = list(r.get('flags') or [])
    if RM.search(r.get('collectionName', '')) and (r.get('pos') or 0) > 8 and 'rm-late' not in fl:
        fl.append('rm-late')
    if r['status'] == 'replace' or fl:
        r['flags'] = fl
        sel.append(r)
print('selected', len(sel))
items = []
for r in sel:
    i = idf.get(r['mapKey'])
    tr = i['best']['tracks'] if i and str(i['best'].get('collectionId')) == r['cid'] else apple_tracks(r['cid'], r.get('sf'))
    if not tr:
        print('no tracks', r['kvKey'])
        continue
    lst, disc = [], None
    for p, t in enumerate(tr, 1):
        if disc is not None and t.get('disc', 1) != disc:
            lst.append(f"— disc {t.get('disc', 1)} —")
        disc = t.get('disc', 1)
        lst.append(f"{p}. {t['name']}")
    dz = ', '.join(f"{a.split(':', 3)[3]} ({a.split(':', 3)[1]} 軌)" for a in (r.get('dzAlbums') or []))
    items.append({'k': 'track:' + r['kvKey'], 'card': f"{r['artist']} — {r['album']} ({r['year']})", 'apple': f"{r['collectionName']} [{len(tr)} 軌]",
                  'tracks': lst, 'preview': f"{r['pos']}. {r['preview']}", 'deezer': dz, 'flags': r['flags'] + ([f"machine-proposed replacement {r['replacement']['pos']}"] if r['status'] == 'replace' else [])})
start = max([int(re.search(r'tk-(\d+)', f).group(1)) for f in glob.glob(D + 'rv-batches/tk-*.json')] or [0]) + 1
for a in sys.argv[1:]:
    if a.startswith('--start='):
        start = int(a[8:])
files = []
for b in range(0, len(items), 40):
    fn = D + f'rv-batches/tk-{start + b // 40:03d}.json'
    json.dump(items[b:b + 40], open(fn, 'w'), ensure_ascii=False, indent=1)
    files.append(fn)
print(len(items), 'items →', files)
