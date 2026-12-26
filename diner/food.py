"""What comes out of the kitchen. Each on its own origin, standing on z=0."""
from kitchen import *
def plate(r=.13): return one([lathe([(0,.004),(r*.55,0),(r*.60,.004),(r*.95,.017),(r,.020),(r*.985,.0225),(r*.62,.0095),(0,.0085)],'china',40),lathe([(r*.95,.0178),(r*1.002,.0202),(r*.985,.0231),(r*.93,.0198)],'chinared',40)])
def bun(z,top=True):
    if not top: return one(lathe([(0,0),(.044,0),(.050,.004),(.051,.011),(.047,.016),(0,.016)],'bun',30,(0,0,z)))
    p=Pile(); H=lambda q:.036*math.sqrt(max(0,1-(q/.054)**2)); p+=lathe([(0,0),(.048,0),(.0525,.004),(.0535,.010)]+[(.0535*math.cos(a),.010+.031*math.sin(a)) for a in np.linspace(.15,math.pi/2,9)],'bun',30,(0,0,z)); r=np.random.default_rng(6)
    for i in range(46): a=r.random()*6.283; q=.044*math.sqrt(r.random()); zz=z+.010+.031*math.sqrt(1-(q/.0535)**2); p+=box((0,0,0),(.0042,.0024,.0014),'crumb',.0007,1).moved(lambda A,a=a,q=q,zz=zz,b=r.random()*6:A@rz(b).T@ry(q/.0535*.75).T@rz(a).T+V(q*math.cos(a),q*math.sin(a),zz+.0004))
    return p
def leafs(z,r=.056,m='lettuce',seed=1,amp=.0045):
    A=np.arange(60)/60*6.283; q=np.random.default_rng(seed).random(4)*6; w=lambda a:math.sin(9*a+q[0])*.6+math.sin(15*a+q[1])*.5+math.sin(23*a+q[2])*.3; return one([grid([[(k*r*(1+.05*w(a+1)*(j>2))*math.cos(a),k*r*(1+.05*w(a+1)*(j>2))*math.sin(a),z+amp*w(a)*max(0,(k-.6)/.4)+o) for a in A] for j,k in enumerate((.02,.5,.8,.93,1.))],m,closeu=True,flip=f) for o,f in ((.0007,False),(-.0007,True))])
def cheese(z,a=.4):
    n=9; g=[]
    for i in range(n):
        for j in range(n): pass
    s=.050; P=[[(0,0,0)]*n for _ in range(n)]
    for i in range(n):
        for j in range(n): x,y=(i/(n-1)*2-1)*s,(j/(n-1)*2-1)*s; d=max(0,math.hypot(x,y)-.049); P[j][i]=(x,y,z-1.1*d)
    q=grid(P,'cheese'); q2=q.moved(lambda A:A+V(0,0,.0022)); return one([q.flip(),q2,grid([[p for p in (P[0]+[r[-1] for r in P[1:]]+P[-1][::-1][1:]+[r[0] for r in P[::-1]][1:])],[(x,y,zz+.0022) for x,y,zz in (P[0]+[r[-1] for r in P[1:]]+P[-1][::-1][1:]+[r[0] for r in P[::-1]][1:])]],'cheese')]).at(0,0,0,a)
def patty(z): 
    A=np.arange(40)/40*6.283; w=lambda a:1+.018*math.sin(7*a)+.014*math.sin(13*a+1); return one(grid([[(r*w(a)*math.cos(a),r*w(a)*math.sin(a),z+h+(.0008*math.sin(9*a+r*300) if .001<r<.05 else 0)) for a in A] for r,h in ((.0005,0),(.045,0),(.0525,.004),(.0535,.009),(.0500,.0145),(.040,.016),(.02,.0165),(.0005,.0165))],'patty',closeu=True))
def burger():
    p=Pile(); p+=[bun(0,False),leafs(.0175),patty(.0190),cheese(.0385)]; p+=[one(lathe([(0,0),(.021,0),(.0225,.002),(.021,.0045),(0,.0045)],'tomato',20,(.024*math.cos(a),.024*math.sin(a),.0400+.001*i))) for i,a in enumerate((.3,2.4,4.5))]; p+=revolve([(.030+.0025*math.cos(a),.0475+.0018*math.sin(a)) for a in np.arange(6)/6*6.283],24,'onion','z',close=True); p+=leafs(.0505,.050,seed=5,amp=.003); p+=bun(.0515,True); p+=[lathe([(0,0),(.0012,0),(.0012,.055),(0,.055)],'crumb',6,(0,0,.088)),ball2(.006,(0,0,.146),'plasticred')]; return p
