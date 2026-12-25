import json,sys,numpy as np
R=json.load(open('fit.json')); starred_only='--star' in sys.argv
if starred_only: R=[r for r in R if r['starred']]
NAMES=['dz','title','desc','desc1','star','pos1','pos2_3','intro','mix','it','itno','cur','only']
def itf(a):
    p=a[:,6]; q=np.where(p>0,p,0); m=q[q>0].min() if (q>0).any() else 1
    return np.where(p>0,-np.log(np.maximum(p,1)/m),0)
def F(c):
    a=np.array(c,float); mx=max(1,a[:,0].max()); 
    return np.c_[np.log(np.maximum(a[:,0],.05*mx)/mx),a[:,1],a[:,2]>=0,a[:,2]==0,a[:,3],a[:,4]==0,(a[:,4]>=1)&(a[:,4]<=2),a[:,5]==2,a[:,5]==1,itf(a),(a[:,6]==0)&(a[:,6].max()>0),a[:,7],a[:,8]].astype(float)
X=[F(r['c']) for r in R]; y=[r['truth'] for r in R]
def fit(idx,mask,it=150,lr=.5,l2=.002):
    w=np.zeros(len(NAMES)); w[0]=3
    for _ in range(it):
        g=np.zeros_like(w)
        for i in idx:
            s=X[i]@w; p=np.exp(s-s.max()); p/=p.sum(); g+=X[i][y[i]]-p@X[i]
        w+=lr*(g/len(idx)-l2*w)*mask
    return w
def acc(idx,w): return np.mean([np.argmax(X[i]@w-1e-6*np.arange(len(X[i])))==y[i] for i in idx])
n=len(R); perm=np.random.RandomState(1).permutation(n); folds=[perm[k::5] for k in range(5)]
print('n',n,'current',round(np.mean([r['cur']==r['truth'] for r in R]),3))
sets={'dz':['dz'],'dz+star':['dz','star'],'dz+star+cur':['dz','star','cur'],'pick set':['dz','title','desc','only','star','pos1','pos2_3','cur','intro']}
for nm,u in sets.items():
    if 'star' in u and not starred_only: continue
    m=np.array([x in u for x in NAMES],float); a=[]
    for f in folds: a.append(acc(f,fit([i for i in range(n) if i not in set(f)],m)))
    print(f'{nm:15s} cv acc {np.mean(a):.3f}'); 
print(dict(zip(NAMES,np.round(fit(range(n),m,400),2))))

W=np.zeros(len(NAMES))
for k,v in dict(dz=5,title=.5,desc=.5,star=1.5,pos1=.4,pos2_3=.4,cur=1,only=.5,intro=-1).items(): W[NAMES.index(k)]=v
print('per-song Deezer only',round(np.mean([np.argmax(X[i][:,0])==y[i] for i in range(n)]),3),'n',n)
print('hand weights',round(acc(range(n),W),3))

import itertools
best=[]
for st,cu,de,ti in itertools.product([1,1.5,2,2.5],[.5,1,1.5],[0,.3,.5],[0,.3,.5]):
    W2=W.copy(); 
    for k,v in dict(star=st,cur=cu,desc=de,only=de,title=ti).items(): W2[NAMES.index(k)]=v
    best.append((round(acc(range(n),W2),4),st,cu,de,ti))
best.sort(reverse=True); print('grid star,cur,desc,title',best[:6],best[-2:])
