# 內文的思源黑體：從站上 fonts/read/ 的切片裡挑這一頁用到的字，合成一個檔（要 fonttools、brotli）
# python3 read-font.py fonts/read.css 字表.txt 輸出.woff2
import re, sys, os, tempfile
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.merge import Merger
css, chars, out = sys.argv[1:4]; need = {ord(c) for c in open(chars, encoding='utf8').read() if ord(c) > 31}; got = set(); L = []; tmp = tempfile.mkdtemp()
for u, r in re.findall(r'src:url\(([^)]+)\)[^;]*;unicode-range:([^}]+)\}', open(css, encoding='utf8').read()):
    S = set()
    for x in r.split(','): a, _, b = x.strip()[2:].partition('-'); S |= set(range(int(a, 16), int(b or a, 16) + 1))
    S &= need - got
    if not S: continue
    f = TTFont(os.path.join(os.path.dirname(css), u)); S &= set(f.getBestCmap())
    if not S: continue
    o = subset.Options(); o.layout_features = []; o.hinting = False; o.name_IDs = []; o.drop_tables += ['GSUB', 'GPOS', 'GDEF', 'vhea', 'vmtx', 'VORG', 'BASE', 'gasp', 'STAT', 'meta', 'DSIG']
    s = subset.Subsetter(o); s.populate(unicodes=S); s.subset(f); f.flavor = None; p = os.path.join(tmp, f'{len(L)}.ttf'); f.save(p); L.append(p); got |= S
m = Merger().merge(L); m.flavor = 'woff2'; m.save(out); print('內文字型', len(got), '字', os.path.getsize(out) // 1024, 'KB，沒有的：', ''.join(chr(c) for c in sorted(need - got)) or '無')
