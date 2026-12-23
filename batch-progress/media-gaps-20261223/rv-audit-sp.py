# 已上線 Spotify 連結的抽樣稽核（12-23）：自動寫入（非審核通過）的連結分層抽 200 筆，交同一套 judge＋skeptic（sp3 規則）重看。
# 題目 k = audit:<kvKey>（sp-apply 不讀 audit: 題，只供主線追查）。用法：python3 rv-audit-sp.py <起始批號>
import json, glob, os, random, re, sys
D = os.path.dirname(os.path.abspath(__file__)) + '/'
seed = json.load(open(D + '../../seed_cards.json'))
cls = set(f"{str(r[0]).strip().lower()}|{str(r[1]).strip().lower()}" for r in seed if isinstance(r[5], list) and 'classical' in r[5])
inv = {c['kvKey']: c for c in json.load(open(D + 'inventory.json'))}
manual = set()
for f in glob.glob(D + 'sp-*manual*.json'):
    if f.endswith('-log.json'): continue
    for a in json.load(open(f)): manual.add(a['key'])
pool = {}
for f in sorted(glob.glob(D + 'sp-plan-w*.json')):
    w = f.split('sp-plan-')[1][:-5]
    apf = D + f'sp-applied-{w}.json'
    if not os.path.exists(apf): continue
    ap = set(a['key'] if isinstance(a, dict) else a for a in json.load(open(apf)))
    for p in json.load(open(f)):
        k = p['key']
        if k not in ap or p.get('how') == 'reviewed' or k.replace('cover6:', '') in cls or k in manual: continue
        pool[k] = (w, p)
done = set()
for f in glob.glob(D + 'rv-batches/sp-*.json'):
    for x in json.load(open(f)):
        if x['k'].startswith('audit:'): done.add(x['k'][6:])
keys = [k for k in pool if k not in done and k in inv]
cjk = lambda s: bool(re.search(r'[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]', s))
gap = [k for k in keys if inv[k].get('year') and pool[k][1].get('spYear') and abs(pool[k][1]['spYear'] - inv[k]['year']) > 2]
cj = [k for k in keys if k not in gap and cjk(inv[k]['artist'] + inv[k]['album'])]
rest = [k for k in keys if k not in gap and k not in cj]
rnd = random.Random(20261223)
pick = rnd.sample(gap, min(60, len(gap))) + rnd.sample(cj, min(40, len(cj))) + rnd.sample(rest, min(100, len(rest)))
items = []
for k in pick:
    w, p = pool[k]; c = inv[k]
    pg = D + f"sp-pages/{p['id']}.json"
    d = json.load(open(pg)) if os.path.exists(pg) else {}
    tw = d.get('tw'); tw = 'true' if tw is True else ('false' if tw is False else 'null')
    if d.get('markets') == 0: tw = 'null'
    sp = f"{', '.join(p.get('spArtists') or [])} — {p.get('spName')} ({p.get('spYear')}, {d.get('type', '?')}, {d.get('n', '?')} 軌, 台灣可播 {tw})"
    x = {'k': 'audit:' + k, 'card': f"{c['artist']} — {c['album']} ({c.get('year')})", 'spotify': sp, 'id': p['id'],
         'flags': 'audit (already linked by the automatic matcher; a reject removes the link)', 'via': p.get('via')}
    if d.get('tracks'): x['tracks'] = d['tracks'][:12]
    items.append(x)
start = int(sys.argv[1])
files = []
for i in range(0, len(items), 40):
    fn = D + f'rv-batches/sp-{start + i // 40:03d}.json'
    json.dump(items[i:i + 40], open(fn, 'w'), ensure_ascii=False, indent=1); files.append(fn)
print(json.dumps({'pool': len(keys), 'gap': len(gap), 'cjk': len(cj), 'rest': len(rest), 'items': len(items), 'files': files}, ensure_ascii=False))