def ball2(r,c,m): return lathe([(0,-r)]+[(r*math.cos(a),r*math.sin(a)) for a in np.linspace(-math.pi/2,math.pi/2,7)[1:-1]]+[(0,r)],m,12,c)
def fries(n,cx,cy,z,w,seed,up=.7,basket=False):
    p=Pile(); r=np.random.default_rng(seed)
    for i in range(n):
        q=w*math.sqrt(r.random()); a=r.random()*6.283; k=1-q/w; c=V(cx+q*math.cos(a),cy+q*math.sin(a),z+.006+.030*k*r.random()+.004); d=V(r.normal(),r.normal(),r.normal()*.35*up); d/=np.linalg.norm(d); L=.022+.014*r.random(); e=abs(d[2])*L; c[2]=max(c[2],z+e+.004); p+=fry(c-d*L,c+d*L)
    return p
def meal():
    p=Pile(); p+=plate(.145); p+=[lathe([(0,0),(.020,0),(.026,.022),(.0245,.022),(.019,.004),(0,.004)],'paper',20,(.045,-.075,.010)),lathe([(0,.016),(.0225,.017)],'plasticred',20,(.045,-.075,.010))]
    for i in range(3): p+=lathe([(0,0),(.013,0),(.0138,.0015),(.013,.003),(0,.003)],'pickle',16,(-.075+.02*i,-.088+.004*i,.011+.0022*i))
    return p
def shake():
    p=Pile(); g=Pile(); h=.185; g+=lathe([(0,0),(.036,0),(.039,.004),(.020,.012),(.012,.022),(.016,.034),(.026,.055),(.032,.11),(.040,h-.006),(.0425,h),(.0405,h),(.0305,.11),(.0245,.057),(0,.042)],'ware',30); p+=[lathe([(0,.044),(.0235,.058),(.0295,.11),(.0380,h-.010),(0,h-.004)],'pink',30)]
    A=np.arange(30)/30*6.283; p+=grid([[(r*(1+.06*math.sin(6*a+k))*math.cos(a),r*(1+.06*math.sin(6*a+k))*math.sin(a),h-.010+z+.0015*math.sin(6*a+k)) for a in A] for k,(r,z) in enumerate(((.039,.0),(.041,.008),(.034,.017),(.035,.023),(.026,.032),(.026,.037),(.015,.046),(.013,.050),(.0005,.056)))],'cream',closeu=True); p+=[ball2(.0095,(0,0,h+.052),'cherry'),tube(crom([(0,0,h+.060),(.004,0,h+.080),(.014,0,h+.094)],4),.0008,5,'pickle')]
    a=V(.012,.010,h-.02); b=V(.040,.030,h+.105); 
    for i in range(8): u,v=a+(b-a)*i/8,a+(b-a)*(i+1)/8; p+=tube([u,(u+v)/2,v],.0036,10,['straw','plasticred'][i%2],cap=i==7)
    return p,g
def cola():
    p=Pile(); g=Pile(); h=.150; g+=lathe([(0,.0),(.028,0),(.030,.004),(.029,.04),(.0325,.09),(.037,h-.004),(.0365,h),(.0345,h-.004),(.0305,.09),(.0270,.04),(.026,.010),(0,.008)],'ware',28); p+=[lathe([(0,.010),(.0255,.011),(.0265,.04),(.0300,.09),(.0330,.125),(0,.125)],'cola',28)]
    r=np.random.default_rng(8)
    for i in range(5): p+=box((.015*math.cos(i*1.25),.015*math.sin(i*1.25),.124+.003*(i%2)),(.018,.018,.016),'ware',.004,2,rot=rz(i)@rx(.3*i))
    a=V(-.008,.008,.014); b=V(.022,-.012,h+.075); p+=tube([a,(a+b)/2,b],.0033,10,'straw'); return p,g
