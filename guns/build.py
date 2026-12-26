"""The pistol "Nightjar", the carbine "Goshawk" (own designs, no real make) and the things on the shooting range.
Everything is written in the frame of the hand: x = her left, y = up, z = forward, in millimetres, origin = middle of the grip."""
import bpy,sys,os,math,numpy as np
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,os.path.join(HERE,'..','car')); import scene
from geo import *; from scene import MATS,obj,studio,shoot
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(); S=bpy.context.scene
MATS.update({'slide':((.040,.043,.050),.92,.34,0,1,0),'poly':((.020,.021,.023),0,.58,0,1,0),'polyrib':((.013,.013,.014),0,.80,0,1,0),'bronze':((.56,.31,.11),1,.28,0,1,0),'dark':((.006,.006,.007),.2,.7,0,1,0),'steelg':((.20,.205,.215),1,.30,0,1,0),
 'shell':((.034,.038,.036),.55,.42,0,1,0),'furn':((.072,.080,.066),0,.55,0,1,0),'furnd':((.040,.045,.037),0,.70,0,1,0),'dotw':((.95,.95,.90),0,.5,0,1,.5),'dotg':((.10,1,.35),0,.4,0,1,.9),'lensr':((.25,.08,.10),.2,.04,0,.28,0),'brass':((.78,.52,.17),1,.25,0,1,0),'copper':((.70,.32,.16),1,.30,0,1,0),
 'white':((.80,.80,.77),0,.45,0,1,0),'orange':((.90,.20,.02),0,.5,0,1,0),'wood':((.33,.20,.10),0,.72,0,1,0),'woodd':((.20,.115,.055),0,.8,0,1,0),'bottle':((.035,.20,.06),0,.05,.3,.62,0),'bottleb':((.24,.085,.018),0,.05,.3,.66,0),'canr':((.55,.02,.025),.75,.28,.4,1,0),'canb':((.02,.12,.46),.75,.28,.4,1,0),'tin':((.62,.63,.65),1,.28,0,1,0),'straw':((.52,.38,.15),0,.95,0,1,0),'twine':((.10,.07,.04),0,.9,0,1,0),
 'olive':((.085,.10,.045),.1,.60,0,1,0),'olived':((.05,.06,.028),.1,.7,0,1,0),'medg':((.03,.33,.14),0,.45,0,1,0),'vest':((.05,.10,.22),0,.75,0,1,0)})
scene.tex=None
def B(p): p=np.asarray(p,float); return np.stack([p[...,0],-p[...,2],p[...,1]],-1)*.001
def slab(pts,x0,x1,m,bev=1.2):
    """side outline (z, y) pushed from x0 to x1"""
    q=prism([(-z,y) for z,y in pts],(1,2,0),x0,x1,m,bev); q.P=[p*.001 for p in q.P]; return q
def plan(pts,y0,y1,m,bev=1.0):
    q=prism([(x,-z) for x,z in pts],(0,1,2),y0,y1,m,bev); q.P=[p*.001 for p in q.P]; return q
def bx(c,s,m,r=1.0,seg=2,tilt=0):
    q=box((0,0,0),(s[0],s[2],s[1]),m,r,seg); A=np.array(q.P)
    if tilt: A=A@rx(-math.radians(tilt)).T
    q.P=[p*.001 for p in A+np.array([c[0],-c[2],c[1]])]; return q
def turn(prof,n,m,at=(0,0),flat=None):
    """(radius, z) turned round the barrel axis at height at[1]"""
    q=revolve([(r,-z) for r,z in prof],n,m,'y'); A=np.array(q.P); 
    if flat: A=flat(A)
    q.P=[p*.001 for p in A+np.array([at[0],0,at[1]])]; return q
def up(prof,n,m,at=(0,0,0)):
    """(radius, y) turned round an upright axis"""
    q=revolve([(r,h) for r,h in prof],n,m,'z'); q.P=[p*.001 for p in np.array(q.P)+np.array([at[0],-at[2],at[1]])]; return q
def out(q):
    """faces outward, whatever way round they were written"""
    return q
def join(*a):
    r=Mesh(); [r.merge(q) for q in a]; return r
