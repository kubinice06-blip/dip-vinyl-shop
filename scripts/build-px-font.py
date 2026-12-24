#!/usr/bin/env python3
# 像素字型的補字：tune/cubic11/Cubic_11.woff2（俐方體 11 號）沒有的符號與重音字母，用同一套 12 格畫法補成
# tune/cubic11/dip-px.woff2。樣式裡排在 'Cubic 11' 後面，缺字才會用到它，畫面上不會混到平滑的字。
# 重音字母是把俐方體的字母加上附加符號拼出來的，所以這個檔跟俐方體一樣採 SIL OFL 1.1，另取名字 Dip Px。
# 手機會先用存著的舊字型，重做之後 dip-pixel.css 與 dip-tune-fly.js 裡的 dip-px.woff2?v= 要一起加一。
# 韓文另外一個檔 tune/cubic11/dip-px-kr.woff2（樣式裡限定只有出現韓文才下載）：取自 Galmuri11（SIL OFL 1.1），同樣一個字 12 格，
# 收 KS X 1001 的 2,350 個字與單獨的字母，以後上新的韓國唱片不必重做。
# 用法：pip install fonttools brotli；python3 scripts/build-px-font.py
#   韓文要重做才需要：npm pack galmuri@2.40.3 解開，python3 scripts/build-px-font.py --kr package/dist/Galmuri11.ttf
#   首頁「歌荒救星」那一塊改了字：python3 scripts/build-px-font.py --hub（只切那幾十個字，一開頁就能先載；dip-pixel.css 與 index.html 的 ?v= 要一起加一）
import json, glob, os, sys, unicodedata as U
from fontTools.ttLib import TTFont
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'
SRC = TTFont(ROOT + 'tune/cubic11/Cubic_11.woff2'); CM = SRC.getBestCmap(); GS = SRC.getGlyphSet()

def bits(ch):                                   # 字 → (寬幾格, {(x, y)…})；一格 100 單位，基線是 y=-1 的下緣
    g = GS[CM[ord(ch)]]; p = DecomposingRecordingPen(GS); g.draw(p); cs = []; cur = []
    for op, a in p.value:
        if op == 'moveTo': cur = [a[0]]
        elif op == 'lineTo': cur.append(a[0])
        elif op in ('qCurveTo', 'curveTo'): cur += [q for q in a if q]
        elif op in ('closePath', 'endPath'): cs.append(cur)
    def inside(x, y):
        w = 0
        for c in cs:
            for i in range(len(c)):
                (x0, y0), (x1, y1) = c[i], c[(i + 1) % len(c)]
                if (y0 <= y) != (y1 <= y) and x0 + (y - y0) * (x1 - x0) / (y1 - y0) > x: w += 1 if y1 > y0 else -1
        return w != 0
    W = round(g.width / 100)
    return W, {(x, y) for x in range(-2, W + 2) for y in range(-4, 12) if inside(x * 100 + 50, y * 100 + 50)}

def art(rows, top):                             # 直接畫：第一列在 y=top
    return {(x, top - j) for j, r in enumerate(rows) for x, c in enumerate(r) if c == '#'}

