# 舊條目「盤名完全相同」捷徑放行的試聽（pv-apply B/C 迴圈 how=map-title-exact，本輪辨識沒有獨立選到同一張）全數稽核（12-23 05:15 UTC）。
# 起因：Dexter Gordon《Cry Me a River》靠這條捷徑放行，結果是同名的 1945–55 公版合輯（33 軌）。標準曲名、同名專輯的風險最高。
# 題目 k = audit:<kvKey>（不影響 pv-plan／pv-apply；reject 由主線逐張修正或撤回）。附 Apple lookup 的發行日、版權行、完整曲目前 15 首。
# 用法：python3 rv-audit-exact.py <起始批號>
import json, glob, os, sys, time, urllib.request
D = os.path.dirname(os.path.abspath(__file__)) + '/'
m = json.load(open(D + '../../data/apple-audio-map-v1.json'))['entries']
inv = {c['kvKey']: c for c in json.load(open(D + 'inventory.json'))}
ap = json.load(open(D + 'pv-applied.json'))
done = set()
for f in glob.glob(D + 'rv-batches/pv-*.json'):
    for x in json.load(open(f)):
        if x['k'].startswith('audit:'):
            done.add(x['k'][6:])
SKIP = {'cover6:dexter gordon|cry me a river'}  # 已由試聽曲稽核抓到、主線改正
pool = [a for a in ap if a['how'] == 'map-title-exact' and a['key'] not in done and a['key'] not in SKIP]
print('pool', len(pool))

def lookup(cid, sf):
    for i in range(4):
        try:
            u = f'https://itunes.apple.com/lookup?id={cid}&entity=song&country={sf or "TW"}&limit=200'
            d = json.load(urllib.request.urlopen(u, timeout=30))['results']
            time.sleep(3.2)
            col = next((x for x in d if x.get('wrapperType') == 'collection'), None)
            t = [x for x in d if x.get('wrapperType') == 'track' and str(x.get('collectionId')) == str(cid)]
            t.sort(key=lambda x: (x.get('discNumber', 1), x.get('trackNumber', 0)))
            return col, t
        except Exception:
            time.sleep(6)
    return None, []

items = []
for a in pool:
    c = inv[a['key']]
    e = m[c['mapKey']]
    col, t = lookup(e['collectionId'], e.get('storefront'))
    meta = ''
    if col:
        meta = f", released {col.get('releaseDate', '')[:10]}, {col.get('copyright', '')[:70]}"
    x = {'k': 'audit:' + a['key'], 'card': f"{c['artist']} — {c['album']} ({c.get('year')})",
         'apple': f"{e.get('artistName')} — {e.get('collectionName')} [Apple {e.get('storefront')}, {len(t) or e.get('previewTrackCount')} 軌{meta}; preview track: {e.get('previewTrackName')}]",
         'flags': 'audit (an OLD automatic Apple match that went live only because the store title is IDENTICAL to the card title; nobody checked it is the same release — identical titles are often a different same-named release: a budget/public-domain compilation named after a standard, a different album with the same title, a live or re-recorded version; a reject removes the preview)'}
    if t:
        x['tracks'] = [s['trackName'] for s in t][:15]
    items.append(x)
start = int(sys.argv[1])
files = []
for i in range(0, len(items), 40):
    fn = D + f'rv-batches/pv-{start + i // 40:03d}.json'
    json.dump(items[i:i + 40], open(fn, 'w'), ensure_ascii=False, indent=1)
    files.append(fn)
print(json.dumps({'items': len(items), 'files': files}, ensure_ascii=False))