rake=lambda y,deg=17: y*math.tan(math.radians(deg))
made=[]
def part(name,*a,angle=30): o=obj(name,join(*a),angle=angle); made.append(o); return o
def arc(cz,cy,r,a0,a1,n): return [(cz+r*math.cos(math.radians(a)),cy+r*math.sin(math.radians(a))) for a in np.linspace(a0,a1,n)]
# ---------------------------------------------------------------- Nightjar, the pistol. Bore 52 above the grip.
def pistol():
    slide=slab([(-40,43),(138,43),(141,47),(141,57),(133,67),(-36,67),(-41,60)],-12.6,12.6,'slide',2.2)
    ribs=[]
    for i in range(7):
        for s in (-1,1): ribs.append(bx((s*12.5,55,-34+i*4.1),(1.5,19,1.9),'slide',.4,1,tilt=-12))
    for i in range(4):
        for s in (-1,1): ribs.append(bx((s*12.5,54,112+i*4.1),(1.5,15,1.9),'slide',.4,1,tilt=-12))
    groove=[bx((s*11.2,65.6,45),(1.6,1.6,150),'dark',.4,1) for s in (-1,1)]                                   # two thin lines along the top
    rear=join(slab([(-37,67),(-22,67),(-24,73.5),(-35,73.5)],-10,-2.1,'dark',.6),slab([(-37,67),(-22,67),(-24,73.5),(-35,73.5)],2.1,10,'dark',.6),slab([(-37,67),(-22,67),(-23,69),(-36,69)],-3,3,'dark',.2),bx((-5.6,70.6,-37.1),(2.0,2.0,.8),'dotw',.3,1),bx((5.6,70.6,-37.1),(2.0,2.0,.8),'dotw',.3,1))
    front=join(slab([(122,67),(133,67),(131,73.4),(125,73.4)],-1.7,1.7,'dark',.4),bx((0,71.2,124.0),(1.9,1.9,1.4),'dotg',.3,1))
    window=join(bx((-7.2,61.2,38),(12.2,12.4,33),'bronze',2.0,2),bx((-12.4,57.5,38),(.9,15,35),'dark',.3,1))
    part('nightjar_slide',slide,*ribs,*groove,rear,front,window)
    barrel=turn([(4.4,60),(4.4,143.5),(5.2,144.4),(6.6,144.0),(7.0,142.5),(7.0,60)],20,'bronze',(0,52)); hole=turn([(0,120),(4.6,120),(4.6,144)],16,'dark',(0,52)); rod=turn([(0,141.6),(3.2,141.6),(3.6,140.5),(3.6,120)],12,'steelg',(0,41.2))
    y=lambda v:rake(v); top=36
    grip=[(-39,43.5),(-46.5,42),(-47,37.5),(-36,31.5),(-26.5,20),(-25.0+y(6),6),(-25.5+y(-20),-20),(-24+y(-46),-46),(-26+y(-63),-63),(22.5+y(-63),-63),(22+y(-46),-46),(23.5+y(-20),-20),(22.5+y(4),4),(20.5+y(17),17),(25+y(24),26),(31,33),(31,43.5)]
    frame=slab(grip,-14.2,14.2,'poly',4.2); dust=slab([(-38,32.5),(24,30.5),(74,30),(120,31.5),(127,36),(127,43.6),(-38,43.6)],-12.0,12.0,'poly',2.0)
    slots=[bx((0,30.6,88+i*9),(18,2.2,4.2),'dark',.5,1) for i in range(4)]
    g=[(27,31),(26,16),(27.5,7),(33,1.0),(44,-2.4),(58,-1.5),(66,3.5),(70,12),(71.5,24),(76,31)]; path=crom([(0,h,z) for z,h in g],5); guard=tube(B(path),.0034,10,'poly',sq=(1.5,.86))
    panel=[]
    for s in (-1,1):
        q=[(-17+y(12),12),(-19+y(-18),-18),(-18+y(-50),-50),(15+y(-50),-50),(17+y(-18),-18),(16+y(10),10)]; panel.append(slab(q,s*14.0-.8,s*14.0+.8,'polyrib',.6))
        for i in range(12): h=8-i*5.0; panel.append(bx((s*14.7,h,-1+y(h)),(1.3,2.2,29),'polyrib',.5,1))
    for i in range(9): h=-4-i*6.0; panel.append(bx((0,h,23.2+y(h)),(20,2.4,2.2),'polyrib',.7,1)); panel.append(bx((0,h+2,-25.2+y(h)),(18,2.4,2.0),'polyrib',.7,1))
    pins=[bx((s*13.2,38,z),(1.6,3.4,3.4),'steelg',1.5,2) for s in (-1,1) for z in (2,34)]; catch=join(bx((13.0,39.6,20),(2.4,4.6,26),'steelg',1.0,2),bx((14.6,20.5,15.5),(2.6,6,7),'steelg',1.2,2)); well=slab([(-27+y(-62),-62),(24+y(-62),-62),(25.5+y(-68),-68.5),(-29+y(-68),-68.5)],-15.6,15.6,'poly',1.6)
    part('nightjar_body',frame,dust,*slots,guard,*panel,*pins,catch,well,barrel,hole,rod)
    trig=slab([(33.5,31),(41,31),(42.4,24),(41.6,16),(38.8,9),(35.6,8.4),(37.2,15),(37.0,23)],-3.3,3.3,'bronze',.9); part('nightjar_trigger',trig)
    m=[(-19+y(26),26),(18+y(26),26),(17+y(-66),-66),(-20+y(-66),-66)]; body=slab(m,-9.6,9.6,'steelg',1.4); base=slab([(-27+y(-67),-67),(24+y(-67),-67),(27+y(-76),-74),(22+y(-79),-78),(-26+y(-79),-78)],-14.6,14.6,'poly',1.8); line=bx((0,-72.5,1.5+y(-72)),(29.8,2.0,30),'bronze',.4,1); top=turn([(0,17),(2.8,14),(4.4,9),(4.5,-12)],12,'brass',(0,29.0+0)); top.P=[p+np.array([0,-rake(29)*.001,0]) for p in top.P]
    part('nightjar_mag',body,base,line,top)