ABOVE = {                                       # 附加符號：以字的中線為 0，列從上到下
    '\u0301': ['..#', '.#.'], '\u0300': ['#..', '.#.'], '\u0302': ['.#.', '#.#'], '\u030c': ['#.#', '.#.'],
    '\u0306': ['#...#', '.###.'], '\u0303': ['.#.#', '#.#.'], '\u0304': ['###'], '\u0307': ['#'], '\u0308': ['#.#'],
    '\u030a': ['.##.', '#..#', '#..#', '.##.'], '\u030b': ['.#.#', '#.#.'], '\u0309': ['##.', '..#', '.#.'],
}
def compose(ch):
    nfd = U.normalize('NFD', ch); base, marks = nfd[0], nfd[1:]
    if ord(base) not in CM: return None
    W, B = bits(base); B = set(B)
    if base in 'ij' and any(m in ABOVE for m in marks): B = {p for p in B if p[1] <= 4}      # i、j 的點讓給附加符號
    ups = [m for m in marks if m in ABOVE]; top = max(y for _, y in B)
    if ups and top >= 7 and base.isupper():      # 大寫字母壓矮一列（刪掉跟下一列一樣的那一列），跟字型原有的 Á 同一種做法
        rows = {y: {x for x, q in B if q == y} for y in range(-1, top + 1)}
        same = [y for y in range(1, top) if rows[y] == rows[y - 1]] or [3]
        cut = min(same, key=lambda y: abs(y - 5)); B = {(x, y - 1 if y > cut else y) for x, y in B if y != cut}; top -= 1
    xs = [x for x, _ in B]; mid = (min(xs) + max(xs)) / 2; right = max(xs)
    y0 = max(top + 2, 6)
    if ups == ['\u030c'] and base in 'dtlL':     # ď ť ľ 的勾是右上角一撇
        B |= {(right + 1, 7), (right + 1, 6)}; return W + 1, B
    for k, m in enumerate(ups):
        r = ABOVE[m]; w = max(len(q) for q in r); x0 = round(mid - (w - 1) / 2 + .01)
        if k and m in '\u0301\u0300\u0309' and ups[0] in '\u0302\u0306': x0 += 1
        for j, q in enumerate(r):
            for i, c in enumerate(q):
                if c == '#': B.add((x0 + i, y0 + len(r) - 1 - j))
        y0 += len(r)
    c = round(mid)
    for m in marks:
        if m == '\u0323': B.add((c, -3))                                   # 下面一點
        elif m == '\u0327': B |= {(c, -2), (c - 1, -3)} if base in 'cCsStT' else {(c, -3), (c - 1, -4)}
        elif m == '\u0326': B |= {(c, -3), (c - 1, -4)}
        elif m == '\u0328': B |= {(right - 1, -2), (right, -3)}
        elif m == '\u031b': t = max(y for x, y in B if x >= right - 1 and y <= 7); B |= {(right + 1, t + 1), (right + 1, t)}; W += 1
        elif m not in ABOVE: return None
    return W, B

