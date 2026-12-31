# 卡片 × 名盤系列：python3 series_match.py <起> <迄>
import json,re,sys,unicodedata
n=lambda s:unicodedata.normalize('NFKD',s).encode('ascii','ignore').decode().lower()
C=json.load(open('cards.json')); O=json.load(open('../data/series.json')); a,b=(int(sys.argv[1]),int(sys.argv[2])) if len(sys.argv)>2 else (0,0)
STOP={'orchestra','symphony','philharmonic','choir','quartet','ensemble','concert','london','berlin','vienna','academy','with','trio','royal','national','chamber','york','john','martin','david','james','peter','michael','paul','george','thomas','robert','andre','daniel','simon','ii','the','and','les','arts','saint','king','college','cambridge','brass','cleveland','chicago','philadelphia','william','christopher','trevor','jean','francois','andrew','andreas','karl','gustav','eugene','louis','hans','maria','anne','sophie','martha','arthur','alfred','walter','leonard','claudio','pierre','leopold','jose'}
SW=set('symphony symphonies concerto concertos sonata sonatas piano violin cello suite suites major minor works complete music from string quartet quartets quintet overture overtures orchestral orchestra songs flat sharp other great'.split())
if __name__=="__main__":
  for c in C:
      if not a<=c['n']<=b: continue
      P={w for w in re.findall(r'[a-z]{4,}',n(c['artist'])) if w not in STOP}; Q={w for x in c.get('comp') or [] for w in re.findall(r'[a-z]{4,}',n(x))}|{w for w in re.findall(r'[a-z]{4,}',n(c['album'])) if w not in SW}
      H=[]
      for s,L in O.items():
          for r in L:
              r=[x for x in r if x]; t=' '.join(x for x in r if not x.startswith('{'))
              if len(r[0])<=4 and re.match(r'^\d+$',r[0]): r=r[1:]
              if re.match(r'^\d{4}',r[0]): r=r[1:]
              z=n(' '.join(r[:2])); p=[w for w in P if re.search(r'\b'+w,z)]; q=[w for w in Q if re.search(r'\b'+w,z)]
              if p and q and (len(q)>=2 or len(Q)<=2): H.append((s,r[0][:90],len(q)))
      if H: print(c['n'],c['artist'][:34],'｜',c['album'][:60]); [print('      ',s,'·',t) for s,t,k in sorted(H,key=lambda x:-x[2])[:4]]