# ---------------------------------------------------------------- Goshawk, the carbine. Bore 86 above the grip.
def carbine():
    H=86; y=lambda v:rake(v,20)
    upper=slab([(-86,72),(104,72),(104,101),(96,104.5),(-80,104.5),(-90,98),(-90,76)],-15.5,15.5,'shell',3.2)
    lower=slab([(-88,73),(-88,58),(-74,47),(-30,43),(22,39),(52,38),(56,31),(57,16),(112,14),(114,38),(108,60),(104,73)],-13.2,13.2,'shell',2.2)
    rail=[bx((0,107,-72+i*10),(20.5,5.4,5.4),'shell',.8,1) for i in range(40)]+[bx((0,105.4,122),(15,3.4,396),'shell',.8,1)]
    port=join(bx((-15.6,87,44),(1.2,16,48),'dark',.5,1),bx((-15.9,96.5,44),(1.8,2.6,52),'shell',.6,1),bx((-16.4,78.0,44),(2.6,3.0,50),'shell',.8,1)); defl=slab([(8,80),(18,80),(18,97),(12,94)],-20,-14.5,'shell',1.0)
    g=[(10,41),(11,24),(14,15),(21,9.5),(34,7),(48,9),(56,16)]; guard=tube(B(crom([(0,h,z) for z,h in g],5)),.0034,10,'shell',sq=(1.5,.86))
    grip=slab([(-34,46),(-31,38),(-25+y(14),14),(-24.5+y(-16),-16),(-25+y(-44),-44),(-29+y(-64),-64),(20+y(-66),-66),(19+y(-44),-44),(21+y(-14),-14),(20+y(8),8),(18+y(20),22),(20,44)],-14.6,14.6,'furn',4.4); ribs=[bx((s*14.6,4-i*6.0,-2+y(4-i*6.0)),(1.6,2.4,28),'furnd',.6,1) for i in range(10) for s in (-1,1)]+[bx((0,-4-i*7.0,20.6+y(-4-i*7.0)),(20,2.8,2.4),'furnd',.8,1) for i in range(8)]
    # stock: a tube with a skeleton shoulder piece
    tubeb=turn([(0,-222),(12.6,-222),(14.2,-219),(14.2,-88),(17,-88),(17,-84),(0,-84)],20,'shell',(0,H)); st=slab([(-126,103),(-120,97),(-120,72),(-128,66),(-206,44),(-218,36),(-228,-24),(-250,-24),(-252,102),(-246,106),(-132,106)],-15.5,15.5,'furn',4.2); cut=[slab([(-150,64),(-204,48),(-222,46),(-226,64)],s*14.4-1.6,s*14.4+1.6,'furnd',1) for s in (-1,1)]; pad=slab([(-251,104),(-251,-26),(-262,-23),(-265,40),(-262,101)],-16.5,16.5,'polyrib',3.0); cheek=bx((0,107,-180),(25,7,92),'furnd',3,3); sling=join(bx((16.4,70,-196),(3,13,20),'steelg',1.4,2))
    # handguard: eight sided, with windows
    oct_=lambda R:lambda A:A
    def eight(r,z0,z1,m,bev=2):
        q=revolve([(r-bev,-z0),(r,-z0-bev),(r,-z1+bev),(r-bev,-z1)],8,m,'y'); A=np.array(q.P)@ry(0).T; c,s=math.cos(math.pi/8),math.sin(math.pi/8); A=np.stack([A[:,0]*c-A[:,2]*s,A[:,1],A[:,0]*s+A[:,2]*c],1); A[:,0]*=.86; q.P=[p*.001 for p in A+np.array([0,0,H-1])]; return q
    hg=eight(25,104,338,'furn'); caps=join(eight(26.2,100,110,'shell',1),eight(26.0,330,340,'shell',1)); wins=[turn([(0,336),(21.5,336),(21.5,330)],16,'dark',(0,H-1))]
    for i in range(5):
        z=134+i*42
        for s in (-1,1): wins.append(bx((s*20.2,H-1,z),(1.8,9,27),'dark',.8,1)); a=math.radians(45); w=bx((0,0,0),(1.8,8,27),'dark',.8,1); A=np.array(w.P)@ry(-s*a if False else 0).T; R=ry(s*math.radians(-47)); A=np.array(w.P)@R.T; w.P=[p for p in A+np.array([s*.0150,-z*.001,(H-1)*.001-.0170])]; wins.append(w)
    # a grip under the barrel for the other hand, so that nothing stands in the way of the sights
    fore=slab([(172,64),(181,56),(183,30),(182,-14),(185,-22),(211,-22),(213,-14),(211,30),(213,56),(222,64)],-13.2,13.2,'furn',4.2); fores=[bx((s*13.2,24-i*6.0,197),(1.5,2.4,20),'furnd',.6,1) for i in range(7) for s in (-1,1)]+[bx((0,61.5,197),(23,5,58),'shell',1.4,2)]
    stripe=[bx((s*20.6,H+9.5,221),(1.4,2.0,190),'bronze',.4,1) for s in (-1,1)]
    barrel=turn([(9.2,330),(9.2,352),(7.8,354),(7.8,398),(10.6,399),(11.2,401),(11.2,440),(10.2,443),(5.0,443),(4.6,441),(4.6,400)],24,'steelg',(0,H)); hole=turn([(0,405),(4.7,405),(4.7,442)],14,'dark',(0,H)); vents=[bx((s*10.8,H+2,z),(2.0,6,7),'dark',.6,1) for s in (-1,1) for z in (410,421,432)]+[bx((0,H+10.8,z),(6,2.0,7),'dark',.6,1) for z in (410,421,432)]; band=turn([(9.4,352),(9.9,353),(9.9,357),(9.4,358)],20,'bronze',(0,H))
    # red-dot sight
    foot=slab([(8,109),(66,109),(62,117),(12,117)],-13,13,'dark',1.4); hood=[slab([(10,116),(62,116),(66,150),(60,157),(16,157),(12,150)],s*16.2-1.7,s*16.2+1.7,'shell',1.2) for s in (-1,1)]+[slab([(16,154),(60,154),(60,158.5),(16,158.5)],-17,17,'shell',1.4)]; knob=turn([(0,0),(0,0)],3,'dark'); dial=bx((-20.2,132,36),(6,13,13),'shell',4.5,3); glass=join(bx((0,136,60),(29,35,1.2),'lensr',.3,1),bx((0,136,18),(29,35,1.2),'lensr',.3,1))
    ch=join(bx((0,101,-88),(34,6.4,11),'shell',2,2),bx((15,101,-91),(8,8,14),'shell',2,2)); pins=[bx((s*13.6,h,z),(1.4,5,5),'steelg',2.2,2) for s in (-1,1) for h,z in ((55,-46),(52,2),(56,98))]; sel=join(bx((14.6,55,-20),(3,7,22),'steelg',1.4,2),bx((-14.2,46,54),(2.6,8,10),'steelg',1.4,2)); mw=slab([(54,18),(115,16),(117,9),(52,11)],-14.6,14.6,'shell',1.4)
    part('goshawk_body',upper,lower,*rail,port,defl,guard,grip,*ribs,tubeb,st,*cut,pad,cheek,sling,hg,caps,fore,*fores,*wins,*stripe,barrel,hole,*vents,band,foot,*hood,dial,ch,*pins,*sel_(sel),mw); part('goshawk_glass',glass)
    part('goshawk_bolt',bx((-16.1,87,44),(1.6,13.5,45),'bronze',.8,2),bx((-21.5,90,64),(11,6,6),'steelg',2,2))
    part('goshawk_trigger',slab([(27,40),(34.5,40),(35.6,32),(34.6,24),(31.6,17.5),(28.4,17.2),(30.4,24),(30.6,32)],-3.4,3.4,'bronze',.9))
    c=lambda t:(84+34*t*t*1.0,30-150*t); L=[];R=[]
    for t in np.linspace(0,1,9): z,h=c(t); a=math.atan2(68*t,150); n=(math.cos(a),math.sin(a)); L.append((z-24*n[0],h-24*n[1])); R.append((z+24*n[0],h+24*n[1]))
    mag=slab(L+R[::-1],-10.6,10.6,'furnd',1.8); rib=[]
    for i in range(1,8):
        t=i/8.6; z,h=c(t); a=math.degrees(math.atan2(68*t,150)); rib+= [bx((s*10.8,h,z),(1.4,3.2,38),'furn',.6,1,tilt=a) for s in (-1,1)]
    z,h=c(1.0); base=bx((0,h,z),(25,9,54),'shell',2.2,2,tilt=24.4); br=bx((0,31,86),(7,6,32),'brass',2.8,3); part('goshawk_mag',mag,*rib,base,br)
