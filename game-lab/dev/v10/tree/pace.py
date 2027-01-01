# 技能點試算 2／2：python3 pace.py <xp.cjs 那九個檔的資料夾>。剋中一次存 1，開局選的那一派存 3；第 1、5、10、16 點要存 20、36、101、245（20＋n²）
import json,random,sys
S=sys.argv[1].rstrip('/')+'/'
D={f+k:json.load(open(S+f'{f}-{k}.json')) for f in 'hco' for k in ('base','mid','full')}
random.seed(7)
def level(x,cost):
    n=0
    while x>=cost(n): x-=cost(n); n+=1
    return n
def go(pick,m,cost,runs,mid=4,full=12):
    xp=dict.fromkeys('hco',0); out=[]
    for r in range(runs):
        f=pick(r); lv=level(xp[f],cost); R=random.choice(D[f+('full' if lv>=full else 'mid' if lv>=mid else 'base')])
        for t in 'hco': xp[t]+=R['x'][t]*(m if t==f else 1)
        out.append({t:level(xp[t],cost) for t in 'hco'})
    return out
def avg(pick,m,cost,marks,N=200):
    A=[go(pick,m,cost,max(marks)) for _ in range(N)]
    return [' '.join(f'{sum(a[k-1][t] for a in A)/N:.0f}' for t in 'hco') for k in marks]
c=lambda n:20+n*n
def runs_to(pick,goal,need_all,N=300):
    T=[]
    for _ in range(N):
        a=go(pick,3,c,140); T.append(next((i+1 for i,x in enumerate(a) if (min(x.values()) if need_all else max(x.values()))>=goal),141))
    T.sort(); return T[N//2]
print('只玩硬蕊 主修 4/8/10/14/16 點要幾趟',[runs_to(lambda r:'h',g,False) for g in (4,8,10,14,16)])
print('三派輪流 三棵都 4/8/10/14/16 點要幾趟',[runs_to(lambda r:'hco'[r%3],g,True) for g in (4,8,10,14,16)])
A=[go(lambda r:'h',3,c,60) for _ in range(300)]; print('只玩硬蕊 每趟結束三派點數',{k:[round(sum(a[k-1][t] for a in A)/300,1) for t in 'hco'] for k in (1,2,3,5,10,20,30,50)})
