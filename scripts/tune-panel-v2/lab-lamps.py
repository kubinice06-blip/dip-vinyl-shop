#!/usr/bin/env python3
"""頻率光譜試用版：輪子旁邊「沒亮的燈」貼片（tune/lab-lamps.png）。

面板圖 tune/panel-all.png 上，每顆輪子右邊那盞燈（箭頭＋刻度正中那格）本來是亮的。
這支把亮光拿掉，存成三格並排的透明貼片；試用版沒修好的那顆就蓋上去。
底色取同一欄沒被光暈照到的那幾列，而且只有變掉的像素不透明，所以蓋上去看不出接縫。
面板圖重畫過（panel.py）就要重跑一次，燈的位置跟著改 LAMPS。

    python3 scripts/tune-panel-v2/lab-lamps.py
"""
from pathlib import Path
from statistics import median

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
LAMPS = {'x': (368, 1080), 'y': (776, 1080), 'z': (1190, 1080)}   # 每盞燈在面板圖上的左上角
W, H = 140, 104
CLEAN = range(87, 99)   # 這幾列沒有光暈，拿來當底色

panel = Image.open(ROOT / 'tune/panel-all.png').convert('RGB')
sheet = Image.new('RGBA', (W * len(LAMPS), H), (0, 0, 0, 0))
for i, (left, top) in enumerate(LAMPS.values()):
    px = panel.crop((left, top, left + W, top + H)).load()
    for x in range(W):
        base = tuple(int(median(px[x, y][c] for y in CLEAN)) for c in range(3))
        for y in range(86):
            c = px[x, y]
            lit = max(c) > 90 and ((43 <= y <= 60 and 54 <= x <= 113) or (x <= 33 and 30 <= y <= 67))   # 正中那格刻度、箭頭
            tick = 65 <= x <= 92 and (9 <= y <= 18 or 31 <= y <= 40 or 70 <= y <= 88)                   # 上下的細刻度照留
            if (tick and max(c) > 110) or max(abs(c[j] - base[j]) for j in range(3)) <= 3:
                continue
            keep = .24 if lit else 0
            sheet.putpixel((W * i + x, y), tuple(int(base[j] + (c[j] - base[j]) * keep) for j in range(3)) + (255,))
out = ROOT / 'tune/lab-lamps.png'
sheet.save(out, optimize=True)
print(out.relative_to(ROOT), out.stat().st_size, 'bytes')
