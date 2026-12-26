"""Everything inside the brick house: a hall with stairs, living room, dining room, kitchen, study; upstairs three bedrooms and a bath. Same coordinates as home.py."""
import sys,os,json; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from homekit import *
G0,G1=FL,3.75; U0,U1=4.10,6.60; X0,X1,ZF,ZB=-5.23,5.23,-.17,-9.33; HL,HR=-1.10,1.24; T=.12; LS,DK=-5.11,-4.36     # floors and ceilings; outer walls; the walls of the hall; between living room and study, dining room and kitchen
S0,S1,SA,SB,WELL=-2.2,-6.2,HL+.06,-.04,-2.6; N=17; RISE=(U0-G0)/N; RUN=(S0-S1)/(N-1)                              # the stairs: from, to, left, right; where the hole above them begins
TRIM='#efeadd'; OAK='#8a5a34'; WALNUT='#5a3520'; BRASS='#b8913f'
BLOCKS=[]      # what nobody walks through: x0 x1 z0 z1 y0 y1
def block(k,w,d,h,x=0,y=0,z=0):
    if k.lod or k.quiet: return
    R,p=k.M[-1]; Q=np.array([R@V(x+a*w/2,y+b*h,z+c*d/2)+p for a in (-1,1) for b in (0,1) for c in (-1,1)]); lo,hi=Q.min(0),Q.max(0); BLOCKS.append([round(float(v),3) for v in (lo[0],hi[0],lo[2],hi[2],lo[1],hi[1])])
# ---------------------------------------------------------------- walls and floors
WAY={'+z':(0,1),'-z':(PI,-1),'+x':(PI/2,-1),'-x':(-PI/2,1)}
def face(k,way,at,a,b,y0,y1,holes=(),col='#d9c9a6',low=None,mat='plaster',base=True):
    """one side of a wall that looks where way says; a to b along it; holes: from, to, underside, top, all in the coordinates of the house; low: color of the panels below"""
    ry,s=WAY[way]; m=(a+b)/2; w=b-a; H=[(min(s*(p-m),s*(q-m)),max(s*(p-m),s*(q-m)),c-y0,d-y0) for p,q,c,d in holes]; x,z=(m,at) if way[1]=='z' else (at,m); k.wall(w,y1-y0,x,y0,z,mat,col,H,step=.30,ry=ry)
    if not base: return
    with k.at(x,y0,z,ry):
        q=-w/2; L=[]
        for h in sorted([h for h in H if h[2]<.05])+[(w/2,w/2)]:
            if h[0]-q>.04: L.append((q,h[0]))
            q=h[1]
        for p,q in L: k.box(q-p,.15,.018,(p+q)/2,0,.009,'paint',TRIM,.004,cut=.7); k.box(q-p,.02,.03,(p+q)/2,.15,.012,'paint',TRIM,.004,near=True)
        k.box(w,.07,.045,0,y1-y0-.07,.02,'paint',TRIM,.010,cut=.7); k.box(w,.03,.022,0,y1-y0-.115,.010,'paint',TRIM,.004,near=True)
        if low:
            for p,q in L:
                p+=.09*(p>-w/2); q-=.09*(q<w/2); n=max(1,round((q-p)/.62)); k.box(q-p,.035,.035,(p+q)/2,.95,.012,'paint',low,.006,cut=.7); k.box(q-p,.80,.010,(p+q)/2,.15,.004,'paint',low,.002,cut=.45); e=(q-p)/n
                for i in range(n): c=p+(i+.5)*e; [k.box(e-.14,.022,.014,c,y,.012,'paint',low,.004,near=True) for y in (.26,.83)]; [k.box(.022,.59,.014,c+g*(e/2-.08),.26,.012,'paint',low,.004,near=True) for g in (-1,1)]
def casing(k,way,at,h,deep=.0,sill=True,col=TRIM):
    """the trim round an opening on one side of a wall"""
    ry,s=WAY[way]; a,b,c,d=h; m=(a+b)/2; w=b-a; x,z=(m,at) if way[1]=='z' else (at,m)
    with k.at(x,c,z,ry):
        [k.box(.095,d-c+.04,.028,g*(w/2+.045),0,.012,'paint',col,.006,cut=.6) for g in (-1,1)]; k.box(w+.24,.12,.034,0,d-c+.005,.014,'paint',col,.006,cut=.6); k.box(w+.30,.03,.06,0,d-c+.125,.024,'paint',col,.006,near=True)
        if sill: k.box(w+.26,.035,.11,0,-.035,.05,'paint',col,.008,cut=.6); k.box(w+.16,.08,.024,0,-.115,.010,'paint',col,.006)
        if deep: [k.box(.018,d-c,deep,g*(w/2+.004),0,-deep/2+.006,'paint',col,.002,cut=.6) for g in (-1,1)]; k.box(w,.018,deep,0,d-c-.004,-deep/2+.006,'paint',col,.002)
def inner(k,axis,at,a,b,y0,y1,doors,A,B,lowA=None,lowB=None):
    """a wall between two rooms with openings in it. A: the side to + , B: the side to -"""
    H=[(p,q,y0,y0+2.12) for p,q in doors]; g='z' if axis=='x' else 'x'
    if A: face(k,'+'+g,at+T/2,a,b,y0,y1,H,A,lowA)
    if B: face(k,'-'+g,at-T/2,a,b,y0,y1,H,B,lowB)
    for h in H: casing(k,'+'+g,at+T/2,h,T/2+.004,False); casing(k,'-'+g,at-T/2,h,T/2+.004,False)
    if k.lod or k.quiet: return
    q=a
    for p,r in sorted(doors)+[(b,b)]:
        if p-q>.02: BLOCKS.append([round(v,3) for v in ((q,p,at-T/2,at+T/2) if axis=='x' else (at-T/2,at+T/2,q,p))]+[y0,y1,1])
        if r>p: BLOCKS.append([round(v,3) for v in ((p,r,at-T/2,at+T/2) if axis=='x' else (at-T/2,at+T/2,p,r))]+[y0+2.12,y1,1])
        q=r
