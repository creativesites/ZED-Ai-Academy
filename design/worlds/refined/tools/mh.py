import json,gzip,struct,numpy as np,base64,io,os,zlib
from PIL import Image
D=os.path.dirname(os.path.abspath(__file__))+'/';A=D+'n/ara3d-data/package/assets/';R=D+'an/anny/data/mpfb2/'
TY=dict(Uint32Array='<u4',Uint8Array='u1',Float32Array='<f4',Uint16Array='<u2',Int16Array='<i2')
def pack(f):
    b=gzip.decompress(open(A+f,'rb').read());n=struct.unpack('<I',b[4:8])[0];h=json.loads(b[8:8+n]);o=8+n
    o+=(-o)%4 if False else 0
    return h['meta'],{a['name']:np.frombuffer(b,TY[a['type']],a['length'],o+a['offset']) for a in h['arrays']}
BM,B=pack('base.pack');BP=B['positions'].reshape(-1,3).astype(float);CAT=json.load(open(A+'catalog.json'))
def target(p):
    d=np.zeros_like(BP);f=R+'targets/'+p+'.target.gz'
    if not os.path.exists(f):raise FileNotFoundError(p)
    for l in gzip.open(f,'rt'):
        l=l.split()
        if len(l)==4 and l[0][0]!='#':
            i=int(l[0])
            if i<len(d):d[i]=[float(x) for x in l[1:]]
    return d
_c={}
def T(p):
    if p not in _c:_c[p]=target(p)
    return _c[p]
def shape(sex,old=0,muscle=.5,weight=.5,eth=dict(african=1),height=0,ideal=.5,extra={}):
    v=BP.copy();ages=[('young',1-old),('old',old)]
    ms=[('averagemuscle',1-abs(muscle-.5)*2),('maxmuscle',max(0,muscle*2-1)),('minmuscle',max(0,1-muscle*2))]
    ws=[('averageweight',1-abs(weight-.5)*2),('maxweight',max(0,weight*2-1)),('minweight',max(0,1-weight*2))]
    for a,aw in ages:
        if not aw:continue
        for e,ew in eth.items():v+=T(f'macrodetails/{e}-{sex}-{a}')*ew*aw
        for m,mw in ms:
            for w,ww in ws:
                k=mw*ww*aw
                if not k:continue
                v+=T(f'macrodetails/universal-{sex}-{a}-{m}-{w}')*k
                if ideal:v+=T(f'macrodetails/proportions/{sex}-{a}-{m}-{w}-idealproportions')*k*ideal
                if height:v+=T(f'macrodetails/height/{sex}-{a}-{m}-{w}-{"max" if height>0 else "min"}height')*k*abs(height)
    for p,k in extra.items():v+=T(p)*k
    return v
rig=json.load(open(R+'rigs/standard/rig.game_engine.json'));BN=list(rig);
_w=json.load(open(R+'rigs/standard/weights.game_engine.json'))['weights'];W=np.zeros((len(BP),len(BN)))
for i,b in enumerate(BN):
    for v,w in _w.get(b,[]):W[v,i]=w
MH=json.load(open(R+'mesh_metadata/'+[f for f in os.listdir(R+'mesh_metadata') if 'cube' in f.lower() or 'joint' in f.lower()][0])) if any('cube' in f.lower() for f in os.listdir(R+'mesh_metadata')) else None
class Prox:
    def __init__(s,f):
        s.m,s.a=pack(f);s.r=s.a['refs'].reshape(-1,3);s.w=s.a['weights'].reshape(-1,3).astype(float);s.o=s.a['offsets'].reshape(-1,3).astype(float)
        fs=s.a['faceSizes'];fv=s.a['faceVerts'];fu=s.a['faceUVs'];s.f=fv.reshape(len(fs),-1).astype(int);s.u=fu.reshape(len(fs),-1).astype(int);s.sz=fs;s.uv=s.a['uvs'].reshape(-1,2);s.dele=s.a['deleteVerts']
    def fit(s,v):
        sc=np.array([abs(v[q[0]][i]-v[q[1]][i])/q[2] if q else 1 for i,q in enumerate(s.m['scale'])]);return (v[s.r]*s.w[...,None]).sum(1)+s.o*sc
    def delta(s,d):return (d[s.r]*s.w[...,None]).sum(1)
    def weights(s):return (W[s.r]*s.w[...,None]).sum(1)
def tris(f,sz):
    t=[];
    for a,n in zip(f,sz):
        t.append(a[[0,1,2]]);
        if n==4 and a[3]!=a[2]:t.append(a[[0,2,3]])
    return np.array(t)
def comps(f,n):
    p=np.arange(n)
    while 1:
        q=p.copy();m=p[f].min(1)
        for k in range(f.shape[1]):np.minimum.at(q,f[:,k],m)
        q=q[q]
        if (q==p).all():return p
        p=q