# ---------------------------------------------------------------- Lanner, the long rifle with a scope. Bore 86 above the grip, the grip itself is that of the carbine.
def longrifle():
    H=86; y=lambda v:rake(v,20); hexa=lambda z0,z1,yy,s: [bx((s*20.4,yy,z),(1.6,8,24),'dark',.8,1) for z in range(z0,z1,34)]
    upper=slab([(-94,68),(104,68),(104,101),(96,104.5),(-86,104.5),(-94,99)],-14.5,14.5,'shell',3.4); lower=slab([(-92,72),(-92,56),(-74,46),(-30,42),(22,38.5),(52,38),(55,33),(56,22),(112,20),(114,42),(122,50),(122,72)],-13.6,13.6,'furn',2.4)
    fore=slab([(100,52),(118,49),(318,53),(330,61),(330,80),(322,86),(100,86)],-20,20,'furn',5.5); slots=hexa(142,300,69,1)+hexa(142,300,69,-1)+[bx((0,50.8,z),(9,2.4,24),'dark',.8,1) for z in range(252,310,34)]; line=[bx((s*19.9,82.0,216),(1.4,1.8,196),'bronze',.4,1) for s in (-1,1)]
    rail=[bx((0,107,-78+i*10),(20.5,5,5.2),'shell',.8,1) for i in range(18)]+[bx((0,105.2,7),(15,3.4,178),'shell',.8,1)]; port=join(bx((-14.4,89,42),(1.4,17,74),'dark',.6,1),bx((-15.0,79.0,42),(1.8,2.4,78),'shell',.6,1))
    g=[(10,41),(11,24),(14,15),(21,9.5),(34,7),(48,9),(56,16)]; guard=tube(B(crom([(0,h,z) for z,h in g],5)),.0034,10,'shell',sq=(1.5,.86))
    grip=slab([(-34,46),(-31,38),(-25+y(14),14),(-24.5+y(-16),-16),(-25+y(-44),-44),(-29+y(-64),-64),(20+y(-66),-66),(19+y(-44),-44),(21+y(-14),-14),(20+y(8),8),(18+y(20),22),(20,44)],-14.6,14.6,'furnd',4.4); ribs=[bx((s*14.6,4-i*6.0,-2+y(4-i*6.0)),(1.6,2.4,28),'poly',.6,1) for i in range(10) for s in (-1,1)]+[bx((0,-4-i*7.0,20.6+y(-4-i*7.0)),(20,2.8,2.4),'poly',.8,1) for i in range(8)]
    # stock: a beam with a hole through it, a cheek rest on two posts and a plate for the shoulder
    beam=slab([(-88,70),(-104,60),(-128,56),(-206,34),(-222,20),(-232,-26),(-252,-26),(-254,90),(-246,95),(-216,95),(-206,86),(-196,72),(-140,76),(-124,82),(-88,86)],-13.8,13.8,'furn',4.4); web=[slab([(-140,66),(-196,50),(-216,44),(-222,74),(-206,66),(-160,68)],s*13.0-1.6,s*13.0+1.6,'furnd',1) for s in (-1,1)]
    pad=slab([(-253,96),(-253,-29),(-264,-25),(-267,36),(-264,92)],-16.0,16.0,'polyrib',3.2); plate=bx((0,34,-249),(30,118,4),'steelg',1.2,1); cheek=bx((0,104,-168),(27,17,88),'furnd',6.5,4); post=[bx((0,86,z),(9,26,9),'steelg',3,2) for z in (-198,-140)]+[turn([(0,-6),(7,-6),(7,6),(0,6)],14,'steelg',(0,0))]; post=post[:2]; wheel=[bx((15.2,72,-230),(3,14,14),'steelg',5,2)]
    # barrel with grooves, brake with side openings
    barrel=turn([(0,96),(15.5,96),(15.5,150),(12.6,176),(10.6,330),(9.6,690),(0,690)],26,'steelg',(0,H)); flute=[]
    for i in range(6):
        a=i/6*2*math.pi+.26; flute.append(bx((9.9*math.cos(a),H+9.9*math.sin(a),510),(2.6,2.6,300),'dark',1.0,1))
    brake=turn([(10.2,684),(12.4,686),(12.4,694),(14.6,698),(14.6,762),(13.2,766),(6.4,766),(5.4,762),(5.4,700)],24,'slide',(0,H)); hole=turn([(0,720),(5.5,720),(5.5,765)],14,'dark',(0,H)); vents=[bx((s*12.6,H,z),(6,13,8),'dark',1.2,1) for s in (-1,1) for z in (712,730,748)]+[bx((0,H+14.0,z),(5,2.2,6),'dark',.6,1) for z in (721,739)]; ring=turn([(12.6,687),(13.2,688),(13.2,692),(12.6,693)],22,'bronze',(0,H))
    # legs, folded forward under the barrel
    legs=[bx((0,47.5,306),(30,10,26),'shell',3,2),bx((0,41,306),(40,9,14),'steelg',3,2)]
    for s in (-1,1): legs+=[tube(B([(s*17,40,312),(s*18,44,380),(s*18.5,47,452)]),.0056,10,'dark'),tube(B([(s*18.5,47,440),(s*19,50,520)]),.0040,10,'steelg'),bx((s*19,50.5,526),(12,12,16),'polyrib',4.5,3)]
    # the scope
    Y=139; C=(0,Y); tubes=turn([(0,-72),(15,-72),(15,150),(0,150)],30,'slide',C); eye=turn([(15,-60),(17,-64),(21,-72),(21.6,-78),(21.6,-104),(20.6,-108),(18.4,-108),(18.0,-100)],34,'slide',C); knurl=turn([(21.7,-78),(22.8,-79),(22.8,-90),(21.7,-91)],34,'polyrib',C); bell=turn([(15,142),(17,148),(27.5,176),(29,182),(29,216),(28,220),(25.6,220),(25.2,212)],36,'slide',C); lip=turn([(29,204),(29.6,205),(29.6,208),(29,209)],36,'bronze',C)
    lens=[turn([(0,-103.5),(10,-103),(18.2,-101.5)],30,'lensb',C),turn([(0,216.0),(14,215),(25.4,212)],34,'lensb',C)]; turret=[up([(0,Y+12),(15,Y+12),(15,Y+18),(11.4,Y+19),(11.4,Y+33),(10.4,Y+35),(0,Y+35)],26,'slide',(0,0,34)),bx((-20,Y,34),(18,21,21),'slide',9.6,4),bx((18,Y,34),(14,19,19),'slide',8.8,4),bx((0,Y+36,34),(1.6,1.2,14),'white',.3,1)]
    mounts=[]
    for z in (-28,96): mounts+=[bx((0,116,z),(24,15,24),'shell',2.5,2),turn([(15.2,z-11),(18.6,z-10),(18.6,z+10),(15.2,z+11)],28,'shell',C)]+[bx((s*18.0,Y,z+o),(5.5,9,6),'shell',1.5,2) for s in (-1,1) for o in (-6,6)]
    pins=[bx((s*13.9,h,z),(1.4,5,5),'steelg',2.2,2) for s in (-1,1) for h,z in ((56,-52),(52,6),(58,100))]; well=slab([(53,24),(116,22),(118,13),(51,15)],-14.8,14.8,'shell',1.6); catch=bx((0,14,49),(12,9,5),'steelg',1.6,2)
    part('lanner_body',upper,lower,fore,*slots,*line,*rail,port,guard,grip,*ribs,beam,*web,pad,plate,cheek,*post,*wheel,barrel,*flute,brake,hole,*vents,ring,*legs,tubes,eye,knurl,bell,lip,*lens,*turret,*mounts,*pins,well,catch)
    # the bolt: what shows in the opening, the shroud at the back and the handle with its ball
    part('lanner_bolt',bx((-13.6,88,42),(2.4,13,70),'tin',1.2,2),turn([(0,-116),(7,-116),(10.4,-113),(11.4,-108),(11.4,-92),(0,-92)],24,'slide',(0,H)),turn([(0,-119),(3.4,-119),(3.4,-115),(0,-115)],12,'red',(0,H)),tube(B(crom([(-10,H-2,-44),(-24,H-6,-45),(-42,H-15,-50),(-52,H-20,-54)],5)),.0046,12,'tin'),turn([(0,-66),(5,-65.4),(8.8,-61),(9.8,-55),(8.6,-49),(5,-45),(0,-44)],22,'polyrib',(-55,H-22)))
    part('lanner_trigger',slab([(27,40),(34.5,40),(35.6,32),(34.6,24),(31.6,17.5),(28.4,17.2),(30.4,24),(30.6,32)],-3.4,3.4,'bronze',.9))
    m=slab([(60,38),(108,38),(110,-34),(62,-34)],-10.4,10.4,'furnd',2.0); base=slab([(59,-33),(112,-33),(113,-41),(58,-41)],-12.4,12.4,'polyrib',2.2); r=[bx((s*10.5,h,85),(1.4,3,38),'poly',.6,1) for h in (-8,-17,-26) for s in (-1,1)]; top=turn([(0,106),(1.8,104),(3.6,92),(5.6,86),(5.8,62),(0,62)],14,'brass',(0,40)); part('lanner_mag',m,base,*r,top)
