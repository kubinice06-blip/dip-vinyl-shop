# 試聽撤下（主線）：身分稽核 reject、又找不到正確版本的卡，把地圖條目降回 review（前台回到撤下前的狀態：
# B 狀態檔恢復「沒試聽」、C YT 固定卡回到 YT），pv-verdicts 本鍵與 stale: 鍵記主線 reject，pv-apply 不會再放行。
# 用法：python3 pv-retract.py <list.json>   list：[{kvKey, why}]；log 累加在 pv-retract-manual-log.json（已撤過的鍵跳過）。之後跑 pv-apply.mjs、pv-check.mjs。
import json, sys, os
D = os.path.dirname(os.path.abspath(__file__)) + '/'
MAP = D + '../../data/apple-audio-map-v1.json'
lst = json.load(open(sys.argv[1]))
doc = json.load(open(MAP))
inv = {c['kvKey']: c for c in json.load(open(D + 'inventory.json'))}
LOG = D + 'pv-retract-manual-log.json'
log = json.load(open(LOG)) if os.path.exists(LOG) else []
seen = {x['kvKey'] for x in log}
v = json.load(open(D + 'pv-verdicts.json'))
n = 0
for x in lst:
    k = x['kvKey']
    if k in seen:
        continue
    mk = inv[k]['mapKey']
    cur = doc['entries'].get(mk)
    if not cur or cur.get('status') != 'matched':
        print('skip (not matched)', k); continue
    log.append({'kvKey': k, 'mapKey': mk, 'why': x['why'], 'before': cur})
    doc['entries'][mk] = {**cur, 'status': 'review', 'note': (cur.get('note') + '；' if cur.get('note') else '') + 'media-gaps-20261223 身分稽核：配錯盤，撤下（' + x['why'] + '）'}
    for kk in (k, 'stale:' + k):
        v[kk] = {'verdict': 'reject', 'reason': '主線（身分稽核）：' + x['why'], 'rules': 'v4', 'by': 'main'}
    n += 1
open(MAP, 'w').write(json.dumps(doc, ensure_ascii=False, indent=1) + '\n')
json.dump(v, open(D + 'pv-verdicts.json', 'w'), ensure_ascii=False, indent=1)
json.dump(log, open(LOG, 'w'), ensure_ascii=False, indent=1)
print('retracted', n)