def coffee():
    p=Pile(); p+=[lathe([(0,.003),(.040,0),(.044,.003),(.072,.013),(.076,.016),(.074,.018),(.045,.007),(0,.006)],'china',34),lathe([(.071,.0135),(.0763,.0162),(.074,.0186),(.069,.0158)],'chinared',34)]; p+=[lathe([(0,0),(.007,.004),(.0085,.012),(.006,.020),(.002,.026)],'chrome',10).moved(lambda A:A@rx(math.pi/2).T*V(1,1,.35)+V(.056,.030,.014)),tube([(.056,.008,.013),(.057,-.03,.018),(.058,-.075,.017)],.0018,6,'chrome')]; return p
def slice_(kind='apple'):
    """a wedge of pie with a scoop of ice cream"""
    p=Pile(); p+=plate(.105); r=.115; a0,a1=-.36,.36; A=np.linspace(a0,a1,13); P=[(r*.72,.0),(r*.97,.028),(r*1.045,.034),(r*1.05,.042),(r*1.0,.048),(r*.94,.046),(r*.80,.052),(r*.5,.060),(r*.2,.062),(.0005,.062)]; q=Mesh(); T=lambda q:q.moved(lambda B:B+V(-.062,0,.009)); f=lambda k,a:(P[k][0]*(1+.018*math.sin(a*26)*(1<k<6))*math.cos(a),P[k][0]*(1+.018*math.sin(a*26)*(1<k<6))*math.sin(a),P[k][1])
    p+=T(grid([[f(k,a) for a in A] for k in range(len(P))],'crust')); p+=T(grid([[(.0005,0,0)]*13,[(P[0][0]*math.cos(a),P[0][0]*math.sin(a),0) for a in A]],'crust'))
    for a,s in ((a0,1),(a1,-1)):
        L=[(P[k][0]*math.cos(a),P[k][0]*math.sin(a),P[k][1]) for k in range(len(P)-1,4,-1)]; M=[(x,y,z-.007) for x,y,z in L]; B=[(x*min(1,.86) if False else x,y,max(.005,(math.hypot(x,y)/r-.72)*.10)) for x,y,z in L]; C=[(x,y,0) for x,y,z in B]
        k=a-s*-.004 if False else a+(.004 if a<0 else -.004); q=Mesh(); O=[(0,0,0)]+[(P[j][0]*math.cos(k),P[j][0]*math.sin(k),P[j][1]) for j in range(len(P))]; q.add(O if a<0 else O[::-1],[list(range(len(O)))],'crust'); p+=T(q)
        p+=[T(grid([M,L],'crust',flip=s<0)),T(grid([B,M],'cherry' if kind=='cherry' else 'apple',flip=s<0))]
    rr=.030; g=np.random.default_rng(2); n=g.random((9,20)); c=V(.045,.045,.030); A=np.arange(20)/20*6.283; p+=grid([[tuple(c+(rr+.0016*n[j][i]*(0<j<8)*1.6)*V(math.cos(b)*math.cos(a),math.cos(b)*math.sin(a),math.sin(b)*.92)) for i,a in enumerate(A)] for j,b in enumerate(np.linspace(-1.15,math.pi/2-.02,9))],'cream',closeu=True)
    return p
def fork():
    """tines at the origin, handle to +x"""
    p=Pile(); p+=[tube(crom([(.046,0,.004),(.062,0,.010),(.10,0,.0125),(.165,0,.010)],5),.0021,8,'chrome',sq=(1.6,.7))]+[tube([(.048,o*.6,.0045),(.026,o,.002),(0,o,.0045)],.0010,6,'chrome') for o in (-.0060,-.002,.002,.0060)]; return p
def record(): return one([lathe([(0,0),(.088,0),(.0885,.0008),(.088,.0016),(0,.0016)],'record',40),lathe([(0,.0016),(.043,.0017),(.043,.0021),(0,.0021)],'plasticred',30)])
def build(show=False):
    s,sg=shake(); c,cg=cola(); d=dict(meal=meal(),fries=fries(64,.062,.022,.009,.048,3),shake=s,shake_glass=sg,cola=c,cola_glass=cg,coffee=coffee(),mug=mug('china','coffee'),fork=fork(),pie=slice_('apple'),cherry=slice_('cherry'),burger=burger(),fry=one(fry((-.028,0,0),(.028,0,0))))
    if show or PREVIEW: d={k:(v,(-3.30+.30*['meal','fries','shake','cola','coffee','pie','cherry','burger','fry','mug','fork'].index(k.split('_')[0]),-.60+1.05,CTOP)) for k,v in d.items()}
    return d
PREVIEW=False
