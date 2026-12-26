"""Bigger parts that several buildings share."""
from kit import *
def posts(k,y,z,xs,h,style='square',mat='paint',col='#efe2c4',base=None):
    for x in xs:
        if style=='turned': k.box(.15,.42,.15,x,y,z,mat,col,.008); k.turn([(.060,0),(.072,.02),(.055,.05),(.048,.12),(.066,.35),(.060,h-1.05),(.045,h-.95),(.066,h-.90),(.066,h-.87),(.046,h-.82)],x,y+.42,z,mat,col,14); k.box(.14,.42,.14,x,y+h-.42,z,mat,col,.008)
        elif style=='log': k.tube([V(x,y-.1,z),V(x+.02,y+h*.5,z+.01),V(x,y+h,z)],[.095,.088,.080],'wood',col,10)
        else: k.box(.14,h,.14,x,y,z,mat,col,.012); k.box(.18,.05,.18,x,y,z,mat,col,.006,near=True); k.box(.18,.05,.18,x,y+h-.05,z,mat,col,.006,near=True)
def braces(k,y,z,xs,mat,col,s=.42):
    """curved brackets on both sides of posts under a beam at height y"""
    t=np.linspace(0,PI/2,6)
    for i,x in enumerate(xs):
        for e in (-1,1):
            if i==0 and e<0 or i==len(xs)-1 and e>0: continue
            o=[(e*.07,0),(e*(.07+s),0),(e*(.07+s),-.05)]+[(e*(.07+s-(s-.05)*math.sin(a)),-.05-(s-.05)*(1-math.cos(a))) for a in t[1:]]+[(e*.07,-s-.04)]; k.shape(o,.045,x,y,z,mat,col,.004)
def cornice(k,w,y,z,mat,col,each=.62,out=.30,deep=.0,dent=True):
    k.box(w+.10,.07,out*.55,0,y,z+out*.27,mat,col); k.box(w+.22,.06,out*.85,0,y+.07,z+out*.42,mat,col); k.box(w+.34,.075,out*1.15,0,y+.13,z+out*.57,mat,col,.018)
    n=max(2,round(w/each)); t=np.linspace(0,PI/2,5)
    for i in range(n+1): x=-w/2+.06+i*(w-.12)/n; k.shape([(0,0),(out*.8,0),(out*.8,-.06)]+[(out*.8*(1-math.sin(a))+.05*math.sin(a),-.06-.24*(1-math.cos(a))) for a in t[1:]]+[(0,-.36)],.075,x,y,z,mat,col,.006,ry=-PI/2,mid=True)
    if dent: m=int(w/.16); [k.box(.075,.055,.05,-w/2+.08+j*(w-.16)/m,y-.055,z+.028,mat,col,.004,near=True,vary=.02) for j in range(m+1)]
def deck(k,w,d,y,z,mat='wood',col='#a08663',each=.165,skirt=True,bare=.07):
    """planks laid from the wall outwards; z: the wall"""
    if k.lod: k.box(w,.06,d,0,y-.06,z+d/2,mat,col)
    else:
        n=round(w/each)
        for i in range(n): k.box(w/n-.010,.042,d+.03*k.r.random(),-w/2+(i+.5)*w/n,y-.042,z+d/2+.01,mat,col,.005,vary=bare)
        for x in np.linspace(-w/2+.3,w/2-.3,max(2,int(w/.55))): pass
    k.box(w,.15,.05,0,y-.20,z+d-.08,mat,col); 
    if skirt: [k.box(.14,y,.14,x,0,z+d-.12,mat,'#7a6650') for x in np.linspace(-w/2+.1,w/2-.1,max(2,round(w/1.6)))]; k.quad((-w/2,0,z+d-.2),(w/2,0,z+d-.2),(w/2,y-.05,z+d-.2),(-w/2,y-.05,z+d-.2),'dark')
def steps(k,w,x,y,z,n=2,mat='wood',col='#97805f'):
    for i in range(n): k.box(w,.045,.30,x,y-(i+1)*y/(n+1)-.045,z+.14+i*.27,mat,col,.006); k.box(w-.1,.12,.03,x,y-(i+1)*y/(n+1)-.165,z+.02+i*.27,mat,col,near=True)
    [k.box(.05,y*.55,.27*n+.05,x+e*(w/2-.04),0,z+.14*n,mat,col) for e in (-1,1)]
