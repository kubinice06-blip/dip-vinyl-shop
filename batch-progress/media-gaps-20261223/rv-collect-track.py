# 收試聽曲稽核（media-gaps-track-audit）的裁定 → pv-track-verdicts.json（累積）＋ pv-track-fix.json（要換曲的清單，給 pv-audit-fix.mjs）
# 最終裁定：judge 與反方 agree → 照 judge；反方不同意 → contested（列出，主線逐張看）；unsure → 不動。
# 換曲的位置對回曲目：用出題時同一個來源（identify 的 Apple 曲目、否則 Apple lookup 排序後）取 trackId。
# 用法：python3 rv-collect-track.py <journal.jsonl>...
import json, os, sys, glob, time, urllib.request
D = os.path.dirname(os.path.abspath(__file__)) + '/'
items = {}
for f in sorted(glob.glob(D + 'rv-batches/tk-*.json')):
    for x in json.load(open(f)):
        items[x['k']] = x
VF = D + 'pv-track-verdicts.json'
out = json.load(open(VF)) if os.path.exists(VF) else {}
judge, skep = {}, {}
for jf in sys.argv[1:]:
    for l in open(jf):
        if not l.strip():
            continue
        try:
            e = json.loads(l)
        except Exception:
            continue
        v = e.get('result')
        if isinstance(v, str):
            try:
                v = json.loads(v)
            except Exception:
                continue
        for x in (v or {}).get('verdicts', []) if isinstance(v, dict) else []:
            if not x.get('k'):
                continue
            (skep if 'agree' in x else judge)[x['k']] = x
idf = {}
for l in open(D + 'identify.jsonl'):
    if not l.strip():
        continue
    try:
        r = json.loads(l)
    except Exception:
        continue
    if (r.get('best') or {}).get('tracks'):
        idf[r['kvKey']] = r
mp = json.load(open(os.path.join(D, '..', '..', 'data', 'apple-audio-map-v1.json')))['entries']
inv = {c['kvKey']: c for c in json.load(open(D + 'inventory.json'))}

def tracks_for(kv):
    e = mp[inv[kv]['mapKey']]
    r = idf.get(kv)
    if r and str(r['best'].get('collectionId')) == str(e.get('collectionId')):
        return [{'id': str(t.get('id')), 'name': t['name']} for t in r['best']['tracks']]
    for i in range(4):
        try:
            u = f"https://itunes.apple.com/lookup?id={e['collectionId']}&entity=song&country={e.get('storefront') or 'TW'}&limit=200"
            d = json.load(urllib.request.urlopen(u, timeout=30))['results']
            t = [x for x in d if x.get('wrapperType') == 'track' and str(x.get('collectionId')) == str(e['collectionId'])]
            t.sort(key=lambda x: (x.get('discNumber', 1), x.get('trackNumber', 0)))
            time.sleep(3.2)
            return [{'id': str(x['trackId']), 'name': x['trackName']} for x in t]
        except Exception:
            time.sleep(6)
    return None

stat = {'ok': 0, 'replace': 0, 'unsure': 0, 'contested': 0, 'missing': 0}
for k, it in items.items():
    j = judge.get(k)
    if not j:
        if k not in out:
            stat['missing'] += 1
        continue
    s = skep.get(k)
    if s is None:
        final = 'contested'
    elif s['agree']:
        final = j['verdict']
    else:
        final = 'contested'
    rec = {'final': final, 'judge': j, 'skeptic': s, 'card': it['card'], 'apple': it['apple'], 'preview': it['preview']}
    if final == 'replace':
        rec['replacement'] = j['replacement']
    out[k] = rec
    stat[final] += 1
json.dump(out, open(VF, 'w'), ensure_ascii=False, indent=1)
print('this run', stat, '| total verdicts', len(out))
# 換曲清單（只收 final replace；contested 由主線看過後手動加 final_override）
fix, seen = [], set()
FX = D + 'pv-track-fix.json'
old = json.load(open(FX)) if os.path.exists(FX) else []
for x in old:
    seen.add(x['kvKey'])
fix = list(old)
for k, rec in out.items():
    kv = k[len('track:'):]
    fin = rec.get('final_override') or rec['final']
    pos = rec.get('replacement_override') or rec.get('replacement')
    if fin != 'replace' or kv in seen or not pos:
        continue
    tr = tracks_for(kv)
    if not tr or pos < 1 or pos > len(tr):
        print('bad position', kv, pos)
        continue
    t = tr[pos - 1]
    fix.append({'kvKey': kv, 'collectionId': None, 'storefront': None, 'track': t['name'], 'trackId': t['id'], 'note': 'track-audit',
                'why': f"試聽曲稽核：{rec['preview']} 不在原盤／非專輯版本 → 換 {pos}. {t['name']}｜{rec['judge']['reason']}" + (f"｜反方：{rec['skeptic']['reason']}" if rec.get('skeptic') else '')})
    seen.add(kv)
json.dump(fix, open(FX, 'w'), ensure_ascii=False, indent=1)
print('fix list', len(fix), '(new', len(fix) - len(old), ')')
for k, rec in out.items():
    if rec['final'] in ('contested', 'unsure') and not rec.get('final_override'):
        s = rec.get('skeptic') or {}
        print(f"[{rec['final']}] {rec['card']} | {rec['apple'][:50]} | ♪{rec['preview'][:40]} | J:{rec['judge']['verdict']}/{rec['judge'].get('replacement')} {rec['judge']['reason'][:90]} | S:{s.get('verdict')}/{s.get('replacement')} {str(s.get('reason'))[:90]}")
