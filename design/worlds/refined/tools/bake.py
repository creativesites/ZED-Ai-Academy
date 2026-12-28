import sys;sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from mh import *
import fast_simplification as fs
FU='expression/units/african/'
MORPH=dict(smile={'mouth-corner-puller':1.0,'mouth-elevation':.12,'eye-left-slit':.22,'eye-right-slit':.22},sad={'mouth-depression':.8,'eyebrows-left-inner-up':.7,'eyebrows-right-inner-up':.7},open={'mouth-open':.62},brow={'eyebrows-left-up':.9,'eyebrows-right-up':.9},frown={'eyebrows-left-down':.8,'eyebrows-right-down':.8},blink={'eye-left-closure':1.0,'eye-right-closure':1.0})
MD={k:sum(T(FU+p)*w for p,w in v.items()) for k,v in MORPH.items()}
_f=B['faceVerts'].reshape(-1,4).astype(int);_u=B['faceUVs'].reshape(-1,4).astype(int);ok=_f.max(1)<13380;BF,BU=_f[ok],_u[ok];BUV=B['uvs'].reshape(-1,2)
EYE=Prox(CAT['eyeMesh'])
def cat(k,i):return next(o for o in CAT[k] if o['id']==i)
def normals(v,f):
    n=np.zeros_like(v)
    if f.shape[1]==4:c=np.cross(v[f[:,2]]-v[f[:,0]],v[f[:,3]]-v[f[:,1]])
    else:c=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]])
    for k in range(f.shape[1]):np.add.at(n,f[:,k],c)
    return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9)
def smooth(P,F,it=4):
    e=np.sort(np.concatenate([F[:,[k,(k+1)%F.shape[1]]] for k in range(F.shape[1])]),1);u,k=np.unique(e,axis=0,return_counts=True);b=u[k==1];P=P.copy();cnt=np.zeros(len(P));np.add.at(cnt,b.ravel(),1);m=cnt==2
    for _ in range(it):
        a=np.zeros_like(P);np.add.at(a,b[:,0],P[b[:,1]]);np.add.at(a,b[:,1],P[b[:,0]]);P[m]=P[m]*.5+a[m]/2*.5
    return P
def lift(P,p,o,c):
    P=smooth(P,p.f)
    n=normals(P,p.f);cp=comps(p.f,len(P));u,k=np.unique(cp[p.f[:,0]],return_counts=True);r=u[np.argsort(-k)];q=np.full(len(P),.02);L=c.get('lift',{}).get(o['id'],[])
    for i,x in enumerate(r[:len(L)]):q[cp==x]=L[i]
    return P+n*q[:,None]
class Buf:
    def __init__(s):s.b=b''
    def add(s,a,t):
        s.b+=b'\0'*((-len(s.b))%4);o=len(s.b);s.b+=np.ascontiguousarray(a).astype(t).tobytes();return [o,int(np.size(a))]
_tex={}
def tex(name,size=1024,q=80,alpha=False,gray=0):
    k=(name,size,gray)
    if k not in _tex:
        im=Image.open(A+'textures/'+name).convert('RGBA' if alpha else 'RGB');im=im.resize((size,size),Image.LANCZOS);b=io.BytesIO();
        if alpha:im.save(b,'WEBP',quality=q,method=6)
        else:im.save(b,'WEBP',quality=q,method=6)
        _tex[k]=(f't{len(_tex)}',b.getvalue())
    return _tex[k][0]