def planks(k,x0,x1,z0,z1,y,col=OAK,wide=.13,by=.09):
    """a wooden floor, boards running from front to back"""
    if k.lod: flat(k,x0,x1,z0,z1,y,'wood',col); return
    n=round((x1-x0)/wide); e=(x1-x0)/n; P=[];U=[];C=[];r=k.r
    for i in range(n):
        z=z0-r.random()*1.1
        while z<z1:
            l=.9+1.1*r.random(); a,b=max(z,z0)+.0015,min(z+l,z1)-.0015; z+=l
            if b-a<.02: continue
            m=max(1,round((b-a)/.38)); c=k.tint(col,by); o=r.random(2)*5; x=x0+i*e
            for j in range(m): p,q=a+(b-a)*j/m,a+(b-a)*(j+1)/m; P+=[(x+.0012,y,q),(x+e-.0012,y,q),(x+e-.0012,y,p),(x+.0012,y,p)]; U+=[(q/1.6+o[0],o[1]),(q/1.6+o[0],o[1]+e/1.6),(p/1.6+o[0],o[1]+e/1.6),(p/1.6+o[0],o[1])]; C+=[c]*4
    q=np.arange(len(P)//4)*4; k.raw(P,np.tile(V(0,1,0),(len(P),1)),np.r_[np.stack([q,q+1,q+2],1),np.stack([q,q+2,q+3],1)],U,np.array(C),'wood'); flat(k,x0,x1,z0,z1,y-.004,'plain','#1c120a',step=2.)
def tiles(k,x0,x1,z0,z1,y,cols=('#e9e4d8','#3a3d40'),s=.30,mat='gloss'):
    if k.lod: flat(k,x0,x1,z0,z1,y,mat,cols[0]); return
    nx,nz=round((x1-x0)/s),round((z1-z0)/s); a,b=(x1-x0)/nx,(z1-z0)/nz; P=[];C=[]
    for i in range(nx):
        for j in range(nz): x,z=x0+i*a,z0+j*b; P+=[(x+.002,y,z+b-.002),(x+a-.002,y,z+b-.002),(x+a-.002,y,z+.002),(x+.002,y,z+.002)]; C+=[k.tint(cols[(i+j)%2],.03)]*4
    q=np.arange(len(P)//4)*4; k.raw(P,np.tile(V(0,1,0),(len(P),1)),np.r_[np.stack([q,q+1,q+2],1),np.stack([q,q+2,q+3],1)],np.array(P)[:,[0,2]],np.array(C),mat); flat(k,x0,x1,z0,z1,y-.003,'plain','#77726a',step=2.)
def ceiling(k,x0,x1,z0,z1,y,col='#ece4d2'): flat(k,x0,x1,z0,z1,y,'plaster',col,False,.36)
# ---------------------------------------------------------------- furniture: the front looks to +z
def legs(k,w,d,h,t=.05,y=0,mat='wood',col=OAK): [k.box(t,h,t,a*(w/2-t/2),y,b*(d/2-t/2),mat,col,.004) for a in (-1,1) for b in (-1,1)]
def rug(k,x,y,z,w,d,cols=('#7c2524','#c0a070','#2f3f52'),ry=0):
    with k.at(x,y,z,ry):
        k.box(w,.010,d,0,0,0,'cloth',cols[0],.003,cut=.5); k.box(w-.22,.012,d-.22,0,0,0,'cloth',cols[1],.002,cut=.5); k.box(w-.32,.014,d-.32,0,0,0,'cloth',cols[0],.002,cut=.5)
        if k.lod==0:
            n=max(2,round((w-.6)/.42)); m=max(1,round((d-.6)/.42))
            for i in range(n):
                for j in range(m):
                    with k.at(-(w-.6)/2+(i+.5)*(w-.6)/n,0,-(d-.6)/2+(j+.5)*(d-.6)/m,PI/4): k.box(.23,.016,.23,0,0,0,'cloth',cols[1+(i+j)%2],.002); k.box(.12,.018,.12,0,0,0,'cloth',cols[0],.002)
            [k.box(.008,.006,.05,-w/2+.03+i*.05,0,e*(d/2+.02),'cloth','#d8ccb0',.001) for i in range(int(w/.05)) for e in (-1,1)]
def couch(k,x,y,z,ry,w=2.0,col='#6d4a36',pillows=('#d9b36a','#8a1f22','#d8cdb4')):
    with k.at(x,y,z,ry):
        n=2 if w>1.3 else 1; block(k,w,.92,.80); [k.box(.06,.10,.06,a*(w/2-.10),0,b*.34,'wood',WALNUT,.006) for a in (-1,1) for b in (-1,1)]; k.box(w,.22,.88,0,.10,0,'cloth',col,.03,cut=.5); k.box(w-.10,.56,.20,0,.30,-.34,'cloth',col,.07,cut=.5)
        for e in (-1,1): k.box(.20,.36,.88,e*(w/2-.10),.26,0,'cloth',col,.05); k.rod(.105,.105,.86,e*(w/2-.10),.62,-.43,'cloth',col,14,rx=PI/2)
        s=(w-.42)/n
        for i in range(n): c=-(w-.42)/2+(i+.5)*s; k.box(s-.015,.17,.66,c,.31,.09,'cloth',col,.055,vary=.02); k.box(s-.03,.42,.17,c,.45,-.20,'cloth',col,.075,rx=-.16,vary=.02)
        for i,c in enumerate(pillows[:3 if n>1 else 1]): k.box(.40,.36,.13,(-(w/2-.44),w/2-.44,.12)[i] if n>1 else 0,.48,.02 if i<2 else .0,'cloth',c,.06,rx=-.32,ry=(.3,-.3,.05)[i],near=True)
def armchair(k,x,y,z,ry,col='#46586a',pillow='#d9b36a'): couch(k,x,y,z,ry,.92,col,(pillow,))
def seat(k,x,y,z,ry,col=OAK,cloth='#8a2a26',solid=True):
    """a dining chair"""
    with k.at(x,y,z,ry):
        if solid: block(k,.44,.46,.95)
        [k.rod(.017,.021,.44,a*.18,0,.18,'wood',col,8) for a in (-1,1)]; [k.bar(V(a*.18,0,-.19),V(a*.17,1.0,-.25),.034,.030,'wood',col) for a in (-1,1)]; k.box(.42,.035,.42,0,.42,0,'wood',col,.008); k.box(.38,.045,.38,0,.45,.005,'cloth',cloth,.018); k.box(.33,.09,.022,0,.88,-.243,'wood',col,.008); [k.box(.026,.36,.014,i*.075,.53,-.225,'wood',col,.004,rx=-.06,near=True) for i in range(-2,3)]; k.box(.33,.04,.02,0,.50,-.222,'wood',col,.004); [k.box(.02,.02,.36,a*.18,.20,-.01,'wood',col,.004,near=True) for a in (-1,1)]
def table(k,x,y,z,ry,w,d,h=.75,col=WALNUT,top=.035,t=.07):
    with k.at(x,y,z,ry): block(k,w-.06,d-.06,h); k.box(w,top,d,0,h-top,0,'wood',col,.010,cut=.5); k.box(w-.14,.08,d-.14,0,h-top-.08,0,'wood',col,.004); legs(k,w-.10,d-.10,h-top,t,0,'wood',col)
def tablelamp(k,x,y,z,s=1.,w=13.,col='#e8c88a',foot='#7a8f8a'):
    k.turn([(.0,0),(.07*s,0),(.075*s,.015*s),(.03*s,.03*s),(.055*s,.10*s),(.060*s,.16*s),(.02*s,.24*s),(.010*s,.27*s),(.010*s,.33*s)],x,y,z,'gloss',foot,16,cap=False); k.turn([(.155*s,.29*s),(.095*s,.50*s)],x,y,z,'glow','#ffd89a',20,cap=False,vary=0); lamp(k,x,y+.38*s,z,w,.10)
def standlamp(k,x,y,z,w=18.): k.rod(.14,.14,.022,x,y,z,'metal',BRASS,18); k.rod(.013,.013,1.42,x,y,z,'metal',BRASS,8); k.turn([(.21,1.36),(.13,1.66)],x,y,z,'glow','#ffd591',22,cap=False,vary=0); lamp(k,x,y+1.30,z,w,.12); block(k,.26,.26,1.6,x,y,z)
def pendant(k,x,y,z,w=70.,drop=.45,col='#ffe2ac'): k.rod(.05,.05,.025,x,y-.025,z,'metal',BRASS,14); k.rod(.008,.008,drop,x,y-drop,z,'metal',BRASS,6); k.turn([(0,-.13),(.09,-.11),(.15,-.03),(.155,.02),(.05,.07),(.02,.09)],x,y-drop,z,'glow',col,20,cap=False,vary=0); lamp(k,x,y-drop-.22,z,w,.16)
def shelf(k,x,y,z,ry,w,h=2.05,d=.30,col=WALNUT,rows=5,seed=1,books=True,back='#3b2416'):
    """a bookcase"""
    with k.at(x,y,z,ry):
        r=np.random.default_rng(seed); block(k,w,d,h); [k.box(.03,h,d,e*(w/2-.015),0,0,'wood',col,.004,cut=.6) for e in (-1,1)]; k.box(w-.05,h,.012,0,0,-d/2+.006,'wood',back,.001,cut=.6); k.box(w+.05,.045,d+.04,0,h,.0,'wood',col,.008); k.box(w-.05,.09,d-.02,0,0,0,'wood',col,.004); e=(h-.09)/rows
        for i in range(rows):
            y_=.09+i*e; k.box(w-.05,.022,d-.02,0,y_-.011,0,'wood',col,.003); q=-w/2+.04
            if not books: continue
            if k.lod: k.box(w-.10,e*.70,d*.55,0,y_+.012,-.03,'cloth',('#6a2f2a','#3a4a5a','#5a5a3a')[i%3]); continue
            while q<w/2-.07:
                if r.random()<.10:
                    if r.random()<.5: s=.04+.03*r.random(); k.turn([(0,0),(s,0),(s*1.3,s),(s*.6,s*2.2),(s*.8,s*2.6)],q+s*1.4,y_+.011,.02,'gloss',['#6d8a8f','#b8913f','#a8492f'][int(r.integers(3))],12,cap=False); q+=s*3
                    else: q+=.06
                    continue
                t=.018+.030*r.random(); a=e*(.58+.26*r.random()); c=['#6a2322','#27384a','#3f4a2c','#7a5a2a','#2b2b2e','#8a7a5a','#5a2a44','#a88a4a','#1f4a4a'][int(r.integers(9))]; k.box(t,a,d*.62,q+t/2,y_+.011,-.03,'cloth',c,.003,rz=.12*(r.random()<.06)); 
                if r.random()<.5: k.box(t*.9,.012,.002,q+t/2,y_+a*.78,d*.62/2-.029,'metal',BRASS,0,near=True)
                q+=t+.0015
def drawers(k,x,y,z,ry,w,h,d,rows=3,cols=1,col=OAK,knob=BRASS,mat='wood',foot=.08):
    with k.at(x,y,z,ry):
        block(k,w,d,h); k.box(w,h-foot-.03,d-.02,0,foot,-.01,mat,col,.006,cut=.6); k.box(w+.03,.03,d+.02,0,h-.03,0,mat,col,.008,cut=.6); legs(k,w,d-.02,foot,.05,0,mat,col); a,b=(w-.06)/cols,(h-foot-.07)/rows
        for i in range(cols):
            for j in range(rows):
                X=-(w-.06)/2+(i+.5)*a; Y=foot+.02+j*b; k.box(a-.02,b-.02,.018,X,Y,d/2-.012,mat,col,.006); [k.turn([(.008,0),(.008,.012),(.014,.02),(.010,.028),(0,.03)],X+g,Y+b/2-.01,d/2-.004,'metal',knob,10,rx=PI/2,near=True) for g in ((-a*.25,a*.25) if a>.5 else (0,))]
def closet(k,x,y,z,ry,w=1.2,h=2.05,d=.58,col=OAK,doors=2):
    with k.at(x,y,z,ry):
        block(k,w,d,h); k.box(w,h-.12,d-.03,0,.08,-.015,'wood',col,.006,cut=.6); k.box(w+.08,.06,d+.05,0,h-.05,0,'wood',col,.014); k.box(w+.02,.09,d,0,0,0,'wood',col,.006); a=(w-.04)/doors
        for i in range(doors):
            X=-(w-.04)/2+(i+.5)*a; k.box(a-.012,h-.22,.020,X,.12,d/2-.022,'wood',col,.005,cut=.6); [k.box(a-.14,(h-.22)*f-.10,.012,X,.12+(h-.22)*o+.05,d/2-.008,'wood',col,.008) for o,f in ((0,.42),(.42,.58))]; g=1 if i%2==0 else -1; k.box(.012,.12,.02,X+g*(a/2-.05),h*.46,d/2+.004,'metal',BRASS,.004,near=True)
def bed(k,x,y,z,ry,w=1.6,l=2.05,col=WALNUT,cover='#3f5a78',throw='#c9b48c',tall=1.15):
    """head at the back, feet to +z; z: the wall behind it"""
    with k.at(x,y,z,ry):
        r=k.r; block(k,w+.08,l+.12,.62,0,0,l/2+.06); k.box(w+.10,tall,.06,0,0,.03,'wood',col,.012,cut=.5); [k.box((w-.10)/2,tall-.62,.02,e*(w/4+.01),.52,.065,'wood',col,.014) for e in (-1,1)]; [k.rod(.04,.035,tall+.10,e*(w/2+.04),0,.04,'wood',col,12) for e in (-1,1)]; k.box(w+.08,.52,.05,0,0,l+.09,'wood',col,.012); [k.rod(.035,.03,.60,e*(w/2+.03),0,l+.09,'wood',col,12) for e in (-1,1)]
        k.box(w+.04,.18,l,0,.18,.06+l/2,'wood',col,.008); k.box(w-.02,.22,l-.02,0,.34,.06+l/2,'cloth','#eae4d6',.06,cut=.4)
        # the blanket hangs over the sides
        u=np.linspace(-1,1,17 if k.lod==0 else 7); v=np.linspace(0,1,13 if k.lod==0 else 5); A=w/2+.035; P=np.array([[(max(-1,min(1,a*1.28))*A*(1+.012*math.sin(9*b+3*a)),.585-(.30*max(0,abs(a*1.28)-1)/.28 if abs(a*1.28)>1 else 0)+.010*math.sin(5*a+7*b)*(abs(a)<.7),.62+(l-.62+.03)*b) for a in u] for b in v]); sheet(k,P,'cloth',cover,1.2,.02,round_=(0,.0,l*.55)); k.box(w+.06,.05,.22,0,.555,.66,'cloth','#efe9dc',.02,cut=.4); k.box(w+.09,.02,.52,0,.585,l-.42,'cloth',throw,.008,cut=.3)
        for i in range(2 if w>1.2 else 1): X=(-w/4+i*w/2) if w>1.2 else 0; k.box(min(.66,w-.2),.16,.42,X,.53,.30,'cloth','#f1ece0',.075,rx=-.28); k.box(min(.44,w-.4),.34,.12,X,.62,.44,'cloth',throw,.055,rx=-.45,near=True)
def painting(k,x,y,z,w,h,ry=0,kind=0,rim='#9a6a30'):
    with k.at(x,y,z,ry):
        k.box(w,h,.03,0,0,0,'wood',rim,.010); k.box(w-.07,h-.07,.012,0,.035,.014,'paint','#efe7d4',.002); a,b=w-.17,h-.17; Z=.0215
        if k.lod: k.box(a,b,.006,0,.085,.018,'paint','#7a8a7a'); return
        def q(x0,x1,y0,y1,c,d=0): k.quad((x0,y0,Z+d),(x1,y0,Z+d),(x1,y1,Z+d),(x0,y1,Z+d),'paint',c)
        if kind==0: q(-a/2,a/2,.085+b*.42,.085+b,'#a9c0cc'); q(-a/2,a/2,.085,.085+b*.42,'#6f8a5a',.0004); [k.raw([(c-s,.085+b*.40,Z+.0008),(c+s,.085+b*.40,Z+.0008),(c,.085+b*(.40+t),Z+.0008)],[(0,0,1)]*3,[[0,1,2]],np.zeros((3,2)),d,'paint') for c,s,t,d in ((-a*.22,a*.26,.38,'#7d8a98'),(a*.18,a*.30,.30,'#8f9aa4'))]; q(-a*.5,a*.5,.085,.085+b*.12,'#4f6a42',.0012)
        elif kind==1: q(-a/2,a/2,.085,.085+b,'#d9cdb2'); [k.turn([(a*.10*(1+.3*(i%2)),0),(0,.003)],(i-2)*a*.17,.085+b*(.45+.16*math.sin(i*2)),Z+.0006,'paint',('#b5423a','#d08a3a','#c96a6a','#8a3a5a','#d9b24a')[i],14,rx=PI/2) for i in range(5)]; q(-a*.13,a*.13,.085+b*.05,.085+b*.34,'#5a7a8a',.0004)
        else: q(-a/2,a/2,.085,.085+b,('#27333f','#4a3a2f','#7a8f98')[kind%3]); q(-a*.30,a*.30,.085+b*.10,.085+b*.55,'#a88a5a',.0004); k.turn([(a*.15,0),(0,.004)],0,.085+b*.70,Z+.0005,'paint','#d8b594',18,rx=PI/2)
def mirror(k,x,y,z,w,h,ry=0): 
    with k.at(x,y,z,ry): k.box(w,h,.03,0,0,0,'wood',BRASS,.012); k.box(w-.09,h-.09,.010,0,.045,.014,'gloss','#aeb9bf',.002,vary=0)
def plant(k,x,y,z,s=1.,pot='#b0633c'):
    k.turn([(0,0),(.10*s,0),(.14*s,.22*s),(.155*s,.23*s),(.155*s,.26*s),(.13*s,.26*s),(.12*s,.235*s),(0,.235*s)],x,y,z,'gloss' if s<.6 else 'plaster',pot,18,cap=False); r=k.r; n=26 if k.lod==0 else 8; a=r.random(n)*6.283; t=r.random(n); out=np.stack([np.cos(a)*(.4+.6*(1-t)),.35+.9*t,np.sin(a)*(.4+.6*(1-t))],1); cards(k,np.tile(V(x,y+.24*s,z),(n,1))+out*(.05+.32*r.random((n,1)))*s,out,np.tile(V(0,1,0),(n,1))+r.normal(size=(n,3))*.3,.42*s*(.7+.5*r.random(n)),(14,3),V(x,y+.2*s,z),1.,wide=.8,shade=.5+.5*r.random((n,1)),soft=.3)
    if s>.7: block(k,.30*s,.30*s,.9*s,x,y,z)
# ---------------------------------------------------------------- kitchen things
CAB='#e6e0d0'; STONE2='#3c3f42'
def counter(k,x,y,z,ry,w,kind='doors',d=.60):
    """a lower cabinet with its worktop"""
    with k.at(x,y,z,ry):
        block(k,w,d,.92); k.box(w,.78,d-.04,0,.10,-.02,'paint',CAB,.004,cut=.6); k.box(w,.10,d-.10,0,0,-.05,'plain','#2a2826',.002); k.box(w,.035,d+.02,0,.885,.01,'gloss',STONE2,.006,cut=.5); n=max(1,round(w/.50)); a=w/n
        for i in range(n):
            X=-w/2+(i+.5)*a
            for y0,h in (((.12,.56),(.70,.16)) if kind=='doors' else ((.12,.24),(.38,.24),(.64,.22))): k.box(a-.012,h-.010,.018,X,y0,d/2-.036,'paint',CAB,.004); k.box(a-.13,h-.13,.006,X,y0+.06,d/2-.026,'paint','#dad3c1',.003,near=True) if h>.3 else None; k.box(.09,.012,.022,X,y0+h-(.06 if h>.3 else h/2+.01),d/2-.018,'metal',BRASS,.004,near=True)
def upper(k,x,y,z,ry,w,h=.72,glass=False):
    with k.at(x,y,z,ry):
        block(k,w,.34,h); k.box(w,h,.30,0,0,0,'paint',CAB,.004,cut=.6); k.box(w+.03,.05,.35,0,h,.01,'paint',CAB,.010); n=max(1,round(w/.45)); a=w/n
        for i in range(n): X=-w/2+(i+.5)*a; k.box(a-.012,h-.02,.018,X,.01,.158,'paint',CAB,.004); k.box(a-.13,h-.15,.006,X,.075,.168,'gloss' if glass else 'paint','#59645f' if glass else '#dad3c1',.003); k.box(.012,.09,.022,X+(a/2-.05)*(1 if i%2==0 else -1),.06,.176,'metal',BRASS,.004,near=True)
def stove(k,x,y,z,ry):
    with k.at(x,y,z,ry):
        block(k,.76,.64,.94); k.box(.76,.90,.62,0,.02,0,'gloss','#b9bcbe',.008); k.box(.76,.02,.64,0,.92,.0,'gloss','#17181a',.004); k.box(.76,.14,.05,0,.94,-.295,'metal','#c3c7ca',.008); k.box(.64,.46,.02,0,.20,.312,'gloss','#101214',.006); k.rod(.012,.012,.60,-.30,.70,.345,'metal','#d0d3d6',8,rz=-PI/2); [k.turn([(.022,0),(.022,.02),(.016,.026),(0,.027)],-.28+i*.14,.82,.312,'metal','#2a2c2e',14,rx=PI/2,near=True) for i in range(5)]
        for a in (-1,1):
            for b in (-1,1): k.turn([(.085,0),(.085,.012),(.060,.012),(.060,0)],a*.18,.94,b*.15,'metal','#2a2b2d',18,cap=False); k.turn([(.03,0),(.03,.016),(0,.017)],a*.18,.94,b*.15,'metal','#55585a',10,near=True)
        k.turn([(0,0),(.10,0),(.115,.02),(.115,.13),(.105,.135),(.02,.16),(.012,.18),(0,.185)],-.18,.955,-.15,'gloss','#a8302a',20,cap=False); k.tube([V(-.08,1.03,-.15),V(-.04,1.08,-.15),V(.0,1.10,-.15)],.012,'gloss','#a8302a',7,near=True)
def fridge(k,x,y,z,ry,col='#d7dbd9'):
    with k.at(x,y,z,ry): block(k,.80,.70,1.82); k.box(.80,1.80,.62,0,.02,-.03,'gloss',col,.02); k.box(.78,1.16,.05,0,.04,.30,'gloss',col,.02); k.box(.78,.56,.05,0,1.23,.30,'gloss',col,.02); [k.box(.022,h,.03,-.32,q,.345,'metal','#c9cdd0',.008) for q,h in ((.70,.42),(1.30,.30))]; [k.box(.09,.12,.004,.05+i*.14,1.40+.06*(i%2),.328,'paint',c,.001,rz=.08*(i-1),near=True) for i,c in enumerate(('#e8c14a','#c94f3a','#6a9ab0'))]
def sink(k,x,y,z,ry):
    with k.at(x,y,z,ry): k.box(.62,.006,.42,0,.921,.02,'metal','#c6cacd',.002); k.box(.54,.002,.34,0,.9265,.02,'metal','#6f7476',.001); k.tube([V(0,.92,-.21),V(0,1.16,-.21),V(0,1.23,-.15),V(0,1.22,-.05),V(0,1.17,-.03)],.012,'metal','#d2d6d8',9); [k.box(.03,.05,.03,e*.09,.92,-.21,'metal','#d2d6d8',.006,near=True) for e in (-1,1)]
# ---------------------------------------------------------------- the rooms
C=dict(living='#cbb083',hall='#dccfae',dining='#9aa283',kitchen='#e2d6b6',study='#5f7060',master='#a9b8bd',guest='#cfae9f',kids='#dfcf9a',bath='#cfdcd8')
DOORS=dict(living=(-1.82,-.62),dining=(-2.25,-1.05),study=(-8.2,-7.25),kitchen=(-7.95,-6.95),between=(-2.06,-1.26),serve=(1.60,2.50),up1=(-2.15,-1.30),up2=(-8.1,-7.25))
W=dict(front=(-3.95,-2.70,1.62,3.36),side=(1.34,1.90,1.50,3.30),left=(-2.13,-1.13,1.67,3.14),leftb=(-7.85,-6.90,1.67,3.14),right=(-2.55,-1.61,1.67,3.14),rightb=(-7.85,-6.90,2.10,3.14),backr=(2.65,3.60,2.10,3.14),backl=(-3.60,-2.65,1.67,3.14))
def shell(k):
    """walls, floors and ceilings of all rooms"""
    d=(DX-.54,DX+.54,G0,3.22); b=(-.50,.50,G0,3.15); D=DOORS; f1=[(-3.64,-2.68,5.24,6.50)]; f2=[(-.90,-.30,5.24,6.50),(.30,.90,5.24,6.50)]; f3=[(2.68,3.64,5.24,6.50)]; sl=[(-2.51,-1.57,5.22,6.50)]; slb=[(-7.85,-6.90,5.22,6.50)]; u=lambda c:c
    def out(way,at,a,b_,y0,y1,H,col,low=None):
        face(k,way,at,a,b_,y0,y1,H,col,low); [casing(k,way,at,h,.05,h[2]>y0+.05) for h in H]
    # downstairs
    out('-z',ZF,X0,HL-.06,G0,G1,[W['front']],C['living']); out('+x',X0,LS+.06,ZF,G0,G1,[W['left']],C['living']); out('-z',ZF,HL+.06,HR-.06,G0,G1,[d],C['hall'],TRIM); out('-z',ZF,HR+.06,X1,G0,G1,[W['side']],C['dining'],'#e4dfce'); out('-x',X1,DK+.06,ZF,G0,G1,[W['right']],C['dining'],'#e4dfce')
    out('-x',X1,ZB,DK-.06,G0,G1,[W['rightb']],C['kitchen']); out('+z',ZB,HR+.06,X1,G0,G1,[W['backr']],C['kitchen']); out('+z',ZB,HL+.06,HR-.06,G0,G1,[b],C['hall'],TRIM); out('+z',ZB,X0,HL-.06,G0,G1,[W['backl']],C['study']); out('+x',X0,ZB,LS-.06,G0,G1,[W['leftb']],C['study'])
    inner(k,'z',HL,LS+.06,ZF,G0,G1,[D['living']],C['hall'],C['living'],TRIM); inner(k,'z',HL,ZB,LS-.06,G0,G1,[D['study']],C['hall'],C['study'],TRIM); face(k,'+x',HL+.06,LS-.06,LS+.06,G0,G1,(),C['hall'],TRIM)
    inner(k,'z',HR,DK+.06,ZF,G0,G1,[D['dining']],C['dining'],C['hall'],'#e4dfce',TRIM); inner(k,'z',HR,ZB,DK-.06,G0,G1,[D['kitchen']],C['kitchen'],C['hall'],None,TRIM); face(k,'-x',HR-.06,DK-.06,DK+.06,G0,G1,(),C['hall'],TRIM)
    inner(k,'x',LS,X0,HL-.06,G0,G1,[D['between']],C['living'],C['study']); inner(k,'x',DK,HR+.06,X1,G0,G1,[D['serve']],C['dining'],C['kitchen'],'#e4dfce')
    planks(k,X0,HL,LS,ZF,G0); planks(k,HL,HR,ZB,.0,G0,'#7d4f2c'); planks(k,HR,X1,DK,ZF,G0); tiles(k,HR,X1,ZB,DK,G0,('#e6e0d2','#8a9a94')); planks(k,X0,HL,ZB,LS,G0,'#6f4527')
    ceiling(k,X0,HL,ZB,ZF,G1); ceiling(k,HR,X1,ZB,ZF,G1); ceiling(k,HL,HR,WELL,ZF,G1); ceiling(k,SB,HR,S1,WELL,G1); ceiling(k,HL,HR,ZB,S1,G1)
    # upstairs
    out('-z',ZF,X0,HL-.06,U0,U1,f1,C['master']); out('+x',X0,LS+.06,ZF,U0,U1,sl,C['master']); out('-z',ZF,HL+.06,HR-.06,U0,U1,f2,C['hall'],TRIM); out('-z',ZF,HR+.06,X1,U0,U1,f3,C['guest']); out('-x',X1,DK+.06,ZF,U0,U1,sl,C['guest'])
    out('-x',X1,ZB,DK-.06,U0,U1,slb,C['bath']); out('+z',ZB,HR+.06,X1,U0,U1,[(2.65,3.60,5.22,6.50)],C['bath']); out('+z',ZB,HL+.06,HR-.06,U0,U1,[(-.45,.45,5.5,6.5)],C['hall'],TRIM); out('+z',ZB,X0,HL-.06,U0,U1,[(-3.60,-2.65,5.22,6.50)],C['kids']); out('+x',X0,ZB,LS-.06,U0,U1,slb,C['kids'])
    inner(k,'z',HL,LS+.06,ZF,U0,U1,[D['up1']],C['hall'],C['master'],TRIM); inner(k,'z',HL,ZB,LS-.06,U0,U1,[D['up2']],C['hall'],C['kids'],TRIM); face(k,'+x',HL+.06,LS-.06,LS+.06,U0,U1,(),C['hall'],TRIM)
    inner(k,'z',HR,DK+.06,ZF,U0,U1,[D['up1']],C['guest'],C['hall'],None,TRIM); inner(k,'z',HR,ZB,DK-.06,U0,U1,[D['up2']],C['bath'],C['hall'],None,TRIM); face(k,'-x',HR-.06,DK-.06,DK+.06,U0,U1,(),C['hall'],TRIM)
    inner(k,'x',LS,X0,HL-.06,U0,U1,[],C['master'],C['kids']); inner(k,'x',DK,HR+.06,X1,U0,U1,[],C['guest'],C['bath'])
    planks(k,X0,HL,LS,ZF,U0,'#9a6a40'); planks(k,X0,HL,ZB,LS,U0,'#9a6a40'); planks(k,HL,HR,WELL,ZF,U0,'#7d4f2c'); planks(k,SB,HR,S1,WELL,U0,'#7d4f2c'); planks(k,HL,HR,ZB,S1,U0,'#7d4f2c'); planks(k,HR,X1,DK,ZF,U0,'#9a6a40'); tiles(k,HR,X1,ZB,DK,U0,('#eceae2','#5a6a70'),.24)
    ceiling(k,X0,HL,ZB,ZF,U1); ceiling(k,HL,HR,ZB,ZF,U1); ceiling(k,HR,X1,ZB,ZF,U1)
    # the outer walls, for those who walk
    if k.lod==0 and not k.quiet:
        for y0,y1 in ((G0,G1),(U0,U1)):
            g=y0==G0; F=[(X0-.2,d[0],0),(d[1],X1+.2,0)] if g else [(X0-.2,X1+.2,0)]; B=[(X0-.2,b[0],0),(b[1],X1+.2,0)] if g else [(X0-.2,X1+.2,0)]; BLOCKS.extend([p,q,ZF,.0,y0,y1,1] for p,q,_ in F); BLOCKS.extend([p,q,-9.5,ZB,y0,y1,1] for p,q,_ in B); BLOCKS.extend([[X0-.2,X0,-9.5,0,y0,y1,1],[X1,X1+.2,-9.5,0,y0,y1,1]])
        BLOCKS.extend([[d[0],d[1],ZF,0,d[3],G1,1],[b[0],b[1],-9.5,ZB,G0,G1,1]])
def stairs(k):
    w=SB-SA; x=(SA+SB)/2; line=lambda z:G0+(S0-z)/(S0-S1)*(U0-G0)
    for i in range(N-1):
        y=G0+(i+1)*RISE; z=S0-(i+.5)*RUN; k.box(w,.036,RUN+.03,x,y-.036,z+.015,'wood','#8a5430',.008,cut=.4); k.box(w-.02,RISE-.036,.018,x,y-RISE,z+RUN/2-.010,'paint',TRIM,.002,cut=.4); k.box(.62,.010,RUN+.034,x,y,z+.012,'cloth','#7c2524',.004,cut=.3); k.box(.62,RISE-.03,.008,x,y-RISE,z+RUN/2+.002,'cloth','#7c2524',.002,cut=.3); k.rod(.006,.006,.66,x-.33,y-RISE+.018,z+RUN/2+.012,'metal',BRASS,6,rz=-PI/2,near=True)
        h=y-G0-.036; k.box(.045,h,RUN,SB-.022,G0,z,'paint',TRIM,.0,cut=.45); 
        for g in (-.25,.25): k.turn([(.016,0),(.016,.10),(.010,.13),(.014,.30),(.017,.40),(.010,.55),(.014,.62),(.014,.84-g*RISE)],SB-.045,y,z+g*RUN,'paint',TRIM,8,cap=False)
        k.box(.05,.06,RUN,SA+.012,y-.02,z,'paint',TRIM,.004)
    k.box(w-.02,RISE-.036,.018,x,U0-RISE,S1-.01,'paint',TRIM,.002)
    rail=[V(SB-.045,line(S0)+.98+.05,S0+.06),V(SB-.045,line(S1)+1.03,S1)]; k.bar(rail[0],rail[1],.06,.05,'wood',WALNUT,bev=.016,cut=.4)
    def newel(x,y,z,h=1.12): k.box(.10,h-.10,.10,x,y,z,'paint',TRIM,.008,cut=.5); k.box(.13,.03,.13,x,y+h-.10,z,'paint',TRIM,.008); ball(k,x,y+h-.03,z,.055,'wood',WALNUT,14)
    newel(SB-.045,G0,S0+.05,1.18); newel(SB-.045,U0,S1-.05); newel(SB-.045,U0,WELL+.05); newel(SA+.05,U0,WELL+.05)
    def fence(a,b,y):
        L=np.linalg.norm(b-a); n=int(L/.115); [k.turn([(.016,0),(.016,.10),(.010,.13),(.014,.32),(.017,.42),(.010,.58),(.014,.66),(.014,.90)],*(a+(b-a)*(i+.5)/n+V(0,y,0)),'paint',TRIM,8,cap=False) for i in range(n)]; k.bar(a+V(0,y+.915,0),b+V(0,y+.915,0),.06,.05,'wood',WALNUT,bev=.016,cut=.4)
    fence(V(SB-.045,0,S1),V(SB-.045,0,WELL),U0); fence(V(SA+.05,0,WELL+.05),V(SB-.045,0,WELL+.05),U0)
    # the edge of the upper floor round the hole, the wall above the lower hall, the back under the landing
    k.box(.05,U0-G1+.02,S0*0+(WELL-S1),SB+.0,G1-.01,(WELL+S1)/2,'paint',TRIM,.004,cut=.5); k.box(w,U0-G1+.02,.05,x,G1-.01,WELL+.0,'paint',TRIM,.004,cut=.5); face(k,'+x',SA,S1,WELL,G1,U0,(),C['hall'],base=False); face(k,'-z',S1,SA,SB,G0,G1,(),C['hall'],TRIM)
    with k.at(x,G0,S1,PI): k.door(.62,1.95,0,0,.04,0,TRIM,TRIM,(1,2))
    if k.lod==0 and not k.quiet:
        m=8
        for i in range(m): a,b=S0+(S1-S0)*i/m,S0+(S1-S0)*(i+1)/m; BLOCKS.append([SB-.08,SB,b,a,G0,round(line(b)+.75,3)])
        BLOCKS.extend([[SA,SB,S1,S1+.05,G0,G1-.3,1],[SB-.09,SB,S1,WELL,U0,U0+.95],[SA,SB,WELL,WELL+.10,U0,U0+.95],[SB-.11,SB+.02,S0-.01,S0+.10,G0,G0+1.1]])
    # evergreen and lights on the rail
    t=np.linspace(0,1,26); path=np.stack([0*t+SB-.03,rail[0][1]+(rail[1][1]-rail[0][1])*t-.03-.05*np.sin(t*PI*6)**2,rail[0][2]+(rail[1][2]-rail[0][2])*t],1); twigs(k,path,.085,75,.15); [bulb(k,SB+.045,*(path[0]+(path[-1]-path[0])*q)[1:]-V(.02*math.sin(i*2),0),.5) for i,q in enumerate(np.linspace(.02,.98,44))]
    [bow(k,SB+.055,line(z)+.96,z,.24,PI/2) for z in (-2.5,-4.2,-5.9)]
def hall(k):
    rug(k,.58,G0,-4.6,.80,4.2,('#7c2524','#c0a070','#2f3f52')); k.box(.95,.014,.60,.30,G0,-.62,'cloth','#5a4632',.004); pendant(k,.35,G1,-1.35,64.,.42); pendant(k,.35,G1,-7.7,58.,.42); pendant(k,.35,U1,-1.35,52.,.35); pendant(k,.35,U1,-7.7,52.,.35); lamp(k,.55,G1-.35,-4.6,16,.1); k.turn([(0,-.10),(.09,-.08),(.11,0)],.55,G1,-4.6,'glow','#ffe2ac',16,cap=False,vary=0)
    # table with mirror and lamp, coats beside the door
    with k.at(1.02,G0,-4.55,-PI/2): block(k,1.0,.30,.8); k.box(1.0,.03,.30,0,.76,0,'wood',WALNUT,.008); k.box(.92,.10,.26,0,.66,0,'wood',WALNUT,.004); legs(k,.96,.28,.70,.035,0,'wood',WALNUT); k.box(.86,.02,.22,0,.18,0,'wood',WALNUT,.004); k.turn([(0,0),(.05,0),(.09,.05),(.10,.055),(.085,.055),(.045,.01)],.22,.79,0,'gloss','#d8d2c2',18,cap=False)
    tablelamp(k,1.03,G0+.79,-4.85,.85,11.); mirror(k,HR-.075,G0+1.12,-4.55,.62,.90,-PI/2)
    with k.at(HR-.065,G0+1.55,-.62,-PI/2):
        k.box(.62,.11,.022,0,0,0,'wood',WALNUT,.006)
        for i,c in enumerate(('#3a4a5c','#7a2a28')): X=-.17+i*.34; k.tube([V(X,.05,.01),V(X,.04,.06),V(X,.08,.08)],.007,'metal',BRASS,6,near=True); k.box(.26,.86,.10,X,-.82,.075,'cloth',c,.045); [k.box(.08,.62,.08,X+e*.15,-.72,.075,'cloth',c,.035,rz=e*.06) for e in (-1,1)]
    [painting(k,HL+.075,G0+1.35+i*.75,-2.75-i*.98,.46,.56,PI/2,i%3) for i in range(4)]; painting(k,HR-.075,G0+1.30,-5.75,.60,.46,-PI/2,0)
    # upstairs: a bench under the two front windows, a chest at the back
    with k.at(.05,U0,-.42): block(k,1.7,.40,.46); k.box(1.7,.40,.40,0,0,0,'paint',TRIM,.006,cut=.5); k.box(1.72,.07,.42,0,.40,0,'cloth','#46586a',.025,cut=.5); [k.box(.36,.32,.12,x,.46,-.02,'cloth',c,.055,rx=.28) for x,c in ((-.6,'#d9b36a'),(.62,'#8a1f22'))]
    drawers(k,-.42,U0,-9.08,0,.95,.86,.42,3,2,WALNUT); tablelamp(k,-.42,U0+.86,-9.08,.8,9.); plant(k,.90,U0,-9.05,.9); rug(k,.58,U0,-4.5,.78,3.4); painting(k,HR-.075,U0+1.25,-3.6,.70,.52,-PI/2,0); painting(k,HR-.075,U0+1.25,-5.2,.52,.62,-PI/2,1); painting(k,HL+.075,U0+1.2,-6.7,.46,.56,PI/2,2)
def living(k):
    y=G0; X=-3.35; z=LS+.06
    pillar(k,.40,1.12,.42,X-.66,y,z+.21,col='#8c4a3c'); pillar(k,.40,1.12,.42,X+.66,y,z+.21,col='#8c4a3c'); pillar(k,1.72,.30,.42,X,y+.86,z+.21,col='#8c4a3c'); k.box(.94,.88,.02,X,y,z+.01,'plain','#1a1614'); k.box(2.10,.08,.56,X,y+1.22,z+.27,'paint',TRIM,.014,cut=.5); k.box(1.92,.07,.50,X,y+1.15,z+.25,'paint',TRIM,.012); [k.box(.11,1.15,.10,X+e*.88,y,z+.44,'paint',TRIM,.010) for e in (-1,1)]; k.box(2.0,.05,.50,X,y,z+.66,'concrete','#8a847a',.008); block(k,2.05,.46,1.3,X,y,z+.23); block(k,1.7,.9,.1,X,y,z+.45) if False else None
    [k.rod(.05,.045,.60,X-.30,y+.12+.08*(i//2),z+.16+.10*(i%2),'bark','#6a4a34',9,rz=-PI/2) for i in range(4)]; [k.turn([(0,0),(.040,.02),(.058,.08),(.050,.15),(.026,.23-.03*abs(i)),(0,.36-.05*abs(i))],X+i*.12,y+.18,z+.21,'glow',('#ff7a1e','#ffb03a')[i%2],8,cap=False,vary=0) for i in (-2,-1,0,1,2)]; [bulb(k,X+a,y+b,z+.34,s,-1.) for a,b,s in ((-.17,.28,6.5),(.02,.36,8.),(.18,.27,6.),(-.06,.20,5.),(.10,.20,5.))]; lamp(k,X,y+.42,z+.60,26,.14); [k.box(.7,.018,.018,X,y+.10+.09*i,z+.40,'metal','#2a2a2c',.003,near=True) for i in range(3)]; [k.box(.018,.34,.018,X+e*.33,y+.05,z+.40,'metal','#2a2a2c',.003) for e in (-1,0,1)]
    for i,c in enumerate((RED,'#e6e0d2',RED,'#2f5a3a')): k.shape([(-.055,0),(.055,0),(.05,-.20),(.12,-.27),(.10,-.33),(.0,-.31),(-.05,-.22)],.035,X-.60+i*.40,y+1.17,z+.57,'cloth',c,.012); k.box(.13,.06,.05,X-.60+i*.40,y+1.13,z+.57,'cloth','#f0ece2',.01)
    twigs(k,np.stack([np.linspace(X-1.0,X+1.0,16),y+1.34+.03*np.sin(np.arange(16)),0*np.arange(16)+z+.36],1),.11,80,.17); [bulb(k,X-.95+i*.10,y+1.36+.03*math.sin(i),z+.46,.5) for i in range(20)]; painting(k,X,y+1.62,z+.02,1.15,.82); [candle(k,X+e*.86,y+1.30,z+.30,1.3) for e in (-1,1)]
    rug(k,-3.3,y,-3.45,2.7,1.75); couch(k,-3.15,y,-2.30,PI,2.05); armchair(k,-4.62,y,-3.55,PI/2+.0); table(k,-3.3,y,-3.42,0,1.05,.58,.42,OAK); k.box(.24,.03,.17,-3.45,y+.42,-3.40,'cloth','#27384a',.004); k.box(.21,.025,.15,-3.45,y+.45,-3.40,'cloth','#8a2a26',.004,ry=.2); k.turn([(0,0),(.05,0),(.10,.05),(.11,.055),(.095,.055),(.045,.01)],-3.08,y+.42,-3.45,'gloss','#c9b48c',18,cap=False)
    table(k,-4.95,y,-2.62,0,.44,.44,.55,OAK,t=.04); tablelamp(k,-4.95,y+.55,-2.62,.95,16.); standlamp(k,-1.45,y,-2.35,16.); shelf(k,-1.33,y,-3.75,-PI/2,1.30,1.95,.30,OAK,5,3); pendant(k,-3.2,G1,-2.6,78.,.38)
    firtree(k,-3.45,y,-.98,2.10,.62,620,120,40,seed=5); block(k,.95,.95,1.9,-3.45,y,-.95); [k.box(a,b,c,-3.45+dx,y,-.98+dz,'paint',q,.004,ry=r) for a,b,c,dx,dz,q,r in ((.32,.18,.22,.50,-.42,RED,.3),(.22,.24,.22,-.44,-.44,'#2f5a3a',-.4),(.26,.12,.20,.05,-.62,'#c9a24a',.1),(.24,.16,.2,.58,-.05,'#e8e2d2',.8),(.32,.18,.22,.35,.30,RED,.3))]; painting(k,X0+.02,y+1.2,-4.3,.62,.74,PI/2,1); painting(k,-1.75,y+1.25,-.19,.6,.72,PI,2); plant(k,-4.85,y,-.55,1.05)
def dining(k):
    y=G0; X,z=3.30,-2.35; rug(k,X,y,z,2.3,2.9,('#2f3f52','#c0a070','#7c2524')); table(k,X,y,z,0,1.02,1.90); [seat(k,X+e*.66,y,z+a,-e*PI/2) for e in (-1,1) for a in (-.48,.48)]; [seat(k,X,y,z+e*1.16,(PI if e>0 else 0)) for e in (-1,1)]; k.box(.34,.006,1.7,X,y+.75,z,'cloth',RED,.002,cut=.4)
    for e in (-1,1):
        for a in (-.48,.48): k.turn([(0,.004),(.08,.004),(.125,.016),(.13,.018),(.08,.0),(0,0)],X+e*.33,y+.752,z+a,'gloss','#efece2',22,cap=False); k.turn([(.028,0),(.005,.004),(.004,.07),(.030,.10),(.034,.15),(.030,.17)],X+e*.26,y+.75,z+a-.17,'gloss','#c9d2d4',12,cap=False,near=True); [k.box(.16,.003,.014,X+e*.33,y+.751,z+a+s*.17,'metal','#d2d4d2',.001,near=True) for s in (-1,1)]
    [candle(k,X,y+.756,z+q,1.5) for q in (-.25,0,.25)]; twigs(k,[V(X,y+.78,z-.55),V(X,y+.78,z+.55)],.06,70,.13); [berries(k,V(X,y+.80,z+q),4) for q in (-.4,-.12,.14,.42)]
    for a in range(6): q=a*PI/3; k.tube([V(X,G1-.72,z),V(X+.16*math.cos(q),G1-.82,z+.16*math.sin(q)),V(X+.29*math.cos(q),G1-.72,z+.29*math.sin(q))],.008,'metal',BRASS,6); k.turn([(.024,0),(.010,.01),(.012,.07),(.016,.08),(.010,.12),(0,.14)],X+.29*math.cos(q),G1-.72,z+.29*math.sin(q),'glow','#ffe2a8',8,cap=False,vary=0)
    k.rod(.012,.012,.70,X,G1-.72,z,'metal',BRASS,8); ball(k,X,G1-.76,z,.05,'metal',BRASS,14); k.rod(.06,.06,.025,X,G1-.025,z,'metal',BRASS,16); lamp(k,X,G1-.95,z,80,.22)
    drawers(k,3.75,y,DK+.30,0,1.55,.90,.44,2,3,WALNUT); mirror(k,3.75,y+1.15,DK+.08,1.1,.75); tablelamp(k,3.20,y+.90,DK+.30,.8,8.); k.turn([(.07,0),(.03,.02),(.05,.08),(.09,.13),(.10,.135)],4.25,y+.90,DK+.30,'metal','#c8ccc8',18); [ball(k,4.25+.04*math.cos(i*2.1),y+1.05,DK+.30+.04*math.sin(i*2.1),.035,'gloss',('#b8322a','#c9a03a','#6a8a3a')[i],10) for i in range(3)]
    shelf(k,5.02,y,-3.35,-PI/2,1.15,2.05,.36,WALNUT,5,9,False); [k.turn([(0,.0),(.09,.0),(.10,.02)],4.98,y+.52+j*.392,-3.35+(i-1)*.32,'gloss',('#dfe3e0','#6a8a9a','#efe8d8')[(i+j)%3],18) for i in range(3) for j in range(4)]; painting(k,X1-.02,y+1.35,-.80,.6,.5,-PI/2,0); plant(k,4.85,y,-.55,1.05); plant(k,2.30,y,-.55,.8)
def kitchen(k):
    y=G0; R=X1-.30; B=ZB+.30
    fridge(k,X1-.36,y,-4.90,-PI/2); counter(k,R,y,-5.58,-PI/2,.55,'drawers'); stove(k,X1-.33,y,-6.24,-PI/2); counter(k,R,y,-7.68,-PI/2,2.10); counter(k,(1.95+X1-.62)/2,y,B,0,X1-.62-1.95); k.box(.62,.92,.62,X1-.31,y,ZB+.31,'paint',CAB,.004); k.box(.62,.035,.62,X1-.31,y+.885,ZB+.31,'gloss',STONE2,.004); block(k,.62,.62,.92,X1-.31,y,ZB+.31); sink(k,3.125,y,B,0)
    # white tiles behind the worktops
    for way,at,a,b,H in (('-x',X1-.004,ZB,-5.28,[(-7.95,-6.80,1.9,3.5)]),('+z',ZB+.004,1.95,X1,[(2.55,3.70,1.9,3.5)])):
        ry,s=WAY[way]; h=.075; w=.15
        if k.lod: continue
        for j in range(8):
            q=a-(j%2)*w/2
            while q<b-.01:
                p0,p1=max(q,a)+.0015,min(q+w,b)-.0015; q+=w; yy=y+.92+j*h
                if p1-p0<.01 or any(o[0]<(p0+p1)/2<o[1] and yy+h>o[2] for o in H): continue
                k.box(p1-p0,h-.003,.008,*((at,yy,(p0+p1)/2) if way[1]=='x' else ((p0+p1)/2,yy,at)),'gloss','#eeece4',.002,ry=ry,vary=.02)
    upper(k,X1-.17,y+1.50,-5.55,-PI/2,.60); upper(k,X1-.17,y+1.50,-8.45,-PI/2,.80,glass=True); upper(k,2.22,y+1.50,ZB+.17,0,.55,glass=True); upper(k,4.40,y+1.50,ZB+.17,0,.85)
    with k.at(X1,y,-6.24,-PI/2): k.shape([(-.38,0),(.38,0),(.38,.06),(.16,.34),(-.16,.34),(-.38,.06)],.46,0,1.55,.24,'metal','#b8bcbe',.008); k.box(.30,G1-G0-1.89,.26,0,1.89,.15,'metal','#b8bcbe',.004,cut=.5); lamp(k,0,1.48,.28,7,.06)
    table(k,2.62,y,-6.35,0,1.05,.80,.76,OAK); [seat(k,2.62+e*.70,y,-6.35,-e*PI/2,OAK,'#6a8a8a') for e in (-1,1)] if False else [seat(k,2.62+a,y,-6.35+e*.60,(PI if e>0 else 0),OAK,'#6a8a8a') for a,e in ((-.0,-1),(.0,1))]; k.turn([(0,0),(.05,0),(.055,.10),(.035,.15),(.045,.17)],2.62,y+.76,-6.35,'gloss','#e6ebe9',16); star(k,2.62,y+.98,-6.35,.12); pendant(k,2.62,G1,-6.35,40.,.75,'#ffe6b8'); pendant(k,3.7,G1,-7.9,62.,.22,'#fff0d0')
    k.box(.30,.20,.20,4.93,y+.92,-7.0,'gloss','#a8302a',.05); k.turn([(.055,0),(.06,.16),(.05,.18),(.02,.20)],4.93,y+.92,-8.0,'gloss','#d8d2c2',16); k.turn([(.055,0),(.06,.12),(.05,.14),(.02,.16)],4.93,y+.92,-8.18,'gloss','#d8d2c2',16); k.box(.36,.025,.24,2.25,y+.92,B+.03,'wood',OAK,.006); k.turn([(0,0),(.06,.01),(.08,.06),(.05,.10),(0,.11)],2.25,y+.945,B+.03,'cloth','#c98a4a',14); [k.box(.022,.14,.022,3.95+i*.035,y+.92+.02,B-.1,'wood','#2a1c14',.004,rx=-.2,near=True) for i in range(4)]; k.box(.18,.17,.10,4.0,y+.92,B-.1,'wood',OAK,.006)
    drawers(k,1.55,y,-5.35,PI/2,1.10,.95,.42,1,3,CAB,BRASS,'paint'); [k.turn([(.05,0),(.055,.14-.02*i),(.045,.16-.02*i),(0,.17-.02*i)],1.55,y+.95,-5.70+i*.17,'gloss',('#a8302a','#d8b24a','#5a7a6a','#d8d2c2')[i],14,cap=False) for i in range(4)]; painting(k,HR+.075,y+1.45,-5.35,.7,.55,PI/2,1); k.turn([(.14,0),(.15,.02),(0,.03)],HR+.066,y+2.15,-6.62,'gloss','#efece2',24,rz=-PI/2); k.box(.004,.08,.008,HR+.10,y+2.15,-6.62,'plain','#1a1a1a',0); k.box(.004,.008,.06,HR+.10,y+2.15,-6.59,'plain','#1a1a1a',0)
def study(k):
    y=G0; [shelf(k,-4.55+i*1.08,y,LS-.06-.16,PI,1.05,2.25,.30,WALNUT,6,20+i) for i in range(2)]; rug(k,-3.2,y,-7.35,2.6,1.9,('#2f4a3a','#c0a070','#7c2524'))
    with k.at(-3.12,y,-8.68,PI):
        block(k,1.6,.75,.78); k.box(1.6,.04,.78,0,.74,0,'wood',WALNUT,.010,cut=.5); [k.box(.42,.70,.70,e*.57,.03,0,'wood',WALNUT,.006,cut=.5) for e in (-1,1)]; [k.box(.36,.19,.014,e*.57,.09+j*.215,-.352,'wood',WALNUT,.005) for e in (-1,1) for j in range(3)]; k.box(.70,.50,.02,0,.20,.30,'wood',WALNUT,.004); k.box(.62,.006,.42,.0,.78,-.08,'cloth','#2f4a3a',.002); k.box(.30,.008,.21,.05,.786,-.08,'paint','#efe9da',.001,ry=.12); k.box(.24,.04,.17,-.52,.78,.05,'cloth','#6a2322',.004); k.box(.22,.035,.16,-.52,.82,.05,'cloth','#27384a',.004,ry=.15); tablelamp(k,.60,.78,.08,.85,12.,foot='#3a5a4a')
    with k.at(-3.12,y,-7.98,PI): block(k,.5,.5,1.1); [k.box(.05,.04,.30,0,.06,0,'wood',WALNUT,.006,ry=a) for a in (0,PI/2)]; [k.box(.04,.05,.56,0,.05,0,'metal',BRASS,.006,ry=a) for a in (PI/4,-PI/4)]; k.rod(.03,.03,.34,0,.08,0,'metal',BRASS,10); k.box(.50,.10,.48,0,.42,0,'gloss','#4a2418',.04); k.box(.48,.62,.09,0,.52,-.22,'gloss','#4a2418',.04,rx=-.10); [k.box(.05,.22,.40,e*.26,.44,-.02,'gloss','#4a2418',.02) for e in (-1,1)]
    armchair(k,-4.62,y,-6.35,PI/2-.0,'#5a2a22','#c9b48c'); table(k,-4.95,y,-7.10,0,.42,.42,.55,WALNUT,t=.035); tablelamp(k,-4.95,y+.55,-7.10,.85,12.)
    # upright piano against the wall of the hall
    with k.at(-1.45,y,-6.15,-PI/2):
        block(k,1.45,.58,1.2); k.box(1.45,1.16,.34,0,0,-.11,'gloss','#22140e',.010,cut=.5); k.box(1.49,.03,.38,0,1.16,-.10,'gloss','#22140e',.008); k.box(1.45,.09,.30,0,.60,.18,'gloss','#22140e',.008); [k.box(.07,.60,.07,e*.68,0,.29,'gloss','#22140e',.010) for e in (-1,1)]; k.box(1.26,.012,.14,0,.69,.24,'gloss','#f2efe6',.002)
        if k.lod==0: [k.box(.0012,.0135,.14,-.63+i*1.26/52,.69,.24,'plain','#3a3632',0) for i in range(53)]; [k.box(.011,.012,.085,-.63+(i+1)*1.26/52,.702,.212,'gloss','#121012',.002) for i in range(51) if i%7 in (0,1,3,4,5)]
        k.box(.62,.26,.014,0,.86,.075,'gloss','#22140e',.004,rx=-.2); [k.box(.21,.27,.003,e*.107,.875,.088,'paint','#efe9da',.001,rx=-.2) for e in (-1,1)]
    with k.at(-2.18,y,-6.15,-PI/2): block(k,.80,.34,.5); k.box(.80,.08,.34,0,.42,0,'cloth','#6a2322',.02); legs(k,.76,.30,.42,.045,0,'gloss','#22140e')
    # a tall clock
    with k.at(-4.95,y,-8.75,PI/2): block(k,.46,.30,2.1); k.box(.46,.40,.28,0,0,0,'wood',WALNUT,.010); k.box(.34,1.20,.22,0,.40,0,'wood',WALNUT,.008); k.box(.48,.46,.28,0,1.58,0,'wood',WALNUT,.010); k.box(.54,.05,.33,0,2.04,0,'wood',WALNUT,.012); k.box(.22,.86,.01,0,.56,.112,'gloss','#1c1512',.002); k.rod(.006,.006,.62,0,.72,.122,'metal',BRASS,6); k.turn([(.055,0),(.05,.012),(0,.014)],0,.72,.118,'metal',BRASS,18,rx=PI/2); k.turn([(.17,0),(.165,.012),(0,.014)],0,1.81,.138,'gloss','#efe8d4',26,rx=PI/2); k.box(.010,.10,.004,0,1.81,.154,'plain','#1a1a1a',0); k.box(.010,.13,.004,.03,1.81,.155,'plain','#1a1a1a',0,rz=-1.1)
    pendant(k,-3.2,G1,-7.2,74.,.42); painting(k,X0+.02,y+1.35,-5.70,.6,.72,PI/2,2); painting(k,-1.85,y+1.4,ZB+.02,.75,.6,0,0); plant(k,-4.45,y,-9.0,.8); ball(k,-2.0,y+1.15,-9.02,.14,'gloss','#4a7a94',20); k.turn([(.12,0),(.03,.03),(.025,.8),(.06,.95),(.06,.97)],-2.0,y,-9.02,'wood',WALNUT,14); block(k,.28,.28,1.2,-2.0,y,-9.02)
def upper_rooms(k):
    y=U0
    # the big bedroom
    bed(k,-3.35,y,LS+.07,0,1.70,2.08,WALNUT,'#46627c','#d8c49a'); rug(k,-3.35,y,-3.0,2.9,1.9,('#5a6a78','#d8ccb0','#8a4a3a')); [drawers(k,-3.35+e*1.25,y,LS+.30,0,.46,.56,.40,2,1,WALNUT) for e in (-1,1)]; [tablelamp(k,-3.35+e*1.25,y+.56,LS+.28,.80,13.) for e in (-1,1)]; painting(k,-3.35,y+1.42,LS+.08,1.05,.68)
    drawers(k,-1.40,y,-3.55,-PI/2,1.25,.86,.46,3,2,WALNUT); mirror(k,HL-.08,y+1.05,-3.55,.85,.95,-PI/2); k.turn([(.04,0),(.05,.08),(.02,.12),(.026,.14)],-1.40,y+.86,-3.95,'gloss','#7a9aa4',14); closet(k,-4.92,y,-3.75,PI/2,1.15); armchair(k,-4.58,y,-.72,PI*.75,'#a88a6a','#46627c'); pendant(k,-3.2,U1,-2.4,70.,.30); plant(k,-1.50,y,-.55,.85); k.box(1.35,.12,.42,-3.35,y+.38,-2.55,'cloth','#a88a6a',.03); [k.box(.05,.38,.05,-3.35+a*.60,y,-2.55+b*.15,'wood',WALNUT) for a in (-1,1) for b in (-1,1)]; block(k,1.35,.42,.5,-3.35,y,-2.55)
    # the guest room
    bed(k,3.35,y,DK+.07,0,1.40,2.0,OAK,'#a8584a','#e2d2ae'); rug(k,3.35,y,-2.2,2.4,1.7,('#8a4a3a','#e0d2b0','#5a6a78')); drawers(k,4.42,y,DK+.30,0,.44,.56,.40,2,1,OAK); tablelamp(k,4.42,y+.56,DK+.28,.8,13.,foot='#a8584a'); closet(k,1.62,y,-3.35,PI/2,1.10,2.0,.55,OAK); painting(k,3.35,y+1.40,DK+.08,.9,.62,0,1)
    table(k,4.86,y,-.95,-PI/2,1.0,.52,.74,OAK,t=.045); seat(k,4.40,y,-.95,PI/2,OAK,'#a8584a'); tablelamp(k,4.98,y+.74,-1.30,.7,8.); k.box(.20,.03,.15,4.85,y+.74,-.85,'cloth','#27384a',.004); pendant(k,3.2,U1,-2.2,66.,.30); painting(k,X1-.02,y+1.2,-3.2,.55,.66,-PI/2,2); plant(k,1.60,y,-.52,.8)
    # the children's room
    bed(k,-4.45,y,LS-.07,PI,1.0,1.85,'#e6e0d0','#c9702f','#5a8aa0',.95); rug(k,-3.0,y,-7.6,1.9,1.9,('#5a8aa0','#efe2b8','#c9702f')); shelf(k,-2.35,y,LS-.22,PI,1.10,1.25,.30,'#e6e0d0',3,41,True,'#d8d0bc'); drawers(k,-4.96,y,-8.45,PI/2,1.0,.80,.42,3,1,'#e6e0d0','#c9702f','paint'); table(k,-3.12,y,-9.02,0,1.0,.50,.62,'#d8b27a'); seat(k,-3.12,y,-8.55,PI,'#d8b27a','#5a8aa0'); tablelamp(k,-2.78,y+.62,-9.05,.65,8.,foot='#c9702f')
    [k.box(.10,.10,.10,-3.35+a,y+.014+b,-7.5+c,'paint',q,.006,ry=r) for a,b,c,q,r in ((0,0,0,'#c94f3a',.2),(.13,0,.04,'#e8c14a',-.3),(.06,.10,.02,'#4a7ab0',.5),(-.16,0,.10,'#5a9a5a',.9))]
    if k.lod==0:   # a wooden train on a round track, and a bear
        q=np.linspace(0,2*PI,37); [k.tube(np.stack([-2.75+r*np.cos(q),0*q+y+.022,-7.9+r*np.sin(q)],1),.008,'wood',OAK,5) for r in (.40,.45)]
        for i,c in enumerate(('#b8322a','#3a6a9a','#d8a83a')): a=.9-i*.42; X,Z=-2.75+.425*math.cos(a),-7.9+.425*math.sin(a); k.box(.075,.07,.13,X,y+.045,Z,'paint',c,.010,ry=-a); [k.turn([(.022,0),(.022,.012),(0,.013)],X+e*.045*math.cos(a),y+.05,Z+e*.045*math.sin(a),'wood',WALNUT,10,rz=PI/2) for e in (-1,1)]; k.rod(.016,.022,.07,X,y+.115,Z,'paint','#22201e',10) if i==0 else None
        with k.at(-4.72,y+.60,-5.55,2.6): B_='#8a5a34'; ball(k,0,.13,0,.115,'cloth',B_,14); ball(k,0,.30,.01,.085,'cloth',B_,14); [ball(k,e*.065,.375,0,.030,'cloth',B_,9) for e in (-1,1)]; ball(k,0,.285,.075,.036,'cloth','#c49a6a',10); [ball(k,e*.10,.17,.06,.042,'cloth',B_,9) for e in (-1,1)]; [ball(k,e*.07,.05,.11,.048,'cloth',B_,9) for e in (-1,1)]; ball(k,0,.295,.110,.010,'gloss','#1a1412',7); [ball(k,e*.032,.325,.082,.008,'gloss','#1a1412',7) for e in (-1,1)]
    k.box(.85,.42,.45,-1.55,y,-6.2,'wood','#c98a4a',.010,ry=PI/2); k.box(.88,.04,.48,-1.55,y+.42,-6.2,'wood','#c98a4a',.010,ry=PI/2); block(k,.48,.88,.46,-1.55,y,-6.2); pendant(k,-3.1,U1,-7.3,66.,.28,'#ffe6b0'); painting(k,X0+.02,y+1.25,-5.95,.55,.45,PI/2,0,'#5a8aa0'); painting(k,-1.75,y+1.3,ZB+.02,.5,.6,0,1,'#c9702f')
    # the bath: a tub with feet, two basins, the washing machines
    with k.at(3.12,y,-8.72):
        block(k,1.62,.74,.62); a=np.linspace(0,2*PI,29); out=lambda s,h:np.stack([.80*s*np.sign(np.cos(a))*abs(np.cos(a))**.7,0*a+h,.36*s*np.sign(np.sin(a))*abs(np.sin(a))**.7],1); sheet(k,np.stack([out(.62,.14),out(.86,.20),out(.95,.38),out(1.,.58)]),'gloss','#f1efe8',1.,.0,round_=(0,.4,0)); sheet(k,np.stack([out(.95,.58),out(.88,.36),out(.70,.24),out(.02,.22)]),'gloss','#f4f2ec',1.,0,face=(0,1,0)); k.tube(out(.975,.585),.028,'gloss','#f4f2ec',8); [k.turn([(.035,0),(.02,.03),(.03,.10),(.05,.18)],e*.55,0,g*.20,'metal',BRASS,10) for e in (-1,1) for g in (-1,1)]; k.tube([V(.92,0,0),V(.92,.72,0),V(.84,.80,0),V(.74,.78,0)],.015,'metal','#d2d6d8',8)
    with k.at(X1-.29,y,-5.65,-PI/2): block(k,1.55,.55,.9); k.box(1.55,.76,.50,0,.08,0,'paint','#e6e0d0',.006,cut=.5); k.box(1.60,.04,.55,0,.84,.0,'gloss','#eceae4',.008,cut=.5); [k.box(.36,.52,.016,(i-1.5)*.385,.16,.252,'paint','#e6e0d0',.006) for i in range(4)]; [k.turn([(0,0),(.09,0),(.165,.05),(.195,.115),(.187,.118),(.155,.055),(.08,.012),(0,.010)],e*.40,.878,.03,'gloss','#f6f4ee',24,cap=False) for e in (-1,1)]; [k.tube([V(e*.40,.88,-.21),V(e*.40,1.08,-.21),V(e*.40,1.12,-.14),V(e*.40,1.08,-.09)],.011,'metal','#d2d6d8',8) for e in (-1,1)]; k.box(1.45,.74,.03,0,1.16,-.255,'wood',BRASS,.010); k.box(1.37,.66,.01,0,1.20,-.238,'gloss','#aeb9bf',.002,vary=0); [k.turn([(.05,0),(.065,.06),(.05,.12),(0,.13)],e*.55,1.96,-.18,'glow','#ffe9c4',14,cap=False,vary=0) for e in (-1,0,1)]; lamp(k,0,1.95,.05,34,.12)
    with k.at(X1-.36,y,-8.45,-PI/2): block(k,.40,.68,.8); k.box(.38,.36,.18,0,.42,-.24,'gloss','#f4f2ec',.03); k.turn([(.10,0),(.09,.12),(.15,.30),(.20,.38),(.20,.41),(0,.42)],0,0,.08,'gloss','#f4f2ec',22,cap=False)
    for i in range(2):
        with k.at(1.62+i*.66,y,DK-.40,PI): block(k,.60,.62,.86); k.box(.60,.85,.60,0,.01,0,'gloss','#eef0ef',.014); k.turn([(.20,0),(.20,.02),(.16,.03),(.15,.012),(0,.012)],0,.42,.30,'metal','#aab0b4',26,rx=PI/2); k.turn([(.15,0),(0,.02)],0,.42,.312,'gloss','#20262a',22,rx=PI/2); k.box(.56,.09,.01,0,.74,.302,'gloss','#c9ced0',.002)
    k.box(1.30,.04,.32,1.95,y+1.45,DK-.24,'wood',OAK,.006); [k.box(.30,.09,.24,1.55+i*.40,y+1.49+j*.09,DK-.24,'cloth',('#e9e4d8','#8aa4ae','#c98a7a')[(i+j)%3],.03) for i in range(3) for j in range(2)]; rug(k,3.1,y,-7.75,1.1,.65,('#8aa4ae','#eceae2','#5a6a70')); pendant(k,3.2,U1,-6.9,58.,.22,'#fff2d8'); plant(k,1.65,y,-8.95,.95); shelf(k,1.46,y,-6.55,PI/2,.60,1.7,.26,'#e6e0d0',4,55,False,'#d8d0bc'); [k.box(.34,.10,.18,1.46,y+.50+j*.40,-6.55,'cloth',c,.03,ry=PI/2) for j,c in enumerate(('#e9e4d8','#8aa4ae','#c98a7a'))]
def inside(k):
    [f(k) for f in (shell,stairs,hall,living,dining,kitchen,study,upper_rooms)]
    for i,c in enumerate(k.c):      # indoors paint is smooth, without the chips of the weather
        if c[0]=='paint': k.c[i]=('plain',*c[1:])
def info(): return dict(floors=[G0,U0],ceilings=[G1,U1],stairs=[SA,SB,S1,S0],well=WELL,box=[X0,X1,ZB,ZF],blocks=BLOCKS)
if __name__=='__main__':
    A=sys.argv[sys.argv.index('--')+1:]; bpy.ops.wm.read_factory_settings(use_empty=True); home('homein',inside,seed=9,floor=False,reach=float(A[1]) if len(A)>1 else 1.4,soft=(.34,.11)); finish(); L=[[round(float(v),3) for v in l] for l in LAMPS]; json.dump({'lamps':L},open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'homein.json'),'w')); write(A[0],textures=None,more={'inside':info(),'bulbs':BULBS,'lamps':L}); say(len(BLOCKS),'blocks',len(BULBS),'bulbs',len(L),'lamps')
