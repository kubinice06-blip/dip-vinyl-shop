#!/usr/bin/env python3
"""店裡架上的唱片，封面放在 Cover Art Archive 的，存一份縮圖到自己站上。

為什麼：那邊每張圖要轉兩次網址、1–5 秒才來，有時直接斷線；店裡一百多張有三十幾張靠它，牆上就缺角。
做法：讀 data/shop/cards.json，抓 1200 px 那一檔，存成 data/shop/covers/<編號前 13 碼>-400.webp 與 -1000.webp，
再把編號寫進 dip-cover.js 的 OWN。沒列到的照舊抓原網址；後台換過封面的，網址不同，自然不會用到舊的這份。

用法：python3 scripts/build-shop-covers.py        已經有檔的跳過
      python3 scripts/build-shop-covers.py --all  全部重抓
要裝 Pillow。店裡新進貨之後跑一次就好，不跑也不會壞。"""
import io, json, pathlib, re, sys, time, urllib.request
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'data/shop/covers'
CAA = re.compile(r'https?://(?:www\.)?coverartarchive\.org/(release(?:-group)?)/([\da-f-]{36})/front(?:-\d+)?$', re.I)

def grab(kind, uid):
    for n in range(5):
        try:
            q = urllib.request.Request(f'https://coverartarchive.org/{kind}/{uid}/front-1200', headers={'User-Agent': 'Mozilla/5.0'})
            with urllib.request.urlopen(q, timeout=40) as r:
                return Image.open(io.BytesIO(r.read())).convert('RGB')
        except Exception as e:
            err = e
            time.sleep(1.5 * (n + 1))
    print('  抓不到', uid, err)

def main():
    OUT.mkdir(parents=True, exist_ok=True)
    rows = json.loads((ROOT / 'data/shop/cards.json').read_text(encoding='utf-8'))['rows']
    want = {m[2].lower()[:13]: (m[1].lower(), m[2].lower()) for r in rows for x in r if isinstance(x, str) and (m := CAA.match(x))}
    for key, (kind, uid) in want.items():
        files = {px: OUT / f'{key}-{px}.webp' for px in (400, 1000)}
        if '--all' not in sys.argv and all(f.exists() for f in files.values()):
            continue
        im = grab(kind, uid)
        if not im:
            continue
        for px, f in files.items():
            k = min(1, px / max(im.size))
            im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS).save(f, 'WEBP', quality=80, method=6)
        print('  ✓', key, im.size)
    for f in OUT.glob('*.webp'):                      # 已經不在架上的收掉
        if f.stem.rsplit('-', 1)[0] not in want:
            f.unlink()
    have = sorted(k for k in want if (OUT / f'{k}-400.webp').exists() and (OUT / f'{k}-1000.webp').exists())
    js = ROOT / 'dip-cover.js'
    s = js.read_text(encoding='utf-8')
    new, n = re.subn(r"const OWN = new Set\('[^']*'", "const OWN = new Set('" + ' '.join(have) + "'", s)
    assert n == 1, 'dip-cover.js 找不到 OWN 那一行'
    if new != s:
        js.write_text(new, encoding='utf-8')
    size = sum(f.stat().st_size for f in OUT.glob('*.webp'))
    print(f'架上 {len(want)} 張封面在 Cover Art Archive，站上有 {len(have)} 張，共 {size / 1e6:.1f} MB')

main()