MATS['lensb']=((.012,.035,.075),.35,.05,1,1,0)
def sel_(q): return [q]
# ---------------------------------------------------------------- the range, and what lies about in the other game
def things():
    part('casing',turn([(0,-9.5),(4.2,-9.5),(4.9,-9.0),(4.9,-8.0),(4.3,-7.4),(4.8,-6.8),(4.8,9.5),(4.1,9.5),(4.1,-5),(0,-5)],10,'brass'))
    disc=turn([(0,6),(143,6),(150,3),(150,-3),(143,-6),(0,-6)],40,'white'); ring=turn([(100,6.6),(104,7),(124,7),(128,6.6)],40,'orange'); dot=turn([(0,7),(34,7),(38,6.4)],28,'orange'); lug=bx((0,158,0),(34,34,10),'steelg',3,2); part('plate',disc,ring,dot,lug)
    part('stand',bx((0,700,0),(40,1400,40),'steelg',3,1),bx((0,20,0),(620,40,60),'steelg',4,1),bx((0,20,120),(60,40,420),'steelg',4,1),bx((0,1400,55),(56,56,150),'steelg',4,1),bx((0,1380,118),(90,10,14),'dark',2,1))
    pop=arc(0,0,1,0,1,2); o=[]; r=105
    for a in np.linspace(-58,238,22): o.append((math.cos(math.radians(a))*r,610+math.sin(math.radians(a))*r))
    o+=[(-95,300),(-70,0),(70,0),(95,300)]; q=prism([(x,h) for x,h in o],(0,2,1),-6,6,'white',1.2); q.P=[p*.001 for p in q.P]; dots=turn([(0,7.2),(52,7.2),(56,6)],28,'orange',(0,610)); part('popper',q,dots); part('popper_foot',bx((0,-14,20),(260,28,240),'steelg',4,1),bx((-88,14,0),(12,40,44),'steelg',3,1),bx((88,14,0),(12,40,44),'steelg',3,1))
    b=[(0,0),(29,0),(32,3),(32,118),(30,138),(20,160),(13.5,176),(12.6,212),(14.4,213),(14.4,222),(12.4,223),(9.5,222),(9.5,176),(16,158),(27,136),(28.6,8),(0,6)]
    part('bottle',up(b,24,'bottle')); part('bottleb',up(b,24,'bottleb'))
    for n,m in (('canr','canr'),('canb','canb')): part(n,up([(24,0),(27,1.5),(33,9),(33,108),(28,119),(26.6,122),(25.6,122),(25.6,119),(0,118)],28,m),up([(33.1,34),(33.4,35),(33.4,72),(33.1,73)],28,'white'),up([(26.7,121),(27.2,122.6),(25.2,122.8),(25.0,118.5),(0,118.6)],28,'tin'),up([(0,2),(20,2),(25,0),(27.2,1.4)],24,'tin'))
    pl=[bx((0,790,-150+i*98),(2400,34,92),'wood' if i%2 else 'woodd',4,1) for i in range(4)]; legs=[]
    for s in (-1,1): legs+=[bx((s*980,385,-120),(80,776,60),'woodd',5,1),bx((s*980,385,120),(80,776,60),'woodd',5,1),bx((s*980,740,0),(60,70,330),'wood',5,1),bx((s*980,180,0),(50,60,300),'wood',5,1)]
    part('bench',*pl,*legs,bx((0,700,0),(1960,70,34),'wood',4,1))
    face=turn([(0,30),(596,30),(610,22),(610,-34),(596,-44),(0,-44)],48,'straw',(0,1200)); edge=turn([(598,-38),(622,-30),(622,20),(598,30)],48,'twine',(0,1200)); lg=[]
    for s in (-1,1): q=bx((0,0,0),(56,1960,44),'wood',5,1); A=np.array(q.P)@ry(math.radians(-s*13)).T; q.P=[p for p in A+np.array([s*.36,.070,.90])]; lg.append(q)
    q=bx((0,0,0),(56,1900,44),'wood',5,1); A=np.array(q.P)@rx(math.radians(-22)).T; q.P=[p for p in A+np.array([0,.40,.86])]; part('board',face,edge,*lg,q,bx((0,560,-70),(700,60,44),'wood',5,1))
    rnd=np.random.default_rng(4); q=box((0,0,0),(1000,480,430),'straw',60,4); A=np.array(q.P); A+=rnd.normal(0,3.2,A.shape); q.P=[p*.001 for p in A+np.array([0,0,215])]; tw=[]
    for x in (-250,250): c=[(x,0,430.5),(x,-241,400),(x,-242,30),(x,0,-1),(x,242,30),(x,241,400),(x,0,430.5)]; tw.append(tube(np.array(crom(c,4))*.001,.004,6,'twine'))
    part('bale',q,*tw)
    # a supply box with a lid, a first-aid case and a vest
    rib=[bx((x,105,s*172),(26,196,10),'olived',2,1) for x in (-260,0,260) for s in (-1,1)]; part('crate',bx((0,105,0),(720,210,340),'olive',8,2),*rib,*[bx((s*364,130,0),(12,30,150),'olived',5,2) for s in (-1,1)],*[bx((x,196,174),(40,46,12),'steelg',3,1) for x in (-170,170)])
    lid=join(bx((0,30,170),(736,60,356),'olive',8,2),bx((0,62,170),(560,6,200),'olived',2,1),bx((0,66,170),(250,4,34),'bronze',1,1)); part('crate_lid',lid)
    part('medkit',bx((0,75,0),(300,150,130),'medg',16,3),bx((0,75,66),(104,34,4),'white',1,1),bx((0,75,66.4),(34,104,4),'white',1,1),bx((0,151,0),(304,5,134),'white',1,1),tube(B(crom([(-50,148,0),(-46,178,0),(0,186,0),(46,178,0),(50,148,0)],5)),.007,8,'dark'))
