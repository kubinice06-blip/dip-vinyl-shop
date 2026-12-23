# Wikidata 專輯（有 Spotify 專輯 ID P2205 或 Apple Music 專輯 ID P2281）整批抓：ID、MB release group、發行日、盤名、演出者名
# → wd-albums.json。免任何 API 額度；分語言查，避免 60 秒逾時。
import json, time, urllib.request, urllib.parse, sys
EP = 'https://query.wikidata.org/sparql'
H = {'Accept': 'application/sparql-results+json', 'User-Agent': 'dip-vinyl-tools/1.0 ( media-gaps audit )'}
SEL = '{ ?i wdt:P2205 [] } UNION { ?i wdt:P2281 [] }'
def q(s):
  for t in range(5):
    try:
      req = urllib.request.Request(EP + '?' + urllib.parse.urlencode({'query': s}), headers=H)
      return json.load(urllib.request.urlopen(req, timeout=120))['results']['bindings']
    except Exception as e:
      print('retry', t, str(e)[:120], file=sys.stderr); time.sleep(20 * (t + 1))
  raise SystemExit('query failed: ' + s[:200])
A = {}
def ent(b): return A.setdefault(b['i']['value'].rsplit('/', 1)[1], {'sp': set(), 'am': set(), 'rg': set(), 'y': set(), 't': set(), 'a': set()})
for prop, key in [('P2205', 'sp'), ('P2281', 'am'), ('P436', 'rg')]:
  rows = q(f'SELECT ?i ?v WHERE {{ {SEL} ?i wdt:{prop} ?v }}')
  for b in rows: ent(b)[key].add(b['v']['value'])
  print(prop, len(rows), file=sys.stderr); time.sleep(2)
rows = q(f'SELECT ?i ?d WHERE {{ {SEL} ?i wdt:P577 ?d }}')
for b in rows: ent(b)['y'].add(b['d']['value'][:4])
print('P577', len(rows), file=sys.stderr)
LANGS = ['en', 'ja', 'zh', 'zh-hant', 'zh-tw', 'zh-hk', 'ko', 'es', 'pt', 'fr', 'de', 'it', 'tr', 'id', 'mul', 'nl', 'sv', 'fi', 'pl', 'ru', 'el', 'th', 'vi', 'ms', 'ca', 'cs', 'hu', 'ro', 'da', 'nb']
for grp in [LANGS[i:i + 5] for i in range(0, len(LANGS), 5)]:
  f = ','.join(f'"{l}"' for l in grp)
  for what, key in [('?i rdfs:label ?l', 't'), ('?i skos:altLabel ?l', 't'), ('?i wdt:P175 ?p . ?p rdfs:label ?l', 'a'), ('?i wdt:P175 ?p . ?p skos:altLabel ?l', 'a')]:
    rows = q(f'SELECT ?i ?l WHERE {{ {SEL} {what} FILTER(LANG(?l) IN ({f})) }}')
    for b in rows: ent(b)[key].add(b['l']['value'])
    print(grp[0], key, len(rows), file=sys.stderr); time.sleep(1.5)
out = {k: {x: sorted(v[x]) for x in v if v[x]} for k, v in A.items()}
json.dump(out, open('wd-albums.json', 'w'), ensure_ascii=False)
print('items', len(out), 'sp', sum(1 for v in out.values() if v.get('sp')), 'am', sum(1 for v in out.values() if v.get('am')))
