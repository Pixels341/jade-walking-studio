from geo import *; from scene import obj; import body,pickle,hashlib,os
def shell():
    here=os.path.dirname(os.path.abspath(__file__)); h=hashlib.md5(b''.join(open(os.path.join(here,f),'rb').read() for f in ('geo.py','body.py'))).hexdigest(); f=os.path.join(here,'shell.cache')
    if os.path.exists(f):
        k,v=pickle.load(open(f,'rb'))
        if k==h: return v
    v=body.build()
    for q in [v[0],*v[1].values()]: q._c=None
    pickle.dump((h,v),open(f,'wb')); return v
def build(part='all'):
    o=[]; b,parts,L=shell(); o.append(obj('body',b,True))
    for k,q in parts.items(): o.append(obj(k,q,True))
    if part!='body':
        import parts as X; o+=X.build(L,obj)
    if part=='all' and os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)),'cabin.py')):
        import cabin; o+=cabin.build(L,obj)
    from scene import controls; return o+controls()