def shift(B, d): return {(x + d, y) for x, y in B}
def hand():                                     # 拆不開的字母與符號，一個一個畫
    o = {}
    W, l = bits('l'); o['ł'] = (W, l | {(2, 4), (0, 2)})
    W, L = bits('L'); L = shift(L, 1); o['Ł'] = (W + 1, L | {(2, 4), (0, 2)})
    W, d = bits('d'); o['đ'] = (W, d | {(3, 6), (5, 6)})
    W, D = bits('D'); D = shift(D, 1); o['Đ'] = o['Ð'] = (W + 1, D | {(0, 3), (2, 3), (3, 3)})
    W, i = bits('i'); o['ı'] = (W, {p for p in i if p[1] <= 4})
    W, n = bits('n'); o['ŋ'] = (W, n | {(4, -2), (3, -3)})
    o['ɛ'] = (6, art(['.###.', '#...#', '.##..', '#....', '#...#', '.###.'], 4))
    o['ɪ'] = (4, art(['###', '.#.', '.#.', '.#.', '.#.', '###'], 4))
    o['ɣ'] = (6, art(['#...#', '#...#', '.#.#.', '..#..', '.#.#.', '.#.#.', '..#..'], 4))
    o['ς'] = (6, art(['.###.', '#...#', '#....', '#....', '.###.', '....#', '..##.'], 4))
    o['›'] = (5, art(['#...', '.#..', '..#.', '...#', '..#.', '.#..', '#...'], 6)); o['‹'] = (5, art(['...#', '..#.', '.#..', '#...', '.#..', '..#.', '...#'], 6))
    x9 = [''.join('#' if i in (j, 8 - j) else '.' for i in range(9)) for j in range(9)]
    o['✕'] = o['✖'] = o['✗'] = (11, shift(art(x9, 7), 1))
    o['✓'] = (12, art(['..........#', '.........#.', '........#..', '#......#...', '.#....#....', '..#..#.....', '...##......'], 6))
    o['▾'] = (12, art(['.#########.', '..#######..', '...#####...', '....###....', '.....#.....'], 5))
    o['▴'] = (12, art(['.....#.....', '....###....', '...#####...', '..#######..', '.#########.'], 5))
    tri = ['#', '###', '#####', '#######', '########', '########', '#######', '#####', '###', '#']
    o['▶'] = o['►'] = (12, shift(art(tri, 8), 2)); o['▸'] = (8, shift(art(['#', '##', '###', '####', '###', '##', '#'], 6), 1))
    o['⏸'] = (12, shift(art(['###..###'] * 10, 8), 1))
    o['↻'] = (12, art(['...####..#.', '..#....#.#.', '.#......##.', '.#....####.', '.#.........', '.#.......#.', '.#.......#.', '..#.....#..', '...#####...'], 8))
    o['⚠'] = (12, art(['.....#.....', '....#.#....', '....#.#....', '...#.#.#...', '...#.#.#...', '..#..#..#..', '..#..#..#..', '.#.......#.', '.#...#...#.', '#.........#', '###########'], 9))
    o['⚔'] = (12, art(['##.......##', '#.#.....#.#', '.#.#...#.#.', '..#.#.#.#..', '...#.#.#...', '....#.#....', '.#.#.#.#.#.', '..#.....#..', '.#.#...#.#.', '#...#.#...#', '#.........#'], 9))
    o['♫'] = (12, art(['...########', '...#......#', '...########', '...#......#', '...#......#', '...#......#', '.###....###', '####...####', '.##.....##.'], 8))
    o['„'] = (5, art(['.#.#', '.#.#', '#.#.'], 0)); o['‧'] = bits('・') if ord('・') in CM else (4, {(1, 3)})
    if ord('Δ') in CM: o['∆'] = bits('Δ')
    if ord('‘') in CM: o['ʻ'] = bits('‘')
    side = lambda a, k, b, m: (13, {p for p in bits(a)[1] if p[0] < k} | {p for p in bits(b)[1] if p[0] > m})      # 左邊取 a 的前 k 行、右邊取 b 第 m 行以後
    def under(top, b, rows):                    # 上面取 top 的前三列，下面取 b 的這幾列，由上往下排
        B = bits(b)[1]; return (13, {p for p in bits(top)[1] if p[1] > 5} | {(x, 5 - j) for j, y in enumerate(rows) for x, q in B if q == y})
    W, B = side('砂', 5, '格', 4); o['硌'] = (W, B - {(5, 1)})      # 心情選歌有一段話用到：石＋各
    # 卡名與介紹那句用到、俐方體沒有的（戇、鑔、笫 三個字拼不好，不補）
    o['暌'] = side('暖', 4, '睽', 4); o['妘'] = side('姊', 5, '耘', 5); o['慪'] = side('慣', 4, '嘔', 4); o['塤'] = side('塊', 4, '損', 5); o['撣'] = side('揮', 4, '彈', 4); o['犍'] = side('特', 4, '健', 3)
    o['薷'] = under('草', '需', (6, 5, 4, 3, 2, 1, 0, -2)); o['菀'] = under('草', '宛', (7, 6, 4, 3, 2, 1, -1, -2)); o['蘅'] = under('草', '衡', (6, 5, 3, 2, 1, 0, -1, -2)); o['笒'] = under('笛', '今', (8, 6, 4, 2, 1, 0, -1, -2))
    W, B = side('伽', 4, '椰', 3); o['倻'] = (W, B - {(4, 8)})      # 伽倻琴
    return o