def gear():
    # Talon, the knife: the blade goes up out of the fist, the edge looks forward
    hand=slab([(-13,-60),(-15,-40),(-12,-14),(-14,12),(-12,46),(12,46),(15,30),(11,14),(14,-4),(10,-24),(13,-44),(9,-60)],-8.6,8.6,'poly',5); ribs=[bx((s*8.4,-46+i*11,0),(1.6,3.2,18),'polyrib',.6,1) for i in range(8) for s in (-1,1)]
    guard=slab([(-24,46),(27,46),(31,51),(26,55),(-22,55),(-26,50)],-8,8,'dark',2); pom=slab([(-13,-60),(9,-60),(7,-70),(-9,-72)],-7,7,'steelg',2.5)
    blade=slab([(-11,54),(13,54),(17,82),(17,118),(12,150),(-1,182),(-10,196),(-12,160),(-12,90)],-1.9,1.9,'steelg',.5); edge=slab([(12,58),(19.5,82),(19.5,119),(14,152),(0,185),(-10,198.5),(8,146),(12,118),(12,82)],-.7,.7,'tin',.2); full=slab([(-6,60),(0,60),(0,140),(-5,152)],-2.3,2.3,'dark',.3)
    part('talon_body',hand,*ribs,guard,pom,blade,edge,full)
    # a claymore: stands on two pairs of legs, the bulging side looks away from you
    f=[(108*math.sin(a),26-150*(1-math.cos(a))) for a in np.linspace(-.80,.80,15)]; k=1/math.sin(.80); f=[(x*k,z) for x,z in f]; bk=[(x*.97,z-32) for x,z in f][::-1]; m=[plan(f+bk,68,158,'olive',4),plan([(x*1.02,z+1.5) for x,z in f]+[(x*1.02,z-6) for x,z in f][::-1],62,70,'olived',1.5),plan([(x*1.02,z+1.5) for x,z in f]+[(x*1.02,z-6) for x,z in f][::-1],156,163,'olived',1.5)]
    for s in (-1,1):
        for t in (-1,1): m.append(tube(B([(s*62,72,-16),(s*(62+t*16),34,-14+t*20),(s*(62+t*24),0,-12+t*34)]),.0030,8,'dark'))
        m.append(up([(0,163),(9,163),(9,176),(6,178),(6,186),(0,186)],14,'dark',(s*52,0,-14)))
    m+=[bx((0,170,-14),(34,14,16),'olived',3,2),bx((0,178,-14),(6,3,18),'dark',1,1)]; part('claymore',*m)
    # a flag: foot and pole; the cloth is made in the app, because it moves
    part('flagpole',up([(0,0),(230,0),(236,8),(228,20),(70,34),(46,60),(40,110),(0,110)],40,'shell'),up([(0,40),(15,40),(15,2380),(0,2380)],16,'tin'),up([(0,2378),(19,2380),(27,2402),(24,2424),(12,2438),(0,2440)],18,'brass'))
    # the bomb: an open case with three charges, wires, keys and a display
    b=[bx((0,45,0),(360,90,250),'shell',12,3),bx((0,91,0),(344,6,234),'dark',4,1)]
    for i in range(3): b+=[slab([(88+28*math.sin(a),0)for a in (0,)]+[(0,0),(1,1)],0,1,'dark',.1)] if False else [turn([(0,-88),(24,-88),(26,-84),(26,84),(24,88),(0,88)],22,'orange' if i%2 else 'white',(-128+i*54,112)),turn([(26.6,-50),(26.6,-38)],22,'dark',(-128+i*54,112)),turn([(26.6,38),(26.6,50)],22,'dark',(-128+i*54,112))]
    b+=[bx((92,104,40),(136,26,96),'poly',5,2),bx((92,106,-58),(136,30,76),'poly',5,2),bx((92,122,-58),(118,2,58),'dark',2,1)]
    for i in range(3):
        for j in range(4): b.append(bx((58+i*34,119,8+j*21),(24,7,14),'steelg',2.5,2))
    for i,c in enumerate(('red','canb','dotg')): b.append(tube(B(crom([(20+i*4,112,-70+i*16),(-6,150+i*6,-60+i*26),(-50,146,-50+i*34),(-74-i*10,136,-40+i*40)],6)),.0032,8,'canr' if c=='red' else c))
    b+=[bx((s*184,55,0),(10,34,120),'steelg',4,2) for s in (-1,1)]; part('bomb',*b)
    # a post with a slanting screen: the board for games and places
    part('kiosk',bx((0,14,0),(520,28,420),'shell',8,2),slab([(-60,20),(60,20),(40,930),(-70,930)],-150,150,'poly',14),slab([(190,900),(-150,1080),(-170,1230),(-135,1240),(215,1045),(215,930)],-330,330,'shell',12))
    # a rack for weapons
    r=[bx((x,850,-60),(50,1700,50),'woodd',4,1) for x in (-640,640)]+[bx((0,h,-50),(1240,200,22),'wood',4,1) for h in (420,680,940,1200,1460)]+[bx((x,18,40),(60,36,420),'woodd',4,1) for x in (-640,640)]+[bx((0,1690,-50),(1340,40,70),'woodd',4,1),bx((0,330,60),(1240,24,260),'wood',4,1)]
    r+=[bx((x,1330,-14),(24,20,70),'steelg',4,1) for x in (-330,-90,240,400)]+[bx((x,1050,-14),(24,20,70),'steelg',4,1) for x in (-330,-90,240,400)]+[bx((x,1547,-14),(24,20,70),'steelg',4,1) for x in (-330,-150,30)]; part('rack',*r)
