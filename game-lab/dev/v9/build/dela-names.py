# 產生 game-lab/fonts/dela-names.woff2：Dela Gothic One 的子集＋自己拼的「櫥」（標的木字旁＋廚壓窄）
import pathops,os,sys
from fontTools.ttLib import TTFont
from fontTools import subset
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
# 用法：從 github.com/google/fonts 的 ofl/delagothicone 抓 DelaGothicOne-Regular.ttf 放 dela/，要用的字寫進 chars.txt，pip install fonttools brotli skia-pathops
f=TTFont('dela/DelaGothicOne-Regular.ttf');c=f.getBestCmap();gs=f.getGlyphSet()
def path(ch,m=(1,0,0,1,0,0)):
    p=pathops.Path();gs[c[ord(ch)]].draw(TransformPen(p.getPen(glyphSet=gs),m));return p
r=pathops.Path();q=r.getPen();q.moveTo((-50,-200));q.lineTo((290,-200));q.lineTo((290,900));q.lineTo((-50,900));q.closePath()
O=pathops.PathOp;S=.695
g=pathops.op(path('標'),r,O.INTERSECTION)
for d in(290,304):g=pathops.op(g,path('廚',(S,0,0,1,d,0)),O.UNION)
g.convertConicsToQuads()
pen=TTGlyphPen(None);g.draw(pen);gl=pen.glyph()
n='chu.dip';f.setGlyphOrder(f.getGlyphOrder()+[n]);f['glyf'][n]=gl;gl.recalcBounds(f['glyf']);f['hmtx'][n]=(1000,gl.xMin)
if 'vmtx' in f:f['vmtx'][n]=f['vmtx'][c[ord('廚')]]
for t in f['cmap'].tables:
    if t.isUnicode():t.cmap[ord('櫥')]=n
f['maxp'].numGlyphs=len(f.getGlyphOrder())
T=''.join(open('chars.txt',encoding='utf-8').read().split());assert '櫥' in T
o=subset.Options();o.flavor='woff2';o.layout_features=[];o.name_IDs=[0,1,2,13,14];o.hinting=False
s=subset.Subsetter(o);s.populate(text=T);s.subset(f);subset.save_font(f,'dela/dela-names.woff2',o)
k=TTFont('dela/dela-names.woff2').getBestCmap();print('缺',[x for x in T if ord(x) not in k],len(T),os.path.getsize('dela/dela-names.woff2'))