def wanted():                                   # 站上資料用到、字型沒有、拼得出來的字，再加整段歐洲字母，以後上新卡不必重做
    s = {chr(c) for c in range(0x100, 0x180)} | {chr(c) for c in range(0x1e00, 0x1f00)} | set('ǎǐǒǔǧǫșțȚȘơưƠƯʼάέήίόύώΆΈΉΊΌΎΏϊϋΐΰ')
    return sorted(c for c in s if ord(c) not in CM)

def main():
    glyphs = {c: b for c, b in hand().items() if ord(c) not in CM}; lost = []
    for c in wanted():
        if c in glyphs: continue
        r = compose(c) if len(U.normalize('NFD', c)) > 1 else None
        if r: glyphs[c] = r
        else: lost.append(c)
    names = ['.notdef'] + ['u%04X' % ord(c) for c in sorted(glyphs)]; G, M = {}, {}
    def draw(B):                                # 同一列連著的格子併成一條，上下同寬的再併成一塊
        pen = TTGlyphPen(None); runs = {}
        for y in sorted({y for _, y in B}):
            xs = sorted(x for x, q in B if q == y); s = xs[0]; p = s
            for x in xs[1:] + [None]:
                if x is None or x != p + 1: runs.setdefault((s, p + 1), []).append(y); s = x
                p = x
        for (a, b), ys in runs.items():
            s = p = ys[0]
            for y in ys[1:] + [None]:
                if y is None or y != p + 1:
                    X0, X1, Y0, Y1 = a * 100, b * 100, s * 100, (p + 1) * 100
                    pen.moveTo((X0, Y0)); pen.lineTo((X0, Y1)); pen.lineTo((X1, Y1)); pen.lineTo((X1, Y0)); pen.closePath(); s = y
                p = y
        return pen.glyph()
    G['.notdef'] = draw({(x, y) for x in range(1, 9) for y in range(0, 8) if x in (1, 8) or y in (0, 7)}); M['.notdef'] = (1000, 100)
    for c in sorted(glyphs):
        W, B = glyphs[c]; n = 'u%04X' % ord(c); G[n] = draw(B); M[n] = (W * 100, min(x for x, _ in B) * 100)
    fb = FontBuilder(SRC['head'].unitsPerEm, isTTF=True); fb.setupGlyphOrder(names); fb.setupCharacterMap({ord(c): 'u%04X' % ord(c) for c in glyphs}); fb.setupGlyf(G); fb.setupHorizontalMetrics(M)
    fb.setupHorizontalHeader(ascent=SRC['hhea'].ascent, descent=SRC['hhea'].descent, lineGap=SRC['hhea'].lineGap); o = SRC['OS/2']
    fb.setupNameTable({'familyName': 'Dip Px', 'styleName': 'Regular', 'licenseDescription': 'SIL Open Font License 1.1. Accented letters are built from Cubic 11.'})
    fb.setupOS2(sTypoAscender=o.sTypoAscender, sTypoDescender=o.sTypoDescender, sTypoLineGap=o.sTypoLineGap, usWinAscent=o.usWinAscent, usWinDescent=o.usWinDescent, fsSelection=o.fsSelection & 0x7f); fb.setupPost(keepGlyphNames=False)
    out = ROOT + 'tune/cubic11/dip-px.woff2'; fb.font.flavor = 'woff2'; fb.font['head'].created = fb.font['head'].modified = SRC['head'].modified; fb.font.recalcTimestamp = False; fb.save(out)
    print(f'✓ {len(glyphs)} 字，{os.path.getsize(out)} bytes；拼不出來 {len(lost)}：{"".join(lost)}')
    if '--show' in sys.argv:
        for c in sys.argv[sys.argv.index('--show') + 1]:
            W, B = glyphs.get(c) or bits(c); print(c, W); [print('  ' + ''.join('#' if (x, y) in B else '.' for x in range(W))) for y in range(11, -5, -1) if any(q == y for _, q in B) or -1 <= y <= 7]