def hexc(h):return [ (int(h[i:i+2],16)/255)**2.2 for i in(1,3,5)]
def char(c):
    v=shape(c['sex'],c.get('old',0),c.get('muscle',.5),c.get('weight',.5),c.get('eth',dict(african=1)),c.get('ht',0),c.get('ideal',.7),c.get('extra',{}))
    h0=v[:13380,1].min();
    J={}
    def jp(s):
        if s['strategy']=='CUBE':
            ids=BM['joints'].get(None)
        return None
    groups=json.load(open(R+'mesh_metadata/basemesh_vertex_groups.json')) if 'g' not in globals() else globals()['g'];globals()['g']=groups
    def pos(s):
        if s['strategy']=='CUBE':
            r=groups[s['cube_name']];ids=[i for a,b in r for i in range(a,b+1)] if isinstance(r[0],list) else r
        else:ids=s['vertex_indices'] if 'vertex_indices' in s else [s['vertex_index']]
        return v[ids].mean(0)
    names=BN;heads={n:pos(rig[n]['head']) for n in names};tails={n:pos(rig[n]['tail']) for n in names}
    order=[];
    def visit(n):
        order.append(n);[visit(m) for m in names if rig[m]['parent']==n]
    visit('Root');idx={n:i for i,n in enumerate(order)};perm=np.array([names.index(n) for n in order])
    outs=[(Prox(cat('outfits',o)['file']),cat('outfits',o),cols) for o,cols in c['wear']];shoe=Prox(cat('shoes',c['shoe'][0])['file'])
    H=v[:13380,1].max()-h0;S=c['h']/H;off=np.array([0,h0,0]);buf=Buf();parts=[]
    # soles: ground at the shoe bottom
    sb=shoe.fit(v)[:,1].min();off[1]=min(h0,sb);S=c['h']/(v[:13380,1].max()-off[1]);X=lambda p:(p-off)*S
    hidden=np.zeros(len(v),bool)
    for p,_,cols in outs:
        d=p.dele;d=d[v[d,1]<heads['neck_01'][1]+.12];hidden[d if cols[0] is not None else d[v[d,1]-h0<9.4]]=1
    hidden[shoe.dele]=1
    def emit(kind,P,F,U,UV,Wt,mat,col=None,morph=None,Nrm=None):
        F=F.astype(int);key=F.reshape(-1).astype(np.int64)*100000+U.reshape(-1);uk,inv=np.unique(key,return_inverse=True);vi=(uk//100000).astype(int);ui=(uk%100000).astype(int);F2=inv.reshape(F.shape)
        t=np.array([x for a in F2 for x in ((a[[0,1,2]],a[[0,2,3]]) if len(a)==4 and a[3]!=a[2] else (a[:3],))])
        q=P[vi];n=(Nrm if Nrm is not None else normals(P,F))[vi];w=Wt[vi];top=np.argsort(-w,1)[:,:4];tw=np.take_along_axis(w,top,1);tw/=np.maximum(tw.sum(1,keepdims=True),1e-9)
        d=dict(k=kind,m=mat,p=buf.add(np.round(X(q)*8000),'<i2'),n=buf.add(np.round(n*127),'i1'),u=buf.add(np.clip(np.round((UV[ui]%1.00001)*65535),0,65535),'<u2'),j=buf.add(top,'u1'),w=buf.add(np.round(tw*255),'u1'),i=buf.add(t,'<u2'))
        assert len(vi)<65536
        if col is not None:d['c']=buf.add(np.round(col[vi]*255),'u1')
        if morph:
            d['mo']=[]
            for nm,dl in morph.items():
                e=dl[vi]*S;act=np.where(np.abs(e).max(1)>1e-5)[0]
                if not len(act):d['mo'].append(0);continue
                m=float(np.abs(e).max());dn=normals(P+dl,F)[vi]-n
                d['mo'].append([m,buf.add(act,'<u2'),buf.add(np.round(e[act]/m*127),'i1'),buf.add(np.clip(np.round(dn[act]*63),-127,127),'i1')])
        parts.append(d);return len(t)
    Wp=W[:,perm];n=0
    keep=~hidden[BF].all(1)
    # only what clothing leaves visible
    LP=[lift(p.fit(v),p,o,c) for p,o,cols in outs];CP=np.concatenate([P[np.unique(p.f)] for P,(p,_,cols) in zip(LP,outs)]+[shoe.fit(v)])
    vv=v.copy();bn=normals(v,BF);ids=np.unique(BF[keep])
    for i0 in range(0,len(ids),500):
        q=ids[i0:i0+500];d=v[q][:,None]-CP[None];dn=(d*bn[q][:,None]).sum(2);lat=np.sqrt(np.maximum((d**2).sum(2)-dn**2,0));near=(lat<.3)&(abs(dn)<.45);need=np.where(near,(dn+.06)*np.clip((.3-lat)/.12,0,1),0).max(1);vv[q]-=bn[q]*np.clip(need,0,np.where(np.abs(v[q,0])>2.6,.05,.13))[:,None]
    n+=emit('skin',vv,BF[keep],BU[keep],BUV,Wp,tex('skin_'+c['skin']+'.jpg',1024,84),morph={k:d for k,d in MD.items()},Nrm=normals(v,BF))
    PW=lambda p:p.weights()[:,perm]
    ew=np.zeros((len(EYE.r),len(perm)+2));P=EYE.fit(v);L=P[:,0]>0;ew[L,-2]=1;ew[~L,-1]=1;eyec=[X(P[s].mean(0)).tolist() for s in(L,~L)]
    n+=emit('eye',P,EYE.f,EYE.u,EYE.uv,ew,tex('eyes_'+c.get('eyes','darkbrown')+'.png',512,86,True))
    fl=lambda p:{k:p.delta(d) for k,d in MD.items()}
    b=cat('eyebrows',c['brow']);p=Prox(b['file']);n+=emit('brow',p.fit(v),p.f,p.u,p.uv,PW(p),tex(b['material']['diffuse'],256,85,True),morph=fl(p))
    b=cat('eyelashes','eyelashes01');p=Prox(b['file']);n+=emit('lash',p.fit(v),p.f,p.u,p.uv,PW(p),tex(b['material']['diffuse'],256,85,True),morph=fl(p))
    if c.get('teeth'):b=CAT['teeth'][0];p=Prox(b['file']);n+=emit('teeth',p.fit(v),p.f,p.u,p.uv,PW(p),tex(b['material']['diffuse'],256,85,True),morph=fl(p))
    if c.get('hair'):
        b=cat('hair',c['hair'][0]);p=Prox(b['file']);n+=emit('hair',p.fit(v),p.f,p.u,p.uv,PW(p),tex(b['material'].get('dye') or b['material']['diffuse'],512,82,True))
    for p,o,cols in outs:
        P=p.fit(v);cp=comps(p.f,len(P));cc=cp[p.f[:,0]];u,nn=np.unique(cc,return_counts=True);rank=list(u[np.argsort(-nn)])
        cv=np.ones((len(P),3))*.5;mt=o['material'];nrm=normals(P,p.f);P=lift(P,p,o,c);use=np.ones(len(p.f),bool)
        for r,k in enumerate(rank):
            h=cols[min(r,len(cols)-1)]
            if h is None:use[cc==k]=0
            elif isinstance(h,list): # [upper,lower,splitY(m)]
                m=cp==k;hi=X(P)[:,1]>h[2];cv[m&hi]=hexc(h[0]);cv[m&~hi]=hexc(h[1])
            else:cv[cp==k]=hexc(h)
        t3=tris(p.f[use],p.sz[use])
        if c.get('lite') and len(t3)>c['lite']:
            un,iv=np.unique(t3,return_inverse=True);pts,ft=fs.simplify(P[un].astype(np.float32),iv.reshape(-1,3).astype(np.int32),target_count=c['lite'],agg=3);nr=np.array([un[((P[un]-x)**2).sum(1).argmin()] for x in pts])
            n+=emit('cloth',pts.astype(float),ft,np.zeros_like(ft),np.zeros((1,2)),PW(p)[nr],[0,0],col=cv[nr],Nrm=nrm[nr]);continue
        n+=emit('cloth',P,p.f[use],p.u[use],p.uv,PW(p),[tex(mt[c.get('map','dye')],512,80,mt['dye'].endswith('png')),tex(mt['normal'],512,80) if mt.get('normal') else 0],col=cv,Nrm=normals(P,p.f))
    n+=emit('shoe',shoe.fit(v),shoe.f,shoe.u,shoe.uv,PW(shoe),c['shoe'][1])
    cl=X(np.concatenate([p.fit(v) for p,_,_ in outs]));y=(X(heads['neck_01'])[1]);t=y-.17;m=(abs(cl[:,0]-.085)<.03)&(abs(cl[:,1]-t)<.03);pin=[.085,t,float(cl[m][:,2].max())] if m.any() else [.085,t,.13]
    R3=lambda a:[round(float(x),4) for x in a]
    return dict(id=c['id'],h=c['h'],tris=int(n),bones=[[o,idx.get(rig[o]['parent'],-1),*R3(X(heads[o])),*R3(X(tails[o]))] for o in order]+[['eye_l',idx['head'],*R3(eyec[0]),*R3(eyec[0])],['eye_r',idx['head'],*R3(eyec[1]),*R3(eyec[1])]],pin=R3(pin),glasses=c.get("glasses",0),hair=c['hair'][1] if c.get('hair') else 0,parts=parts),buf.b
def write(chars,path,var='PEOPLE'):
    out=[];blob=b''
    for c in chars:
        d,b=char(c);d['at']=[len(blob),len(b)];blob+=b+b'\0'*((-len(b))%4);out.append(d);print(d['id'],d['tris'],len(b)//1024,'KB')
    tx={}
    for k,(i,b) in _tex.items():tx[i]=[len(blob),len(b)];blob+=b+b'\0'*((-len(b))%4)
    z=zlib.compress(blob,9);s='/* Adult figures baked from MakeHuman data (CC0 1.0). See README. */\nconst %s=%s;\n%s.z="%s";\n'%(var,json.dumps(dict(chars=out,tex=tx),separators=(',',':')),var,base64.b64encode(z).decode())
    open(path,'w').write(s);print(path,len(s)//1024,'KB',{k:len(b)//1024 for k,(i,b) in _tex.items()})