# ---------------------------------------------------------------- the wash place: spray gun, reel with the hose on it, bucket
def roll(prof,n,m,at=(0,0,0)):
    """(radius, x) turned round an axis that runs from side to side"""
    q=revolve([(r,h) for r,h in prof],n,m,'x'); q.P=[p*.001 for p in np.array(q.P)+np.array([at[0],-at[2],at[1]])]; return q
def wash():
    H=66; y=lambda v:rake(v,20)
    # the spray gun: the grips are those of the carbine, so both hands fit
    house=slab([(-37,46),(-45,58),(-42,74),(-26,86),(20,90),(70,86),(92,78),(94,55),(74,46),(48,42),(20,41)],-15,15,'washb',5); seam=[bx((s*15.0,68,24),(1.4,3,92),'poly',.6,1) for s in (-1,1)]; screws=[turn([(0,0),(0,0)],3,'dark')]; screws=[bx((s*15.2,h,z),(1.6,6,6),'steelg',2.6,2) for s in (-1,1) for z,h in ((-30,70),(72,72),(60,54))]
    grip=slab([(-34,48),(-31,38),(-25+y(14),14),(-24.5+y(-16),-16),(-25+y(-44),-44),(-29+y(-64),-64),(20+y(-66),-66),(19+y(-44),-44),(21+y(-14),-14),(20+y(8),8),(18+y(20),22),(20,46)],-14.6,14.6,'poly',4.4); ribs=[bx((s*14.6,4-i*6.0,-2+y(4-i*6.0)),(1.6,2.4,28),'polyrib',.6,1) for i in range(10) for s in (-1,1)]+[bx((0,-4-i*7.0,20.6+y(-4-i*7.0)),(20,2.8,2.4),'polyrib',.8,1) for i in range(8)]
    guard=tube(B(crom([(0,h,z) for z,h in [(60,45),(64,28),(62,6),(50,-26),(30,-52),(6,-64),(-6,-62)]],6)),.0052,12,'washb',sq=(1.9,.72))
    lance=turn([(0,84),(14,84),(16,88),(16,104),(13,110),(9.2,113),(9.2,372),(0,372)],22,'tin',(0,H)); collar=turn([(9.4,170),(15,172),(16,176),(16,218),(15,222),(9.4,224)],20,'poly',(0,H)); sleeve=turn([(9.4,262),(13.4,265),(13.4,352),(9.4,355)],20,'poly',(0,H)); rings=[turn([(13.6,272+i*9),(14.6,273+i*9),(14.6,276+i*9),(13.6,277+i*9)],20,'polyrib',(0,H)) for i in range(9)]
    fore=slab([(172,56),(181,50),(183,30),(182,-14),(185,-22),(211,-22),(213,-14),(211,30),(213,50),(222,56)],-13.2,13.2,'poly',4.2); fores=[bx((s*13.2,24-i*6.0,197),(1.5,2.4,20),'polyrib',.6,1) for i in range(7) for s in (-1,1)]
    tip=turn([(0,366),(12,366),(15,369),(15,376),(12,380),(12,384),(17,387),(17.6,391),(17.6,415),(16,419),(11,422),(10,431),(5.4,431),(5.0,427),(5.0,418)],26,'brass',(0,H)); twist=turn([(17.8,394),(18.8,395),(18.8,411),(17.8,412)],26,'orange',(0,H)); hole=turn([(0,419),(5.1,419),(5.1,428)],14,'dark',(0,H)); knurl=[]
    for i in range(16): a=i/16*2*math.pi; knurl.append(bx((18.8*math.cos(a),H+18.8*math.sin(a),403),(2.2,2.2,15),'orange',.8,1))
    swivel=up([(0,-64),(12,-64),(14,-67),(14,-76),(11,-79),(11,-84),(15.5,-86),(15.5,-104),(12.4,-107),(12.4,-112),(0,-112)],20,'brass',(0,0,-28)); relief=up([(0,-108),(15.8,-108),(15.8,-114),(14.6,-116),(14.6,-122),(13.8,-124),(13.8,-131),(12.6,-134),(0,-134)],18,'poly',(0,0,-28))
    part('hose_body',house,*seam,*screws,grip,*ribs,guard,lance,collar,sleeve,*rings,fore,*fores,tip,twist,hole,*knurl,swivel,relief)
    part('hose_trigger',slab([(27,42),(36,42),(38,32),(37,20),(33,6),(27,-8),(22,-10),(26,6),(29,22),(29.6,32)],-5.6,5.6,'orange',1.8))
    # the reel: a post with a drum between two plates, the water pipe with its tap, and a cup for the gun
    Y=960; D=[]; b=[bx((0,40,-30),(700,80,470),'conc',14,2),bx((0,900,-170),(120,1720,76),'washb',9,2),bx((0,94,-170),(230,28,170),'steelg',4,1)]+[bx((s*88,112,z),(18,14,18),'tin',4,1) for s in (-1,1) for z in (-225,-115)]
    b+=[bx((0,1950,-170),(960,360,40),'washb',14,2),bx((0,1950,-147),(916,316,8),'white',4,1),bx((0,1778,-170),(140,30,90),'steelg',3,1)]
    for s in (-1,1): b.append(prism_at([(-130,Y-150),(-130,Y+170),(-60,Y+178),(34,Y+66),(48,Y),(34,Y-60),(-60,Y-158)],s*262-6,s*262+6,'steelg',2))
    b+=[bx((0,Y,-128),(536,240,14),'steelg',3,1),roll([(0,-300),(17,-300),(19,-297),(19,297),(17,300),(0,300)],18,'tin',(0,Y,0))]
    for s in (-1,1):
        fl=[(20,0),(62,0),(66,-9),(196,-9),(202,-13),(214,-13),(219,-8),(219,4),(214,8),(203,8),(198,2),(66,2),(62,12),(20,12)]; D.append(roll([(r,s*(232-h)) for r,h in fl],44,'washb'))
        for i in range(6): a=i/6*2*math.pi+.3; c=(131*math.cos(a),131*math.sin(a)); D.append(roll([(0,s*243.5),(25,s*243.5),(27,s*241)],18,'dark',(0,c[0],c[1])))
    D.append(roll([(0,-222),(142,-222),(142,222),(0,222)],40,'polyrib'))
    N=17; P=[(-208+416*k/(N*26),157*math.cos(k/26*2*math.pi),157*math.sin(k/26*2*math.pi)) for k in range(N*26+1)]; D.append(tube(B(P),.0125,9,'hosey',cap=False)); P=[(120-250*k/(9*26),181*math.cos(-k/26*2*math.pi+.6),181*math.sin(-k/26*2*math.pi+.6)) for k in range(9*26+1)]+[(-131,172*math.cos(.4),172*math.sin(.4))]; D.append(tube(B(P),.0125,9,'hosey'))
    D+=[bx((318,58,0),(12,150,34),'steelg',5,2),roll([(0,296),(28,296),(30,299),(30,322),(27,326),(0,326)],20,'steelg'),roll([(0,322),(10,322),(10,336),(17,338),(19,344),(19,414),(15,422),(0,423)],18,'orange',(0,118,0))]
    pipe=[(-170,80,-120),(-170,420,-120),(-170,700,-120),(-170,860,-118),(-190,930,-90),(-236,956,-30),(-292,960,0)]; b.append(tube(B(crom(pipe,6)),.014,12,'tin')); b+=[up([(14,470),(22,472),(24,478),(24,522),(22,528),(14,530)],16,'brass',(-170,0,-120)),turn([(0,-108),(10,-108),(10,-62),(0,-62)],14,'brass',(-170,500)),turn([(44,-72),(50,-68),(51,-62),(47,-57),(42,-58),(39,-64)],26,'red',(-170,500)),bx((-170,500,-63),(84,11,8),'red',3,1),bx((-170,500,-63),(11,84,8),'red',3,1),roll([(16,-318),(24,-314),(24,-292),(16,-288)],16,'brass',(0,Y,0))]
    b+=[bx((-170,h,-128),(56,20,22),'steelg',4,1) for h in (260,760)]
    b+=[bx((210,700,-150),(330,46,12),'steelg',4,1),up([(25,560),(31,560),(33,566),(33,734),(37,742),(37,750),(31,750),(27,740),(25,734)],26,'poly',(360,0,-112)),bx((360,700,-138),(52,60,18),'steelg',4,1)]
    part('reel',*b); part('reel_drum',*D)
    r=[up([(0,0),(112,0),(118,5),(141,262),(150,264),(153,270),(150,277),(136,277),(133,268),(111,14),(0,14)],36,'orange'),up([(0,215),(129,215)],30,'soap'),tube(B(crom([(-147,262,0),(-150,300,60),(-90,350,130),(0,368,152),(90,350,130),(150,300,60),(147,262,0)],5)),.0032,8,'tin')]+[bx((s*150,258,0),(10,30,34),'orange',4,2) for s in (-1,1)]; q=bx((0,0,0),(130,46,84),'sponge',14,3); A=np.array(q.P)@rz(.5).T@rx(.25).T; q.P=[p for p in A+np.array([.085,.055,.295])]; part('bucket',*r,q)