def korean(path):                               # Galmuri11 的字從 (0, 0) 畫起、俐方體從 (1, -2) 畫起：每個字搬過去，字距也照俐方體多一格
    F = TTFont(path); S = F.getGlyphSet(); C = F.getBestCmap(); chars = [chr(c) for c in range(0x3131, 0x3164)]
    for a in range(0xb0, 0xc9):
        for b in range(0xa1, 0xff): chars.append(bytes([a, b]).decode('euc_kr'))
    G, M, names, cmap = {'.notdef': TTGlyphPen(None).glyph()}, {'.notdef': (1300, 0)}, ['.notdef'], {}
    for ch in sorted(c for c in chars if ord(c) in C):
        rec = DecomposingRecordingPen(S); S[C[ord(ch)]].draw(rec); pen = TTGlyphPen(None); k = 'u%04X' % ord(ch)
        for op, a in rec.value: getattr(pen, op)(*[(x + 100, y - 200) for x, y in a])
        G[k] = pen.glyph(); M[k] = (F['hmtx'][C[ord(ch)]][0] + 100, getattr(G[k], 'xMin', 0)); names.append(k); cmap[ord(ch)] = k
    fb = FontBuilder(SRC['head'].unitsPerEm, isTTF=True); fb.setupGlyphOrder(names); fb.setupCharacterMap(cmap); fb.setupGlyf(G); fb.setupHorizontalMetrics(M); o = SRC['OS/2']
    fb.setupHorizontalHeader(ascent=SRC['hhea'].ascent, descent=SRC['hhea'].descent, lineGap=SRC['hhea'].lineGap)
    fb.setupNameTable({'copyright': 'Copyright (c) 2019-2025 Lee Minseo (Galmuri11). Subset and shifted for Dip Px.', 'familyName': 'Dip Px KR', 'styleName': 'Regular', 'licenseDescription': 'SIL Open Font License 1.1.'})
    fb.setupOS2(sTypoAscender=o.sTypoAscender, sTypoDescender=o.sTypoDescender, sTypoLineGap=o.sTypoLineGap, usWinAscent=o.usWinAscent, usWinDescent=o.usWinDescent, fsSelection=o.fsSelection & 0x7f); fb.setupPost(keepGlyphNames=False)
    out = ROOT + 'tune/cubic11/dip-px-kr.woff2'; fb.font.flavor = 'woff2'; fb.font['head'].created = fb.font['head'].modified = SRC['head'].modified; fb.font.recalcTimestamp = False; fb.save(out)
    print(f'✓ 韓文 {len(cmap)} 字，{os.path.getsize(out)} bytes')

def hub():                                      # index.html 裡 .rescue 那兩塊看得到的字；漏了的字畫面上會自己退回整套俐方體，不會變空白
    import re; from fontTools import subset
    h = open(ROOT + 'index.html', encoding='utf-8').read(); S = re.findall(r'<section class="rescue".*?</section>', h, re.S); assert len(S) == 2, len(S)
    text = ''.join(sorted(set(re.sub(r'<[^>]*>|\s', '', ''.join(S))))); lost = [c for c in text if ord(c) not in CM]
    o = subset.Options(); o.flavor = 'woff2'; o.hinting = False; o.layout_features = []; o.recalc_timestamp = False; o.name_IDs = [0, 1, 2, 13, 14]
    f = TTFont(ROOT + 'tune/cubic11/Cubic_11.woff2'); s = subset.Subsetter(o); s.populate(text=text); s.subset(f); f.flavor = 'woff2'; out = ROOT + 'tune/cubic11/dip-px-hub.woff2'; f.save(out)
    print(f'✓ 歌荒救星那一塊 {len(text)} 字，{os.path.getsize(out)} bytes；俐方體沒有的 {len(lost)}：{"".join(lost)}')

if __name__ == '__main__': hub() if '--hub' in sys.argv else korean(sys.argv[sys.argv.index('--kr') + 1]) if '--kr' in sys.argv else main()
