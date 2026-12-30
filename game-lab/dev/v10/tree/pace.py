# 各自修煉試算 2／2：python3 pace.py <xp.cjs 那六個檔的資料夾>。剋中一次 1 點經驗，開局選的那一派乘 m → 幾趟到幾級
import json,random,sys
S=sys.argv[1].rstrip('/')+'/'
D={f+k:json.load(open(S+f'{f}-{k}.json')) for f in 'hco' for k in ('base','full')}
random.seed(7)
def level(x,cost):
    n=0
    while x>=cost(n): x-=cost(n); n+=1
    return n
def go(pick,m,cost,runs,full=12):
    xp=dict.fromkeys('hco',0); out=[]
    for r in range(runs):
        f=pick(r); lv=level(xp[f],cost); R=random.choice(D[f+('full' if lv>=full else 'base')])
        for t in 'hco': xp[t]+=R['x'][t]*(m if t==f else 1)
        out.append({t:level(xp[t],cost) for t in 'hco'})
    return out
def avg(pick,m,cost,marks,N=200):
    A=[go(pick,m,cost,max(marks)) for _ in range(N)]
    return [' '.join(f'{sum(a[k-1][t] for a in A)/N:.0f}' for t in 'hco') for k in marks]
marks=[1,3,5,10,20,30,50,80,120]
for nm,m,c in (('乘1',1,lambda n:14+4*n),('乘3',3,lambda n:20+6*n),('乘3 平緩',3,lambda n:24+4*n)):
    print(nm,'（硬蕊 經典 冷門 的等級）'); print('  第幾趟  ',marks)
    print('  只玩硬蕊',avg(lambda r:'h',m,c,marks)); print('  三派輪流',avg(lambda r:'hco'[r%3],m,c,marks))
print('--- 幾趟到幾級（乘3，20+6n）')
c=lambda n:20+6*n
def runs_to(pick,goal,need_all,N=200):
    T=[]
    for _ in range(N):
        a=go(pick,3,c,140); k=next((i+1 for i,x in enumerate(a) if (min(x.values()) if need_all else max(x.values()))>=goal),141); T.append(k)
    T.sort(); return T[N//2]
print('只玩硬蕊：主修 Lv3/6/10/22 要幾趟',[runs_to(lambda r:'h',g,False) for g in (3,6,10,22)])
print('三派輪流：三派都 Lv3/6/10/22 要幾趟',[runs_to(lambda r:'hco'[r%3],g,True) for g in (3,6,10,22)])
for nm,p in (('只玩硬蕊',lambda r:'h'),('三派輪流',lambda r:'hco'[r%3])):
    A=[go(p,3,c,80) for _ in range(200)]; print(nm,'三派加起來',{k:round(sum(sum(a[k-1].values()) for a in A)/200) for k in (1,3,5,10,20,30,50,80)})