def prism_at(pts,x0,x1,m,bev): return slab(pts,x0,x1,m,bev)
MATS.update({'washb':((.010,.090,.300),0,.36,.35,1,0),'conc':((.36,.355,.34),0,.92,0,1,0),'hosey':((.86,.50,.015),0,.46,0,1,0),'soap':((.50,.68,.74),0,.10,0,1,0),'sponge':((.90,.62,.06),0,.96,0,1,0)})
pistol(); carbine(); longrifle(); things(); gear(); wash()
a=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []; tr=0
for o in made:
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')
    for m in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)
    while o.data.uv_layers: o.data.uv_layers.remove(o.data.uv_layers[0])
    o.data.calc_loop_triangles(); tr+=len(o.data.loop_triangles); print('PART',o.name,len(o.data.loop_triangles))
bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in made]; p=os.path.join(HERE,'guns.glb')
bpy.ops.export_scene.gltf(filepath=p,export_format='GLB',use_selection=True,export_yup=True,export_extras=False,export_texcoords=False,export_materials='EXPORT',export_animations=False); print('TRIS',tr,'MB',round(os.path.getsize(p)/1e6,2))
if len(a)>1 and a[1]=='wash':
    studio((1300,900),24); show=lambda pre: [setattr(o,'hide_render',o.name not in pre) for o in made]
    show(['hose_body','hose_trigger']); shoot(a[0]+'/wg.png',(1.0,-.62,.30),(0,-.17,.0),lens=70); show(['reel','bucket','reel_drum']); bpy.data.objects['bucket'].location=(-.62,-.15,0); bpy.data.objects['reel_drum'].location=(0,0,.96); shoot(a[0]+'/wr.png',(1.9,-3.2,1.7),(0,0,1.0),lens=50); shoot(a[0]+'/wr2.png',(-.9,-1.5,1.35),(0,0,.9),lens=50); a=[]
if len(a)>1:
    studio((1500,900),24); [bpy.data.objects.remove(o) for o in list(S.objects) if o.name.startswith('floor')]
    show=lambda pre: [setattr(o,'hide_render',not any(o.name.startswith(x) for x in pre)) for o in made]
    show(['nightjar']); shoot(a[0]+'/gp1.png',(.42,-.30,.12),(0,-.045,.01),lens=95); shoot(a[0]+'/gp2.png',(-.40,.22,.20),(0,-.045,.01),lens=95)
    show(['lanner']); shoot(a[0]+'/gl1.png',(1.35,-1.05,.42),(0,-.24,.04),lens=70); shoot(a[0]+'/gl2.png',(-1.35,.35,.50),(0,-.24,.04),lens=62)
    if len(a)>1 and a[1]=='lanner': sys.exit(0)
    show(['goshawk']); shoot(a[0]+'/gc1.png',(1.05,-.62,.30),(0,-.09,.03),lens=80); shoot(a[0]+'/gc2.png',(-1.0,.50,.42),(0,-.09,.03),lens=80)
    put={'plate':(-1.5,0,1.2),'stand':(-1.5,.06,0),'popper':(-.9,0,0),'popper_foot':(-.9,0,0),'bench':(.9,0,0),'bottle':(.2,0,.81),'bottleb':(.4,0,.81),'canr':(.7,0,.81),'canb':(.9,0,.81),'board':(2.7,.3,0),'bale':(-2.6,.3,0),'crate':(-.2,-1.0,0),'crate_lid':(-.2,-.83,.21),'medkit':(.8,-1.0,0)}
    put.update({'talon_body':(-.6,-1.6,.10),'claymore':(-1.1,-1.6,0),'flagpole':(3.4,.2,0),'bomb':(.1,-1.8,0),'kiosk':(-3.6,-.4,0),'rack':(-4.6,1.0,0)})
    for o in made: 
        if o.name in put: o.location=put[o.name]; o.hide_render=False
        else: o.hide_render=True
    shoot(a[0]+'/gt.png',(1.4,-6.4,2.2),(.1,0,.75),lens=50); shoot(a[0]+'/gg1.png',(-.2,-3.2,.75),(-.42,-1.65,.08),lens=62); shoot(a[0]+'/gg2.png',(-3.0,-5.4,1.9),(-3.9,.2,.9),lens=45)
