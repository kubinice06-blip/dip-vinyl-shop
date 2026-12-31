# 試聽自動上線條目（deezer-strict／apple-strict／apple-strict-search，未經審核）的抽樣稽核（12-23）：抽 120 筆交 v4 規則 judge＋skeptic。
# 題目 k = audit:<kvKey>（pv-plan／pv-apply 的 accepted() 只看本鍵與 stale:，audit: 不影響套用，只供主線追查）。用法：python3 rv-audit-pv.py <起始批號>
import json, glob, os, random, sys
D = os.path.dirname(os.path.abspath(__file__)) + '/'
m = json.load(open(D + '../../data/apple-audio-map-v1.json'))['entries']
inv = {}
for c in json.load(open(D + 'inventory.json')): inv[c['mapKey']] = c
idf = {}
for l in open(D + 'identify.jsonl'):
    try: r = json.loads(l); idf[r['kvKey']] = r
    except Exception: pass
done = set()
for f in glob.glob(D + 'rv-batches/pv-*.json'):
    for x in json.load(open(f)):
        if x['k'].startswith('audit:'): done.add(x['k'][6:])
pool = [(k, e) for k, e in m.items() if e.get('source') == 'media-gaps-20261223' and e.get('status') == 'matched' and e.get('note') in ('deezer-strict', 'apple-strict', 'apple-strict-search') and k in inv and inv[k]['kvKey'] not in done]
rnd = random.Random(1223)
pick = rnd.sample(pool, min(120, len(pool)))
items = []
for k, e in pick:
    c = inv[k]; r = idf.get(c['kvKey'], {}); b = r.get('best') or {}; dz = b.get('dz') or r.get('dz') or {}
    x = {'k': 'audit:' + c['kvKey'], 'card': f"{c['artist']} — {c['album']} ({c.get('year')})",
         'apple': f"{e.get('artistName')} — {e.get('collectionName')} [Apple {e.get('storefront')}, {e.get('previewTrackCount')} 軌; preview track: {e.get('previewTrackName')}]",
         'flags': 'audit (already live: matched automatically by strict rules; a reject removes the preview)'}
    if dz.get('title'): x['deezer'] = f"{dz.get('artist')} — {dz.get('title')} ({dz.get('date', '')}, {dz.get('type', '')}, {dz.get('nb', '?')} 軌)"
    tr = [t.get('name') for t in sorted(b.get('tracks') or [], key=lambda t: (t.get('disc', 1), t.get('n', 0)))][:12]
    if tr and str(b.get('collectionId')) == str(e.get('collectionId')): x['tracks'] = tr
    items.append(x)
start = int(sys.argv[1]); files = []
for i in range(0, len(items), 40):
    fn = D + f'rv-batches/pv-{start + i // 40:03d}.json'
    json.dump(items[i:i + 40], open(fn, 'w'), ensure_ascii=False, indent=1); files.append(fn)
print(json.dumps({'pool': len(pool), 'items': len(items), 'withTracks': sum(1 for x in items if x.get('tracks')), 'files': files}, ensure_ascii=False))