def gable(k,w,d,h,rise,z=0,over=.35,col='#6b5a48',kind='shingle',ends=None,x=0,each=.2):
    """a roof with its ridge front to back; w: width, eaves at h"""
    a=math.atan2(rise,w/2); run=math.hypot(w/2,rise)+over/math.cos(a)*1.
    for e in (-1,1):
        f=(k.shingles if kind=='shingle' else k.tin); ex=(w/2+over)*e; ey=h-over*math.tan(a)
        f(d+2*over,run,x+ex,ey+.04,z,a,ry=e*PI/2,col=col,**({'each':each} if kind=='shingle' else {}))
        k.box(.03,.16,d+2*over-.04,x+ex-e*.02,ey-.12,z,'paint','#e6dcc6',mid=True)
    k.box(.22,.035,d+2*over,x,h+rise+.045,z,'metal' if kind=='tin' else 'wood',col); 
    for g in (-1,1):
        for e in (-1,1): k.bar(V(x+e*(w/2+over),h-over*math.tan(a)-.09,z+g*(d/2+over-.03)),V(x,h+rise-.09,z+g*(d/2+over-.03)),.03,.17,'paint','#e6dcc6')
def ridge_x(k,w,d,h,rise,over=.4,col='#6b5a48',kind='shingle',z=0,each=.2,trim='#e6dcc6'):
    """a roof with its ridge side to side"""
    a=math.atan2(rise,d/2); run=math.hypot(d/2,rise)+over/math.cos(a)
    for e in (1,-1): (k.shingles if kind=='shingle' else k.tin)(w+2*over,run,0,h-over*math.tan(a)+.04,z+e*(d/2+over),a,ry=0 if e>0 else PI,col=col,**({'each':each} if kind=='shingle' else {})); k.box(w+2*over-.04,.16,.03,0,h-over*math.tan(a)-.12,z+e*(d/2+over-.02),'paint',trim,mid=True)
    k.box(w+2*over,.035,.22,0,h+rise+.045,z,'metal' if kind=='tin' else 'wood',col)
    for g in (-1,1):
        for e in (-1,1): k.bar(V(g*(w/2+over-.03),h-over*math.tan(a)-.09,z+e*(d/2+over)),V(g*(w/2+over-.03),h+rise-.09,z),.03,.17,'paint',trim)
def lantern(k,x,y,z,arm=.35,ry=0):
    with k.at(x,y,z,ry): k.tube([V(0,0,0),V(0,.10,arm*.5),V(0,.08,arm)],.008,'metal','#2b2b2d',6); k.turn([(.055,0),(.060,.015),(.050,.03),(.045,.05)],0,-.24,arm,'metal','#2f2f31',12); k.turn([(.042,.05),(.060,.10),(.052,.17),(.036,.20)],0,-.24,arm,'glow','#ffcf88',12,cap=False); k.turn([(.038,.20),(.062,.21),(.030,.26),(.012,.30),(0,.305)],0,-.24,arm,'metal','#2f2f31',12)
def chimney(k,x,y,z,h,w=.62,d=.62,col='#a4604a',mat='brick',pots=1): k.box(w,h,d,x,y,z,mat,col,.01); k.box(w+.12,.10,d+.12,x,y+h-.22,z,mat,col,.01); k.box(w+.08,.07,d+.08,x,y+h,z,'concrete','#b9b2a4',.015); [k.turn([(.09,0),(.11,.03),(.10,.26),(.12,.28),(.11,.31),(.08,.31)],x+(i-(pots-1)/2)*.28,y+h+.07,z,'plaster','#b0694a',12) for i in range(pots)]
def sack(k,x,y,z,a=0,col='#c9b48c',s=1.,lie=False):
    with k.at(x,y,z,a,rx=PI/2*.96 if lie else 0,k=s): k.turn([(.10,0),(.19,.03),(.22,.12),(.22,.30),(.19,.42),(.10,.50),(.045,.535),(.040,.56),(.075,.62),(.055,.625)],0,-.0,0,'cloth',col,14)
def curtain_wall_dummy(): pass
