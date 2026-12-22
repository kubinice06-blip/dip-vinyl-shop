#!/usr/bin/env python3
"""Apple 縮圖跟站上現用的封面是不是同一張圖（fly-record.mjs diff-jobs 之後跑；可中斷續跑）。

各抓一張小圖，算橫直兩個方向的差異雜湊（128 位元）加整體顏色。漢明距離 ≥50，或 ≥30 且色差 ≥60 ＝不同圖
（門檻是把兩邊並排看過定的），寫進 diff.json {雜湊: 1}，pack 時這些留站上的封面。
"""
import concurrent.futures as cf, io, json, os, sys, urllib.request
from PIL import Image
W = os.environ.get('FLY_WORK', '/tmp/fly-record') + '/'; UA = {'User-Agent': 'dip-vinyl-repair/1.0 (https://dipvinyl.tw)'}
jobs = json.load(open(W + 'diff-jobs.json')); raw = W + 'diff-raw.json'; done = json.load(open(raw)) if os.path.exists(raw) else {}
def get(u):
    with urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=25) as r: return Image.open(io.BytesIO(r.read())).convert('RGB')
def sig(im):
    g = im.convert('L'); a = list(g.resize((9, 8), Image.BOX).getdata()); b = list(g.resize((8, 9), Image.BOX).getdata())
    return [a[y*9+x] > a[y*9+x+1] for y in range(8) for x in range(8)] + [b[y*8+x] > b[(y+1)*8+x] for y in range(8) for x in range(8)], list(im.resize((4, 4), Image.BOX).getdata())
def one(j):
    try:
        A, B = sig(get(j[1])), sig(get(j[2])); return j[0], [sum(x != y for x, y in zip(A[0], B[0])), round(sum(abs(p - q) for u, v in zip(A[1], B[1]) for p, q in zip(u, v)) / 48, 1)]
    except Exception: return j[0], None
def keep():
    json.dump(done, open(raw + '.tmp', 'w')); os.replace(raw + '.tmp', raw)
todo = [j for j in jobs if j[0] not in done]; print('要比', len(todo), flush=True)
with cf.ThreadPoolExecutor(int(sys.argv[1]) if len(sys.argv) > 1 else 12) as ex:
    for n, (k, v) in enumerate(ex.map(one, todo), 1):
        if v: done[k] = v
        if n % 300 == 0: keep(); print(n, len(done), flush=True)
keep(); diff = {k: 1 for k, (d, c) in done.items() if d >= 50 or (d >= 30 and c >= 60)}
json.dump(diff, open(W + 'diff.json', 'w')); print('比過', len(done), '不同圖', len(diff))
