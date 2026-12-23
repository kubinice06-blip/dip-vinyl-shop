# 全面身分稽核（12-23 06:20 UTC）：抽查以外、沒有人審過身分就上線的試聽條目全部出題。
#   A. 本輪自動寫入（deezer-strict／apple-strict／apple-strict-search）、還沒被 rv-audit-pv 抽到的
#   B. 舊條目靠「本輪辨識也選到同一張」（identify-agrees）放行的（狀態檔過期／YT 固定卡）
# 起因：Earl Hooker《Sweet Black Angel》走 B 路徑放行，辨識也選到同一張——同名同藝人的 ℗2017 AP Digital 早期單曲合輯（17 軌），
# 不是 1969 Blue Thumb 原盤；辨識的嚴格比對只看盤名＋藝人，同名合輯兩邊都會選到。
# 題目附 Apple 發行日與版權行（批次 lookup，一次 150 個 ID），廉價合輯的版權行是最強的線索。
# k = audit:<kvKey>（不影響 pv-plan／pv-apply；reject 由主線處理）。用法：python3 rv-audit-all.py <起始批號>
import json, glob, os, sys, time, urllib.request
D = os.path.dirname(os.path.abspath(__file__)) + '/'
m = json.load(open(D + '../../data/apple-audio-map-v1.json'))['entries']
inv = {c['kvKey']: c for c in json.load(open(D + 'inventory.json'))}
byMap = {c['mapKey']: c for c in inv.values()}
idf = {}
for l in open(D + 'identify.jsonl'):
    try:
        r = json.loads(l)
        idf[r['kvKey']] = r
    except Exception:
        pass
done = set()
for f in glob.glob(D + 'rv-batches/pv-*.json'):
    for x in json.load(open(f)):
        if x['k'].startswith('audit:'):
            done.add(x['k'][6:])
DECIDED = {'cover6:earl hooker|sweet black angel', 'cover6:dexter gordon|cry me a river', 'cover6:louis armstrong|the complete hot five and hot seven recordings, volume 1'}
pool = []
for mk, e in m.items():
    c = byMap.get(mk)
    if not c or c['kvKey'] in done or c['kvKey'] in DECIDED:
        continue
    if e.get('source') == 'media-gaps-20261223' and e.get('status') == 'matched' and e.get('note') in ('deezer-strict', 'apple-strict', 'apple-strict-search'):
        pool.append((c, e, 'A'))
for a in json.load(open(D + 'pv-applied.json')):
    if a['how'] != 'identify-agrees' or a['key'] in done or a['key'] in DECIDED:
        continue
    c = inv[a['key']]
    e = m.get(c['mapKey'])
    if e and e.get('status') == 'matched':
        pool.append((c, e, 'B'))
print('pool', len(pool), {p: sum(1 for x in pool if x[2] == p) for p in 'AB'})
# 批次 lookup：發行日、版權行、曲目數
meta = {}
ids = sorted({str(e['collectionId']) for _, e, _ in pool})
for i in range(0, len(ids), 150):
    chunk = ids[i:i + 150]
    for sf in ('TW', 'US', 'JP', 'GB'):
        need = [x for x in chunk if x not in meta]
        if not need:
            break
        for t in range(4):
            try:
                d = json.load(urllib.request.urlopen(f"https://itunes.apple.com/lookup?id={','.join(need)}&country={sf}", timeout=60))['results']
                for x in d:
                    if x.get('wrapperType') == 'collection':
                        meta[str(x['collectionId'])] = x
                break
            except Exception:
                time.sleep(8)
        time.sleep(3.5)
print('meta', len(meta), 'of', len(ids))
items = []
for c, e, path in pool:
    r = idf.get(c['kvKey'], {})
    b = r.get('best') or {}
    mt = meta.get(str(e['collectionId']), {})
    info = f", {mt.get('trackCount', e.get('previewTrackCount'))} 軌, released {mt.get('releaseDate', '')[:10]}, {mt.get('copyright', '')[:80]}" if mt else ''
    x = {'k': 'audit:' + c['kvKey'], 'card': f"{c['artist']} — {c['album']} ({c.get('year')})",
         'apple': f"{e.get('artistName')} — {e.get('collectionName')} [Apple {e.get('storefront')}{info}; preview track: {e.get('previewTrackName')}]",
         'flags': ('audit (already live: matched automatically by strict title+artist rules, never reviewed; a reject removes the preview)' if path == 'A' else
                   'audit (already live: an OLD automatic Apple match, released because this round\'s strict title+artist search picked the same album — never reviewed; a reject removes the preview)')
                  + ' — watch for a SAME-NAMED budget/public-domain compilation or reissue with different content (check the copyright line, release date and tracks), a different album with the same title, live vs studio, re-recording'}
    dz = r.get('dz') or b.get('dz') or {}
    if isinstance(dz, dict) and dz.get('title'):
        x['deezer'] = f"{dz.get('artist')} — {dz.get('title')} ({dz.get('date', '')}, {dz.get('type', '')}, {dz.get('nb', '?')} 軌)"
    if str(b.get('collectionId')) == str(e.get('collectionId')) and b.get('tracks'):
        x['tracks'] = [t.get('name') for t in b['tracks']][:15]
    items.append(x)
start = int(sys.argv[1])
files = []
for i in range(0, len(items), 40):
    fn = D + f'rv-batches/pv-{start + i // 40:03d}.json'
    json.dump(items[i:i + 40], open(fn, 'w'), ensure_ascii=False, indent=1)
    files.append(fn)
print(json.dumps({'items': len(items), 'withTracks': sum(1 for x in items if x.get('tracks')), 'files': [os.path.basename(f) for f in files]}, ensure_ascii=False))
