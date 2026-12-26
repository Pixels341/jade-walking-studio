"""The brick house with the porch from the user's picture. Local: front to +z, x right, porch floor at FL. The rooms are in homein.py."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from homekit import *; import json
ROOMS=os.path.join(os.path.dirname(os.path.abspath(__file__)),'homein.json')   # the lamps of the rooms, written by homein.py
def room(k,x0,x1,y0,y1,z1,z0=-.17,wall='#c99a5b',floor='#7a4a28',ceil='#e8d8b4',light=((0,-.6),),w=60.,left=(),right=(),mat='plaster'):
    X=(x0+x1)/2; W=x1-x0; D=z0-z1; flat(k,x0,x1,z1,z0,y0,'wood',floor); flat(k,x0,x1,z1,z0,y1,'plaster',ceil,False); k.wall(W,y1-y0,X,y0,z1,mat,wall,step=.4); k.wall(D,y1-y0,x0,y0,(z0+z1)/2,mat,wall,left,step=.4,ry=PI/2); k.wall(D,y1-y0,x1,y0,(z0+z1)/2,mat,wall,right,step=.4,ry=-PI/2)
    for q in (z1+.012,): k.box(W,.12,.02,X,y0,q,'paint',WHITE,mid=True); k.box(W,.07,.05,X,y1-.07,q+.01,'paint',WHITE,mid=True)
    for dx,dz in light: lamp(k,X+dx*W/2,y1-.55,z0+dz*D if dz<0 else z0-dz*D,w,.12)
def attic(k): room(k,DX-1.30,DX+1.30,8.05,9.44,-3.6,-1.25,wall='#d2a75f',light=((-.5,-.35),(.5,-.35)),w=30.); [k.box(.05,.09,2.4,x,9.43,-2.3,'wood','#7a4a28') for x in (-.7,-.1,.5,1.1)]
# ---------------------------------------------------------------- the house
UP=[(-3.64,-2.68,5.24,6.50),(-.90,-.30,5.24,6.50),(.30,.90,5.24,6.50),(2.68,3.64,5.24,6.50)]
DOWN=[(-3.95,-2.70,1.62,3.36),(DX-.54,DX+.54,FL,3.22),(1.34,1.90,1.50,3.30)]   # one window on each side of the front door
def walls(k):
    k.wall(10.8,TOP,0,0,0,'brickred',BRICK,UP+DOWN,step=.33,deep=.13)
    for o in UP: win(k,(o[0]+o[1])/2,o[2],o[1]-o[0],o[3]-o[2],grid=(3,2) if o[1]-o[0]>.8 else (2,2))
    o=DOWN[0]; win(k,(o[0]+o[1])/2,o[2],o[1]-o[0],o[3]-o[2],grid=(4,2)); o=DOWN[2]; win(k,(o[0]+o[1])/2,o[2],o[1]-o[0],o[3]-o[2],grid=(2,3))
    # warm sheer curtains and a candle in every lit window
    for i,o in enumerate(UP):
        x,w=(o[0]+o[1])/2,o[1]-o[0]
        with k.at(x,0,0): drapes(k,0,o[2]+.02,w-.02,o[3]-o[2]-.04,-.21,'#ecd46a' if i!=2 else '#7a7f86',.42 if w>.8 else .34,hot=1.7 if i!=2 else .05); (sheer(k,0,o[2]+.02,w-.02,o[3]-o[2]-.04,-.185) if i!=2 else k.quad((-w/2,o[2],-.19),(w/2,o[2],-.19),(w/2,o[3],-.19),(-w/2,o[3],-.19),'plain','#565b62'))
        if i!=2: candle(k,x,o[2]+.02,-.16,1.1); lamp(k,x,o[2]+.4,-.35,3,.05)
    for o in (DOWN[0],DOWN[2]):
        x,w=(o[0]+o[1])/2,o[1]-o[0]
        with k.at(x,0,0): drapes(k,0,o[2]+.02,w-.02,o[3]-o[2]-.04,-.215,'#ecd46a',.68 if w>1 else .58,hot=1.6); sheer(k,0,o[2]+.02,w-.02,o[3]-o[2]-.04,-.19)
        candle(k,x+(.18 if w>1 else 0),o[2]+.02,-.165,1.1)
    # the sides and the back; behind some windows the same rooms, behind the others drawn curtains
    S=[(-4.0,-3.05,1.62,3.12),(2.6,3.55,5.24,6.50),(-3.6,-2.65,5.24,6.50)]
    for e in (-1,1):
        H=[(1.0-.47,1.0+.47,1.67,3.14) if e<0 else (-1.0-.47,-1.0+.47,1.67,3.14),(2.5-.47,2.5+.47,5.22,6.50) if e<0 else (-2.5-.47,-2.5+.47,5.22,6.50),(-3.2,-2.25,1.67,3.14) if e<0 else (2.25,3.2,1.67,3.14),(-3.2,-2.25,5.22,6.50) if e<0 else (2.25,3.2,5.22,6.50)]
        # along the side wall: seen from outside, x runs to the back on the right side and to the front on the left side
        H=[((4.75-1.0-.63-.50,4.75-1.0-.63+.50) if e<0 else (-(4.75-1.0-1.08)-.47,-(4.75-1.0-1.08)+.47)),((4.75-2.04-.47,4.75-2.04+.47) if e<0 else (-(4.75-2.04)-.47,-(4.75-2.04)+.47))]; H=[(*H[0],1.67,3.14),(*H[1],5.22,6.50),(-3.1 if e<0 else 2.15,-2.15 if e<0 else 3.1,1.67 if e<0 else 2.10,3.14),(-3.1 if e<0 else 2.15,-2.15 if e<0 else 3.1,5.22,6.50)]
        with k.at(e*5.4,0,-4.75,e*PI/2):
            k.wall(9.5,TOP,0,0,0,'brickred',BRICK,H,step=.5,deep=.13)
            for i,o in enumerate(H):
                x,w=(o[0]+o[1])/2,o[1]-o[0]; win(k,x,o[2],w,o[3]-o[2],grid=(3,2))
                with k.at(x,0,0): drapes(k,0,o[2]+.02,w-.02,o[3]-o[2]-.04,-.20,'#e8cf66',.60,hot=1.4); sheer(k,0,o[2]+.02,w-.02,o[3]-o[2]-.04,-.18)
            for z in (-4.62,): pass
    B=[(-3.6,-2.65,2.10,3.14),(2.65,3.6,1.67,3.14),(-3.6,-2.65,5.22,6.5),(-.45,.45,5.5,6.5),(2.65,3.6,5.22,6.5),(-.50,.50,FL,3.15)]
    with k.at(0,0,-9.5,PI):
        k.wall(10.8,TOP,0,0,0,'brickred',BRICK,B,step=.6,deep=.13)
        for i,o in enumerate(B[:5]):
            x,w=(o[0]+o[1])/2,o[1]-o[0]; win(k,x,o[2],w,o[3]-o[2],grid=(3,2))
            with k.at(x,0,0): drapes(k,0,o[2]+.02,w-.02,o[3]-o[2]-.04,-.20,'#e8cf66',.60,hot=1.4); sheer(k,0,o[2]+.02,w-.02,o[3]-o[2]-.04,-.18)
        k.door(1.0,2.14,0,FL,-.08,0,'#3f5a4a',WHITE,(2,3),1); pillar(k,1.7,.80,1.1,0,0,.60); k.box(1.8,.10,1.2,0,.80,.62,'concrete',STONE,.02); [pillar(k,1.7,.80-.2*i,.3,0,0,1.15+.15+.3*(i-1),step=.6) for i in (1,2,3)]
        k.lantern_=None; k.box(.12,.24,.12,.78,2.75,.08,'metal','#2a2a2c',.01); k.box(.08,.16,.08,.78,2.79,.10,'glow','#ffd591',.004); lamp(k,.78,2.85,.35,8,.04); bulb(k,.78,2.87,.16,2.4,.1)
    # a band of pale stone at the height of the floor
    for e in (-1,1): k.box(.06,.13,9.56,e*5.42,FL-.14,-4.75,'concrete',STONE,.012,cut=1.6)
    k.box(10.9,.13,.06,0,FL-.14,-9.52,'concrete',STONE,.012,cut=1.6)
def eaves(k):
    ov=.88; X=5.4+ov; Z0=ov; Z1=-9.5-ov; a=math.radians(29.5); D=Z0-Z1; run=(D/2)/math.cos(a); y=EAVE+.26
    # the white underside and the broad white edge
    flat(k,-X,X,0,Z0-.03,EAVE,'paint',WHITE,False,.8); flat(k,-X,X,Z1+.03,-9.5,EAVE,'paint',WHITE,False,.8); flat(k,-X,-5.4,-9.5,0,EAVE,'paint',WHITE,False,.8); flat(k,5.4,X,-9.5,0,EAVE,'paint',WHITE,False,.8)
    k.box(10.96,.20,.07,0,TOP-.17,.03,'paint',WHITE,.010,cut=1.5); [k.box(.07,.20,9.6,e*5.43,TOP-.17,-4.75,'paint',WHITE,.010,cut=1.5) for e in (-1,1)]; k.box(10.96,.20,.07,0,TOP-.17,-9.53,'paint',WHITE,.010,cut=1.5)
    for z in (Z0,Z1): k.box(2*X,.24,.05,0,EAVE-.01,z,'paint',WHITE,.008,cut=1.5); k.box(2*X+.16,.10,.12,0,EAVE+.15,z+(.07 if z>0 else -.07),'paint','#dfe0dc',.03,cut=1.5)
    for e in (-1,1): k.box(.05,.24,D,e*X,EAVE-.01,(Z0+Z1)/2,'paint',WHITE,.008,cut=1.5); k.box(.12,.10,D+.16,e*(X+.07),EAVE+.15,(Z0+Z1)/2,'paint','#dfe0dc',.03,cut=1.5)
    W=2*X+.08; D2=D+.08; T=W-D2
    if True:
        for ry,z in ((0,Z0+.04),(PI,Z1-.04)): slope(k,W,T,run+.05,a,0,y,z,ry)
        for e in (-1,1): slope(k,D2,0,run+.05,a,e*(X+.04),y,(Z0+Z1)/2,e*PI/2)
    H=y+D2/2*math.tan(a); zc=(Z0+Z1)/2
    # caps on ridge and hips
    def cap(p,q): k.bar(V(*p),V(*q),.20,.035,'shingle','#454240',bev=.008,cut=.8)
    cap((-T/2,H+.03,zc),(T/2,H+.03,zc)); [cap((sx*T/2,H+.02,zc),(sx*(X+.02),y+.02,zc+sz*(D/2+.02))) for sx in (-1,1) for sz in (-1,1)]
    # dormer
    zf=-1.15; yb=7.75; yt=9.50; w=2.78; C='#c3ccd6'; HO=[(-1.23+i*.84,-1.23+i*.84+.78,8.42-yb,9.38-yb) for i in range(3)]; k.at(DX)
    k.boards(w,yt-yb,0,yb,zf,0,'paint',C,.115,HO); [k.boards(3.4,yt-yb,e*w/2,yb,zf-1.7,e*PI/2,'paint',C,.115) for e in (-1,1)]
    with k.at(0,yb,zf):
        for i,o in enumerate(HO):
            x=(o[0]+o[1])/2; win(k,x,o[2],.78,.96,grid=(3,3),double=False,sill=False,back=-.03,frame=.05,lintel=False)
            with k.at(x,0,0): drapes(k,0,o[2]+.03,.76,.90,-.075,'#ecd46a',.72,hot=2.); sheer(k,0,o[2]+.03,.76,.90,-.068)
            candle(k,x+(-.12,.0,.12)[i],o[2]+.04,-.062,1.2); lamp(k,x,o[2]+.4,-.4,4,.05)
        [k.box(.10,1.12,.05,x,HO[0][2]-.06,.035,'paint',WHITE,.006) for x in (-1.285,-.42,.42,1.285)]; k.box(2.68,.10,.05,0,HO[0][3]+.01,.035,'paint',WHITE,.006); k.box(2.74,.07,.10,0,HO[0][2]-.09,.05,'paint',WHITE,.008); [k.box(.10,yt-yb,.05,e*1.37,0,.03,'paint',WHITE,.006) for e in (-1,1)]
    ox=w/2+.42; z0=zf+.45; z1=-4.9; flat(k,-ox,ox,z1,z0-.02,yt,'paint',WHITE,False,.8); k.box(2*ox,.17,.05,0,yt-.01,z0,'paint',WHITE,.008,cut=1.5); [k.box(.05,.17,z0-z1,e*ox,yt-.01,(z0+z1)/2,'paint',WHITE,.008,cut=1.5) for e in (-1,1)]; k.box(2*ox+.1,.06,.08,0,yt+.12,z0+.03,'paint','#dfe0dc',.02); [k.box(.08,.06,z0-z1,e*(ox+.03),yt+.12,(z0+z1)/2,'paint','#dfe0dc',.02) for e in (-1,1)]
    b=math.radians(16); hw=ox+.05; hh=hw*math.tan(b); L=z0-z1+.05
    if True:
        slope(k,2*hw,0,hw/math.cos(b),b,0,yt+.18,z0+.05)
        for e in (-1,1):   # the long sides: square at the back, cut by the hip in front
            m=14 if k.lod==0 else 4; T_=np.linspace(0,1,m); P=np.stack([np.stack([e*(hw*(1-s)+0*T_),yt+.185+hh*s+0*T_,(z0+.05-hw*s)*(1-T_)+z1*T_],1) for s in np.linspace(0,1,8 if k.lod==0 else 3)]); sheet(k,P,'shingle','#4a4642',.6,0,face=(0,1,0))
    k.raw([(-hw,yt+.15,z1),(hw,yt+.15,z1),(0,yt+.18+hh,z1)],[(0,0,-1)]*3,[[0,2,1]],[(0,0),(1,0),(.5,1)],C,'paint'); cap((0,yt+.20+hh,z0+.05-hw),(0,yt+.20+hh,z1)); [cap((e*hw,yt+.19,z0+.05),(0,yt+.20+hh,z0+.05-hw)) for e in (-1,1)]
    k.M.pop()
    # chimney on the right wall
    cx,cz=CH; q='#7d3d36'; pillar(k,.92,2.6,1.35,cx,0,cz,col=q,step=.5); pillar(k,.82,11.0-2.6,1.02,cx,2.6,cz,col=q,step=.5); pillar(k,.92,.09,1.12,cx,10.55,cz,col=q); pillar(k,.90,.14,1.10,cx,10.86,cz,col=q); k.box(.98,.08,1.18,cx,11.0,cz,'concrete',STONE,.02); [k.turn([(.12,0),(.14,.03),(.12,.24),(.15,.26),(.12,.29),(.09,.29)],cx,11.06,cz+d,'metal','#3a3836',14) for d in (-.25,.25)]
CH=(5.72,-4.5)
def porch(k):
    ED=3.96; X=5.72; yf=3.54; zb=PZ+.39
    flat(k,-4.99,4.99,0,zb,FL,'concrete','#a49a8c',True,.28); [k.box(.012,.004,3.4,x,FL-.001,1.7,'dark','#5a524a',.001,near=True) for x in (-3.0,-1.0,1.0,3.0)]
    for i,x in enumerate(PIERS): pillar(k,.78,3.24,.78,x,0,PZ,step=.20,top=False)
    # low walls with pale caps; below them the brick goes to the ground
    def low(x0,x1): k.wall(x1-x0,1.55,(x0+x1)/2,0,zb-.04,'brickred',BRICK,step=.22); k.wall(x1-x0,1.55-FL,(x0+x1)/2,FL,zb-.34,'brickred',BRICK,step=.22,ry=PI); k.box(x1-x0+.02,.10,.44,(x0+x1)/2,1.55,zb-.19,'concrete','#dcd8cc',.018,cut=.4)
    low(PIERS[0]+.39,PIERS[1]-.39); low(PIERS[2]+.39,PIERS[3]-.39); k.wall(PIERS[2]-PIERS[1]-.78,FL,(PIERS[1]+PIERS[2])/2,0,zb-.04,'brickred',BRICK,step=.22)
    for e in (-1,1):
        with k.at(e*4.6,0,0,e*PI/2): z=PZ-.39; k.wall(z,1.55,-e*z/2 if True else 0,0,.35,'brickred',BRICK,step=.25); k.wall(z,1.55-FL,-e*z/2,FL,.05,'brickred',BRICK,step=.25,ry=PI); k.box(z,.10,.44,-e*z/2,1.55,.20,'concrete','#dcd8cc',.018,cut=.4)
    # ceiling, beam, white edge
    flat(k,-X,X,0,ED-.02,yf,'paint','#e9e2cf',False,.28); [k.box(2*X-.1,.006,.014,0,yf-.005,.15+i*.245,'paint','#b9b09a',.001,near=True) for i in range(16)]; k.box(10.0,.30,.36,0,3.24,PZ+.03,'paint',WHITE,.012,cut=.3); [k.box(.36,.30,PZ-.15,e*4.6,3.24,PZ/2-.08,'paint',WHITE,.012,cut=.3) for e in (-1,1)]; k.box(10.06,.05,.42,0,3.235,PZ+.03,'paint',WHITE,.012,cut=.5)
    for i in range(4): k.box(.86,.06,.86,PIERS[i],3.19,PZ,'concrete','#dcd8cc',.014)
    k.box(2*X,.26,.05,0,yf-.01,ED,'paint',WHITE,.008,cut=.5); k.box(2*X+.12,.10,.12,0,yf+.17,ED+.07,'paint','#dfe0dc',.03,cut=.5); [k.box(.05,.26,ED,e*X,yf-.01,ED/2,'paint',WHITE,.008,cut=.6) for e in (-1,1)]
    a=math.atan2(1.24,ED+.05); run=math.hypot(1.24,ED+.05); ye=yf+.25
    slope(k,2*X+.08,2*X+.08,run,a,0,ye,ED+.05)
    for e in (-1,1): k.raw([(e*X,yf+.2,ED),(e*X,yf+.2,0),(e*X,ye+1.20,0)],[(e,0,0)]*3,[[0,1,2]] if e>0 else [[0,2,1]],[(0,0),(2,0),(2,.6)],WHITE,'paint'); k.bar(V(e*(X+.02),ye-.03,ED+.05),V(e*(X+.02),ye+1.21,0),.05,.13,'paint',WHITE)
    k.box(10.8,.07,.05,0,ye+1.24,.02,'dark','#6a6660',.004)
    # steps between two brick walls with caps
    n=5; tr=.28
    for i in range(n):
        y=FL*(n-i)/(n+1); z=zb+tr*i; k.wall(SW,FL/(n+1),ST,y-FL/(n+1),z+tr,'brickred','#8f4b41',step=.2)
        flat(k,ST-SW/2,ST+SW/2,z-.01,z+tr+.012,y,'brickred','#8f4b41',True,.09)
    for e in (-1,1): x=ST+e*(SW/2+.29); pillar(k,.58,.93,1.12,x,0,zb+.55,step=.2); k.box(.70,.11,1.26,x,.93,zb+.57,'concrete','#dcd8cc',.022,cut=.3)
    # iron rail on the right
    ink='#1d1c1c'; x=ST+SW/2-.04; p=[V(x,FL+.92,zb-.1),V(x,FL+.90,zb+.02),V(x,.98,zb+1.30),V(x,.93,zb+1.42),V(x,.84,zb+1.45),V(x,.80,zb+1.40),V(x,.84,zb+1.36)]; k.tube(p,.019,'metal',ink,8); k.tube([p[1]-V(0,.70,0),V(x,.27,zb+1.30)],.010,'metal',ink,6)
    for i in range(9): z=zb+.02+i*.155; q=np.interp(z,[zb+.02,zb+1.30],[FL+.90,.98]); k.tube([V(x,q,z),V(x,max(q-.86,.02),z)],.009,'metal',ink,5)
    twigs(k,np.array([p[1]+V(-.02,.0,0),V(x-.03,1.50,zb+.45),V(x-.03,1.22,zb+.85),V(x-.03,.95,zb+1.25),V(x-.03,.62,zb+1.42)]),np.array([.07,.10,.12,.16,.12]),110,.20); [star(k,x-.10+.05*(i%2),1.45-.21*i,zb+.52+.21*i,.17,-.5+.3*(i%3),-.3) for i in range(5)]; [bulb(k,x-.09+.05*(i%3),1.72-.055*i,zb+.12+.077*i,.6) for i in range(17)]
    # number on the second post
    with k.at(PIERS[1]-.02,1.92,PZ+.395):
        w,h=.17,.44; k.shape([(-w+.05,-h),(w-.05,-h),(w,-h+.05),(w,h-.05),(w-.05,h),(-w+.05,h),(-w,h-.05),(-w,-h+.05)],.028,0,.43,.016,'paint','#f1efe8',.008,vary=0); k.shape([(-w+.075,-h+.028),(w-.075,-h+.028),(w-.028,-h+.075),(w-.028,h-.075),(w-.075,h-.028),(-w+.075,h-.028),(-w+.028,h-.075),(-w+.028,-h+.075)],.002,0,.43,.0315,'paint','#dcd9d0',.0,vary=0)
        for i,c in enumerate('821'): digit(k,c,.245,0,.43+.265*(1-i),.032)
    # door
    [k.box(.09,2.24,.17,DX+e*.535,FL,-.05,'wood','#6a3716',.008,cut=.35) for e in (-1,1)]; k.box(1.16,.10,.17,DX,FL+2.17,-.05,'wood','#6a3716',.008,cut=.35); k.box(1.34,.12,.07,DX,3.20,.02,'wood','#6a3716',.010,cut=.35); k.box(1.12,.04,.30,DX,FL,.02,'concrete',STONE,.008); k.box(.86,.018,.52,DX,FL,.42,'cloth','#6a4a30',.004); k.box(.66,.020,.32,DX,FL,.42,'cloth','#8a1c1c',.003)
    # a little round clock on the wall, and the door bell
    k.turn([(.085,0),(.095,.015),(.085,.035),(.070,.038)],-2.28,2.42,.0,'metal',GOLD,18,rx=PI/2); k.turn([(.068,.036),(0,.0365)],-2.28,2.42,.0,'paint','#f4efe0',18,rx=PI/2,vary=0,cap=False); k.box(.008,.05,.004,-2.28,2.42,.040,'paint','#1a1a1a',.001,near=True); k.box(.035,.008,.004,-2.265,2.418,.040,'paint','#1a1a1a',.001,near=True)
    # rain pipes
    for x in (-5.12,5.12): k.tube([V(x,yf+.12,ED+.02),V(x,yf-.08,ED-.06),V(x,3.25,zb+.10),V(x,3.05,zb+.02),V(x,.25,zb+.02),V(x+math.copysign(.10,x),.10,zb+.12)],.038,'paint',WHITE,9); [k.box(.11,.03,.10,x,q,zb-.02,'paint',WHITE,.004) for q in (.7,2.0)]
    k.tube([V(-X-.02,yf+.10,ED-.3),V(-X-.02,yf-.05,ED-.45),V(-5.45,yf-.25,.12),V(-5.46,3.0,.06),V(-5.46,.2,.06)],.038,'paint',WHITE,9,mid=True)
    # hanging lantern in the middle
    x,z=DX,PZ-.35; k.rod(.006,.006,.42,x,3.10,z,'metal','#4a3a20',5); k.turn([(.10,0),(.12,.02),(.045,.10),(.02,.13)],x,2.98,z,'metal','#6a4f22',10); k.turn([(.050,0),(.085,.05),(.095,.16),(.085,.20)],x,2.77,z,'glow','#ffd68a',8,cap=False,vary=0); [k.tube([V(x+.055*math.cos(a),2.76,z+.055*math.sin(a)),V(x+.10*math.cos(a),2.93,z+.10*math.sin(a)),V(x+.10*math.cos(a),2.99,z+.10*math.sin(a))],.006,'metal','#6a4f22',5,near=True) for a in np.arange(6)*PI/3]; k.turn([(0,-.05),(.02,-.03),(.055,0)],x,2.76,z,'metal','#6a4f22',10); lamp(k,x,2.85,z,20,.06); bulb(k,x,2.86,z,4.2,.1)
def digit(k,c,h,x,y,z):
    if c=='1': k.shape([(-.045,-h/2),(.062,-h/2),(.062,-h/2+.030),(.030,-h/2+.030),(.030,h/2),(.004,h/2),(-.050,h/2-.042),(-.050,h/2-.078),(-.010,h/2-.055),(-.010,-h/2+.030),(-.045,-h/2+.030)],.007,x,y,z+.0035,'paint','#17171a',0,vary=0); return
    f=bpy.data.curves.new('t','FONT'); f.body=c; f.size=1; f.extrude=0; f.resolution_u=6; f.offset=.012; o=bpy.data.objects.new('t',f); bpy.context.scene.collection.objects.link(o); me=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); me.calc_loop_triangles(); P=np.array([v.co[:] for v in me.vertices]); F=np.array([t.vertices[:] for t in me.loop_triangles]); lo,hi=P.min(0),P.max(0); s=h/(hi[1]-lo[1]); P=(P-(lo+hi)/2)*s*V(.92,1,1); n=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]); F[n[:,2]<0]=F[n[:,2]<0][:,::-1]
    e={}; [e.__setitem__((a,b),1) for t in F for a,b in ((t[0],t[1]),(t[1],t[2]),(t[2],t[0]))]; rim=[(a,b) for a,b in e if (b,a) not in e]; d=.007; k.raw(P+V(x,y,z+d),np.tile(V(0,0,1),(len(P),1)),F,P[:,:2],'#17171a','paint')
    for a,b in rim: q=V(*(P[b]-P[a])); n=V(q[1],-q[0],0); k.quad(P[a]+V(x,y,z+d),P[a]+V(x,y,z),P[b]+V(x,y,z),P[b]+V(x,y,z+d),'paint','#17171a',n=n) if np.linalg.norm(n)>1e-6 else None
    bpy.data.objects.remove(o); bpy.data.curves.remove(f); bpy.data.meshes.remove(me)
GZ=PZ+.52
def garland(k):
    """along the edge of the porch and down both ends"""
    X=np.linspace(-4.98,4.98,120); Y=np.full(120,3.40)
    for a,b in zip(PIERS,PIERS[1:]): t=(X-a)/(b-a); q=(t>0)&(t<1); Y[q]-=.17*(1-(2*t[q]-1)**2)
    Y+=.03*np.sin(X*5.2)+.02*np.sin(X*11.7); Z=GZ+.03*np.sin(X*3.1); P=np.stack([X,Y,Z],1); d=np.linspace(0,1,26)
    L=np.stack([-5.04+.03*np.sin(d*9),3.42-1.72*d,GZ-.02+.03*np.sin(d*7)],1); R=np.stack([5.04+.03*np.sin(d*8),3.42-1.72*d,GZ-.02+.03*np.sin(d*6)],1); r=k.r
    for Q,rad,per in ((P,.155,150),(L,np.linspace(.17,.09,26),165),(R,np.linspace(.17,.09,26),165)):
        k.tube(Q[::2],np.broadcast_to(rad,(len(Q),))[::2]*.45,'bark','#26331d',7); c,w,R_=twigs(k,Q,rad,per,.235); n=len(c); s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(Q,axis=0),axis=1))]; D=s[-1]; at=lambda q:np.array([np.interp(q,s,Q[:,i]) for i in range(3)]); rr=lambda q:float(np.interp(q,s,np.broadcast_to(rad,(len(Q),))))
        for i in range(int(D*17)): q=(i+r.random())/17; a=r.normal()*1.25; e=at(min(q,D)); g=rr(q)*(.95+.25*r.random()); up=V(0,1,0) if Q is P else V(1,0,0); bulb(k,*(e+V(0,0,1)*g*math.cos(a)+up*g*math.sin(a)),.85)
        for i in range(int(D*1.5)): q=(i+.2+.6*r.random())/1.5; a=r.normal()*.7; e=at(q)+V(0,0,1)*rr(q)*.95; cone(k,e+V(.0,rr(q)*.6*math.sin(a),0),1.25)
        for i in range(int(D*2.2)): q=(i+r.random())/2.2; a=r.normal()*.8; e=at(q)+V(0,rr(q)*.8*math.sin(a),rr(q)*.98); berries(k,e,5,.014,.032) if i%3 else ball(k,*e,.036,'gloss',(RED,'#b8892f')[i%2],10)
        for i in range(int(D/.45)): q=(i+.5)*.45; e=at(q); lamp(k,e[0],e[1]-.06,e[2]+.26,1.7,.05)
    for x,s in ((-2.95,.17),(-1.30,.15),(DX,.20),(1.95,.16),(4.3,.16),(-4.4,.16)): y=float(np.interp(x,X,Y)); star(k,x,y,GZ+.15,s); star(k,x+.13,y+.05,GZ+.14,s*.75)
    x=3.30; bow(k,x,float(np.interp(x,X,Y))+.02,GZ+.17,.34,tail=.55)
    # a strand beside the narrow window
    for o in (UP[0],UP[3]): x=(o[0]+o[1])/2; wreath(k,x,o[3]-.60,-.03,.235,ribbon=1.15,lights=9); k.box(.05,.40,.006,x,o[3]-.40,-.01,'cloth',RED,.001)
    o=DOWN[0]; x=(o[0]+o[1])/2+.10; wreath(k,x,o[3]-.72,-.02,.31,ribbon=1.1,lights=18); k.box(.05,.42,.006,x,o[3]-.44,.0,'cloth',RED,.001)
def urn(k,x,z,seed):
    y=FL; k.box(.34,.05,.34,x,y,z,'metal','#24262a',.008); k.turn([(.13,.05),(.14,.07),(.06,.11),(.05,.16),(.12,.20),(.19,.30),(.21,.42),(.235,.44),(.235,.47),(.19,.47),(.17,.43)],x,y,z,'metal','#24262a',20); firtree(k,x,y+.42,z,1.02,.30,230,46,0,seed=seed,size=.17,dress=False,stem=.10); r=np.random.default_rng(seed)
    for i in range(9): a=i*.7; star(k,x+.19*math.cos(a),y+.52+.03*(i%2),z+.19*math.sin(a),.14,PI/2-a,-.75); 
    for i in range(10): a=i*.63+.2; berries(k,V(x+.17*math.cos(a),y+.55,z+.17*math.sin(a)),4,.013,.03)
    lamp(k,x,y+1.0,z+.42,5,.1)
def wicker(k,x,z,ry,col='#eae6da',seat='#cfc4ac'):
    """a white wicker armchair with a cushion"""
    with k.at(x,FL,z,ry):
        r=k.r; [k.tube([V(a*.30,0,b*.27),V(a*.30,.40,b*.27)],.020,'paint',col,7) for a in (-1,1) for b in (-1,1)]; k.box(.68,.05,.62,0,.36,0,'paint',col,.02); k.box(.56,.12,.52,0,.41,.02,'cloth',seat,.045)
        t=np.linspace(0,1,22 if k.lod==0 else 8); A=np.stack([.36*np.cos(PI*(1-t)),0*t,-.32*np.sin(PI*t)**.7+.26],1); H=.64+.36*smooth((np.sin(PI*t)-.42)/.36); top=A*V(1.10,1,1.12)+np.stack([0*t,H,0*t],1); low=A+np.stack([0*t,0*t+.38,0*t],1); k.tube(top,.028,'paint',col,8); rows=np.linspace(0,1,17 if k.lod==0 else 3); 
        if k.lod==0:     # the woven back: a closed shell inside and outside, with the ridges of the cane
            R_=np.linspace(0,1,25)
            for s,out in ((1.0,.045),(.955,.0)): P=np.stack([low*(1-q)*V(s,1,1)+top*q*V(s,1,1)+V(0,0,-.012 if s==1. else .014)+(.0045 if i%2 else 0.)*np.stack([np.cos(PI*(1-t)),0*t,-np.sin(PI*t)],1)*(1 if s==1. else -1) for i,q in enumerate(R_)]); sheet(k,P,'cloth',col,.6,**(dict(round_=(0,.6,.1)) if s==1. else dict(face=(0,0,1))))
        else: sheet(k,np.stack([low*(1-q)+top*q for q in rows]),'cloth',col)
        k.box(.40,.36,.12,0,.55,-.12,'cloth',('#9a1c20','#d8cfbb')[int(x>0)],.05,rx=-.22)
def things(k):
    urn(k,DX-1.06,.56,3); urn(k,DX+1.06,.56,4)
    lantern2(k,DX-.80,FL,1.12,.95,.2); lantern2(k,DX+1.18,FL,1.14,.78,.1); lantern2(k,DX+.80,FL,1.02,.95,.4)
    n=5; y=lambda i:FL*(n-i)/(n+1); zb=PZ+.39
    lantern2(k,ST-SW/2+.20,y(3),zb+.28*3+.14,1.05,.15); lantern2(k,ST+SW/2-.24,y(4),zb+.28*4+.16,1.10,-.2)
    for i in range(6): a=i*1.05; star(k,ST-SW/2+.10+.12*math.cos(a),y(3)+.72+.05*math.sin(a*2),zb+.72+.10*math.sin(a),.15,.2+a*.3,-.5)
    twigs(k,np.array([V(ST-SW/2+.02,y(3)+.60,zb+.55),V(ST-SW/2+.10,y(3)+.70,zb+.75),V(ST-SW/2+.12,y(3)+.62,zb+.98)]),.10,150,.17)
    for i in range(7): a=i*.9; star(k,ST+SW/2-.12+.16*math.cos(a),.62+.10*math.sin(a),zb+1.44+.05*math.sin(a*2),.17,.1+.2*math.cos(a),-.3)
    wicker(k,-3.95,2.0,.45); wicker(k,-2.35,2.05,-.35); wicker(k,3.35,2.0,-.3,'#cdb48a','#b9a27a'); k.turn([(.26,0),(.26,.03),(.04,.06),(.03,.46),(.30,.48),(.30,.51)],-3.12,FL,1.95,'paint','#eae6da',22); lantern2(k,-3.12,FL+.51,1.95,.62,.3)
    # a white lantern in the front yard, far left
    with k.at(-6.35,0,4.1,.3): k.box(.07,.62,.07,0,0,0,'paint',WHITE,.008); k.box(.30,.03,.30,0,.62,0,'paint',WHITE,.006); [k.box(.025,.30,.025,a*.115,.65,b*.115,'paint',WHITE,.004) for a in (-1,1) for b in (-1,1)]; k.box(.30,.03,.30,0,.94,0,'paint',WHITE,.006); k.shape([(-.19,0),(.19,0),(0,.17)],.36,0,.97,0,'paint',WHITE,.008); k.rod(.045,.045,.14,0,.65,0,'paint','#f4ecd6',12); k.turn([(0,0),(.014,.015),(0,.06)],0,.79,0,'glow','#ffdc8a',7,cap=False,vary=0); bulb(k,0,.82,0,2.6,.1); lamp(k,0,.85,.0,6,.04)
def fan(k):
    """a ceiling fan; its middle hangs under y 0"""
    k.rod(.07,.09,.05,0,-.05,0,'metal','#4a3018',14); k.rod(.014,.014,.16,0,-.21,0,'metal','#4a3018',8); k.turn([(.05,0),(.11,.03),(.12,.10),(.07,.14)],0,-.34,0,'metal','#4a3018',18); k.turn([(0,-.10),(.07,-.085),(.095,-.03),(.085,0)],0,-.36,0,'glow','#ffe0a6',16,cap=False,vary=0)
    for i in range(5):
        with k.at(0,-.29,0,i*2*PI/5): k.box(.05,.012,.16,0,0,.16,'metal','#6a4a22',.003); k.box(.15,.012,.52,0,.006,.48,'wood','#5a2f16',.004,rz=.16)
FANS=((-3.05,3.54,1.55),(3.25,3.54,1.55))
# ---------------------------------------------------------------- winter outside
def hedge(k,x0,x1,z0,z1,H,seed,n=1500,lights=170,holly=True):
    """a clipped hedge with round corners and lights in it"""
    r=np.random.default_rng(seed); cx,cz=(x0+x1)/2,(z0+z1)/2; a,b=(x1-x0)/2,(z1-z0)/2; p=3.2
    def skin(m,r=r):
        w=r.normal(size=(m*3,3))*V(a,H,b); w=w[w[:,1]>-H*.75][:m]; q=(abs(w[:,0]/a)**p+abs(np.maximum(w[:,1],0)/H)**p+abs(w[:,2]/b)**p)**(1/p); P=w/q[:,None]; P[:,1]=np.where(w[:,1]<0,0,P[:,1]); low=w[:,1]<0; h=r.random(m)*H*.8; g=(abs(w[:,0]/a)**p+abs(w[:,2]/b)**p)**(1/p)
        P[low]=np.stack([w[low,0]/g[low],h[low],w[low,2]/g[low]],1); N=np.stack([np.sign(P[:,0])*abs(P[:,0]/a)**(p-1)/a,np.where(low,.05,abs(P[:,1]/H)**(p-1)/H),np.sign(P[:,2])*abs(P[:,2]/b)**(p-1)/b],1); N/=np.linalg.norm(N,axis=1)[:,None]+1e-9; lump=1+.045*noise3(P*V(1,1,1),seed,2.2); return P*lump[:,None]+V(cx,0,cz),N
    P,N=skin(26*14 if k.lod==0 else 80); 
    a_=np.linspace(0,2*PI,33 if k.lod==0 else 13); h_=np.linspace(0,1,9 if k.lod==0 else 4); g=np.stack([np.stack([cx+a*.90*np.sign(np.cos(a_))*abs(np.cos(a_))**.6*(1-.0*h)*(1-h**6*.35),0*a_+H*.91*h,cz+b*.86*np.sign(np.sin(a_))*abs(np.sin(a_))**.6*(1-h**6*.35)],1) for h in h_]); g=np.concatenate([g,np.stack([cx+0*a_,0*a_+H*.92,cz+0*a_],1)[None]]); sheet(k,g,'plain','#1d2c14',round_=(cx,H*.4,cz))
    m=(n,n//3)[min(k.lod,1)]; P,N=skin(m); f=.10*r.random(len(P)); out=N*.9+r.normal(size=N.shape)*.55+V(0,.35,0); up=V(0,1,0)+r.normal(size=N.shape)*.6; s=.185*(.7+.6*r.random(len(P)))*(1,1.75)[min(k.lod,1)]
    for j in range(0,len(P),700): J=slice(j,j+700); cards(k,(P-N*(.05+f)[:,None])[J],out[J],up[J],s[J],(14,3,14),V(cx,H*.3,cz),1.,wide=.95,shade=np.clip(.42+.52*np.repeat(P[J][:,1:2]/H,9 if k.lod==0 else 6,1)+.18*r.random((len(P[J]),1)),0,1),soft=.70)
    L,M=skin(lights*2); keep=(M[:,2]>-.2)|(M[:,1]>.5); L,M=L[keep][:lights],M[keep][:lights]
    for i in range(len(L)): bulb(k,*(L[i]+M[i]*.045),.80)
    for x in np.arange(x0+.35,x1,.62): lamp(k,x,H*.55,z1+.22,3.2,.08); lamp(k,x,H+.18,cz,1.6,.08)
def green(k):
    hedge(k,-4.55,-1.0,3.72,5.02,1.36,11,3700,230); hedge(k,1.95,5.7,3.72,5.02,1.36,12,3900,230)
    hedge(k,-9.4,-6.5,-.6,.9,1.15,13,2000,0); r=np.random.default_rng(3)
    if True:
        for i in range(9): x=-6.9+.75*(i%3)+.3*r.random(); z=2.0+.8*(i//3)+.3*r.random(); m=60 if k.lod==0 else 14; w=r.normal(size=(m,3)); w[:,1]=abs(w[:,1])*.6; w/=np.linalg.norm(w,axis=1)[:,None]; cards(k,V(x,.02,z)+w*.10,w+V(0,.2,0),V(0,1,0)+r.normal(size=(m,3))*.5,.26*(1 if k.lod==0 else 1.8),(4,5,14),V(x,.0,z),.5,wide=.7)
YARD=(-15.,15.,-16.,14.6)
def lawn(k):
    s=.40 if k.lod==0 else .9; X=np.arange(YARD[0],YARD[1]+.01,s); Z=np.arange(YARD[2],YARD[3]+.01,s); g=np.stack(np.meshgrid(X,Z),-1); sheet(k,np.stack([g[...,0],0*g[...,0]+.10,g[...,1]],-1),'lawn','#ffffff',.5,0,face=(0,1,0))
def walk(k):
    for i in range(10): d=max(0,5.42+i*1.02-13); k.box(SW+.05+.04*k.r.random(),.05,.98,ST+.02*k.r.normal(),-.032-.070*d,5.42+i*1.02,'paving','#8f887c',.012,rx=.070 if d else 0,vary=.08)
def frontdoor(k):
    """the front door by itself, hanging in its hinges at x=0; it swings into the hall"""
    w=.98; h=2.16; k.door(w,h,w/2,0,.03,0,WOOD,'#54290f',(2,3),mat='wood',trim=False); wreath(k,w/2,1.42,.085,.40,ribbon=1.12,lights=26)
    with k.at(w/2,0,0,PI): k.turn([(.026,0),(.026,.006),(.010,.010),(.010,.030),(.024,.040),(.027,.052),(.018,.064),(0,.067)],-(w/2-.055),h*.46,.021,'metal',GOLD,12,rx=PI/2,near=True); k.box(.05,.16,.004,-(w/2-.055),h*.46-.09,.022,'metal',GOLD,.002,near=True)
    [k.rod(.011,.011,.11,-.004,q,.024,'metal',GOLD,8,near=True) for q in (.22,1.05,1.86)]
def maple(k):
    """the tree in the front yard with golden leaves"""
    r=k.r
    q=len(k.c); broad(k,17,8.2,2.3,(3.1,2.9),.21,(0,1),size=.62,count=1150,n=560,open_=.6)
    for i in range(q,len(k.c)):
        m,P,N,F,U,C,A=k.c[i]
        if m=='leaf': n=len(P); per=9 if k.lod==0 else 6; t=np.repeat(r.random(n//per+1),per)[:n,None]; col=np.where(t<.72,rgb('#c08a1e')*(.8+.5*t/.72),rgb('#a85a1a')); k.c[i]=('petal',P,N,F,U,np.clip(col,0,1),A)
HINGE=[]; DOORL=[]
def all_():
    home('home',lambda k:[f(k) for f in (walls,attic,eaves,porch,garland,things)],seed=5,soft=(.13,.02))
    if os.path.exists(ROOMS): LAMPS.extend(json.load(open(ROOMS))['lamps'])
    if not ONLY or 'homefan' in ONLY or 'home' in ONLY:
        for x,y,z in FANS: LAMPS.append((x,y-.55,z,34,.08)); BULBS.append([x,round(y-.42,3),z,4.6,.1])
    home('homegreen',green,seed=6); home('homelawn',lawn,seed=7,floor=False); home('homewalk',walk,(0,),seed=12,floor=False); Kit.quiet=True
    b=len(BULBS); home('homedoor',frontdoor,seed=14,lamps=((.49,1.9,1.2,24,.1),(.49,2.0,-1.3,44,.1)),floor=False,soft=(.30,.08)); DOORB=BULBS[b:]; del BULBS[b:]; HINGE.extend([DX-.49,FL,-.085]); DOORL.extend(DOORB)
    home('homefan',fan,(0,),seed=8,lamps=((0,-.62,0,34,.08),(0,-.3,.9,6,.1)),floor=False); home('homemaple',maple,(0,1,2),seed=11,lamps=()); finish()
if __name__=='__main__':
    A=sys.argv[sys.argv.index('--')+1:]; bpy.ops.wm.read_factory_settings(use_empty=True); all_(); write(A[0],textures=os.path.join(os.path.dirname(os.path.abspath(__file__)),'hometex'),more={'bulbs':BULBS,'lamps':[[round(float(v),3) for v in l] for l in LAMPS],'fans':FANS,'hinge':HINGE,'doorlights':DOORL,'chimney':[CH[0],11.4,CH[1]]}); say(len(BULBS),'bulbs',len(LAMPS),'lamps')
