# 對照頁：page.py <rows 名稱…>（依序是第 1、2…批）；預設顯示最新一批
import json,re,sys
D='batch-progress/desc-top500-20261231/'
C={(x['a']+'|'+x['b']).lower():x for x in json.load(open(D+'cards.json'))};o=[]
for r in (r for f in sys.argv[1:] for r in json.load(open(D+f'rows/{f}.json'))):
    c=C[r['key']];o.append({'n':c['n'],'a':r['artist'],'b':r['album'],'y':c['y'],'o':r['from'],'d':r['desc']})
o.sort(key=lambda x:x['n']);h=open(D+'page/index.html').read();k=len(o)
h=re.sub(r'(<script id="data" type="application/json">).*?(</script>)',lambda m:m[1]+json.dumps(o,ensure_ascii=False).replace('<','\\u003c')+m[2],h,flags=re.S)
h=re.sub(r'<title>.*?</title>','<title>有名的 500 張：新舊簡介</title>',h);h=re.sub(r'<h1>.*?</h1><p>.*?</p>',f'<h1>有名的 500 張</h1><p>新舊簡介對照，已經上線 {k} 張。左邊是現在網站上的，右邊是原本的。</p>',h)
h=h.replace('五十張有名專輯的簡介，新稿和現在線上的舊稿放在一起比較，可以搜尋藝人和專輯。白底黑字的長清單。','最有名的五百張專輯，新簡介和原本的簡介放在一起比較，分批列出，可以搜尋藝人和專輯。白底黑字的長清單。')
h=h.replace("el('h3','','新的')","el('h3','','現在')").replace("el('h3','','現在的')","el('h3','','原本')")
if 'id="g"' not in h:
    h=h.replace('<div class="bar"><div class="band"><input','<div class="bar"><div class="band"><select id="g" aria-label="看哪一批"></select><input')
    h=h.replace('.bar .band{padding-block:10px}','.bar .band{padding-block:10px;display:flex;gap:10px}')
    h=h.replace('input{width:100%;font:inherit;','input{flex:1}select{flex:none}input,select{font:inherit;')
    h=h.replace("return[a,(x.a+' '+x.b).toLowerCase()]});","return[a,(x.a+' '+x.b).toLowerCase(),Math.ceil(x.n/50)]});const g=document.getElementById('g'),B=[...new Set(E.map(e=>e[2]))].sort((a,b)=>b-a);B.forEach(b=>{const p=el('option','',(b*50-49)+'–'+b*50);p.value=b;g.append(p)});const all=el('option','','全部');all.value=0;g.append(all);")
    h=h.replace("q.oninput=()=>{const v=q.value.trim().toLowerCase();let k=0;E.forEach(([a,s])=>{a.hidden=!s.includes(v);","const go=()=>{const v=q.value.trim().toLowerCase(),b=+g.value;let k=0;E.forEach(([a,s,t])=>{a.hidden=v?!s.includes(v):!!b&&t!==b;")
    h=h.replace("none.hidden=!!k};","none.hidden=!!k};q.oninput=g.onchange=go;go();")
open(D+'page/index.html','w').write(h);print(k)
