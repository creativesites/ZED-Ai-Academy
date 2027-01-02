/* Shared kit: materials, lofted shapes, water reflections, and one adult character rig. Units are metres. */
const T=THREE,PI=Math.PI;
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),lerp=(a,b,t)=>a+(b-a)*t,sst=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x);};
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
const U={time:{value:0},refl:{value:null},res:{value:new T.Vector2(1,1)},rip:{value:Array.from({length:10},()=>new T.Vector3(0,0,-99))},pl:{value:new T.Vector3()},glow:{value:1}};

/* ---- textures: tileable noise, used very quietly ---- */
function noise(n,oct,seed){const o=new Float32Array(n*n);let amp=1,tot=0;for(let k=0;k<oct;k++){const f=4<<k,R=rng(seed+k*31),g=Array.from({length:f*f},R);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const u=x/n*f,v=y/n*f,i=u|0,j=v|0,a=sst(0,1,u-i),b=sst(0,1,v-j),q=(p,r)=>g[(r%f)*f+p%f];o[y*n+x]+=amp*lerp(lerp(q(i,j),q(i+1,j),a),lerp(q(i,j+1),q(i+1,j+1),a),b);}tot+=amp;amp*=.55;}return o.map(v=>v/tot);}
function tex(n,fn,srgb){const c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d'),d=x.createImageData(n,n);for(let i=0;i<n*n;i++){const v=fn(i%n,i/n|0,i);d.data.set([v,v,v,255],i*4);}x.putImageData(d,0,0);const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;if(srgb)t.colorSpace=T.SRGBColorSpace;return t;}
const N1=noise(256,5,3),N2=noise(256,3,11);
const TX={
  stone:tex(256,(x,y,i)=>222+N1[i]*46-(N2[(i*7)%65536]>.74?16:0),1),
  stoneB:tex(256,(x,y,i)=>N1[i]*255),
  wood:tex(256,(x,y)=>{const w=N2[((y>>4)&255)*256+x];return 196+50*Math.sin((x/256*22+w*5)*2*PI)*.35+N1[y%256*256+x]*26;},1),
  cloth:tex(128,(x,y)=>((x>>1)+(y>>1))%2?150:105),
  curl:tex(128,(x,y,i)=>90+120*Math.abs(Math.sin(N1[(y*2)*256+x*2]*26))),
  pave:(()=>{const n=1024,c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d'),R=rng(5);for(let i=0;i<4;i++)for(let j=0;j<8;j++){const v=226+R()*15|0;x.fillStyle=`rgb(${v},${v},${v})`;x.fillRect(((i+(j%2)*.5)%4)*256,j*128,256,128);if((i+(j%2)*.5)>3){x.fillRect(-128,j*128,256,128);}}
    const d=x.getImageData(0,0,n,n);for(let i=0;i<n*n;i++){const v=(N1[((i/n|0)%256)*256+(i%n)%256]-.5)*20;for(let k=0;k<3;k++)d.data[i*4+k]+=v;}x.putImageData(d,0,0);x.strokeStyle='rgba(60,52,44,.42)';x.lineWidth=2.4;for(let j=0;j<8;j++){x.beginPath();x.moveTo(0,j*128);x.lineTo(n,j*128);x.stroke();for(let i=0;i<5;i++){const X=(i+(j%2)*.5)*256;x.beginPath();x.moveTo(X,j*128);x.lineTo(X,j*128+128);x.stroke();}}
    const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=12;t.colorSpace=T.SRGBColorSpace;return t;})()
};
const rep=(t,r)=>{const q=t.clone();q.repeat.set(r,r);q.needsUpdate=true;return q;};
const std=(color,rough=.8,o={})=>new T.MeshStandardMaterial({color,roughness:rough,...o});
const stone=(c,r=.85)=>std(c,r,{map:rep(TX.stone,.22),bumpMap:rep(TX.stoneB,.5),bumpScale:1.2});
const wood=c=>std(c,.62,{map:rep(TX.wood,.55)});
const lamp=(c,i=1)=>new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(i)});
/* The academy's finish: the only thing that changes between academies. */
const ACC=std('#8c6a4a',.34,{metalness:.82});

/* ---- shapes ---- */
const G={box:(w,h,d)=>new T.BoxGeometry(w,h,d),cyl:(a,b,h,n=40,open)=>new T.CylinderGeometry(a,b,h,n,1,!!open),sph:(r,a=24,b=16)=>new T.SphereGeometry(r,a,b),cap:(r,h,n=8)=>new T.CapsuleGeometry(r,h,4,n),tor:(r,t,arc=PI*2,n=90)=>new T.TorusGeometry(r,t,12,n,arc),
  slab(w,h,d,r=.3,b=.03){const s=rr(-w/2,-d/2,w,d,r);const g=new T.ExtrudeGeometry(s,{depth:h-2*b,bevelEnabled:true,bevelSize:b,bevelThickness:b,bevelOffset:-b,bevelSegments:3,curveSegments:14});g.rotateX(-PI/2);g.translate(0,b,0);return g;},
  ring(r0,r1,h,a0=0,a1=PI*2,n=80){const s=new T.Shape();s.absarc(0,0,r1,a0,a1,false);if(a1-a0<PI*2-.01){s.absarc(0,0,r0,a1,a0,true);}else{const p=new T.Path();p.absarc(0,0,r0,0,PI*2,true);s.holes.push(p);}const g=new T.ExtrudeGeometry(s,{depth:h,bevelEnabled:false,curveSegments:n});g.rotateX(-PI/2);return g;}};
function rr(x,y,w,h,r){const s=new T.Shape();s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.absarc(x+w-r,y+r,r,-PI/2,0,false);s.lineTo(x+w,y+h-r);s.absarc(x+w-r,y+h-r,r,0,PI/2,false);s.lineTo(x+r,y+h);s.absarc(x+r,y+h-r,r,PI/2,PI,false);s.lineTo(x,y+r);s.absarc(x+r,y+r,r,PI,PI*1.5,false);return s;}
function add(g,geo,mat,x=0,y=0,z=0,o={}){const m=new T.Mesh(geo,mat);m.position.set(x,y,z);if(o.r)m.rotation.set(...o.r);if(o.s)m.scale.set(...(o.s.length?o.s:[o.s,o.s,o.s]));m.castShadow=o.cast!==false;m.receiveShadow=o.recv!==false;g.add(m);return m;}
function grp(p,x=0,y=0,z=0,ry=0){const g=new T.Group();g.position.set(x,y,z);g.rotation.y=ry;p&&p.add(g);return g;}
/* Merge by material and lay textures out in world metres, so every surface has the same grain. */
function bake(g,keepUV){g.updateMatrixWorld(true);const inv=g.matrixWorld.clone().invert(),by=new Map(),out=[];
  g.traverse(m=>{if(m.isMesh&&!m.isInstancedMesh&&!m.userData.dyn){const k=m.material.uuid+m.castShadow;(by.get(k)||by.set(k,[]).get(k)).push(m);}});
  for(const l of by.values()){const P=[],N=[],V=[];for(const m of l){const q=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();q.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,m.matrixWorld));const p=q.attributes.position.array,n=q.attributes.normal.array;for(let i=0;i<p.length;i++){P.push(p[i]);N.push(n[i]);}
      if(keepUV){const u=q.attributes.uv.array;for(let i=0;i<u.length;i++)V.push(u[i]);}else for(let i=0;i<p.length;i+=9){const ax=Math.abs(n[i]+n[i+3]+n[i+6]),ay=Math.abs(n[i+1]+n[i+4]+n[i+7]),az=Math.abs(n[i+2]+n[i+5]+n[i+8]);for(let k=0;k<9;k+=3)ay>=ax&&ay>=az?V.push(p[i+k],-p[i+k+2]):ax>az?V.push(p[i+k+2],p[i+k+1]):V.push(p[i+k],p[i+k+1]);}}
    const b=new T.BufferGeometry();for(const[k,a,s]of[['position',P,3],['normal',N,3],['uv',V,2]])b.setAttribute(k,new T.Float32BufferAttribute(a,s));const m=new T.Mesh(b,l[0].material);m.castShadow=l[0].castShadow;m.receiveShadow=true;out.push(m);l.forEach(x=>x.removeFromParent());}
  out.forEach(m=>g.add(m));return g;}
function inst(g,geo,mat,n,fn,o={}){const m=new T.InstancedMesh(geo,mat,n),d=new T.Object3D();for(let i=0;i<n;i++){d.position.set(0,0,0);d.rotation.set(0,0,0);d.scale.set(1,1,1);const c=fn(d,i);d.updateMatrix();m.setMatrixAt(i,d.matrix);if(c)m.setColorAt(i,c);}m.castShadow=o.cast!==false;m.receiveShadow=true;m.frustumCulled=false;g.add(m);return m;}
/* loft: smooth skin through elliptical sections [y,rx,rz,dx,dz]; gap(y) opens the front, as in a jacket */
function loft(sec,{n=28,sub=5,gap,exp=2.25}={}){const P=[],I=[],S=[];const cr=(a,b,c,d,t)=>.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t);
  for(let i=0;i<sec.length-1;i++)for(let k=0;k<(i==sec.length-2?sub+1:sub);k++){const t=k/sub,q=j=>sec[clamp(i+j,0,sec.length-1)];S.push([0,1,2,3,4].map(c=>cr(q(-1)[c]||0,q(0)[c]||0,q(1)[c]||0,q(2)[c]||0,t)));}
  for(const s of S){const g=gap?gap(s[0]):0;for(let j=0;j<=n;j++){const a=(gap?0:PI)+g+j/n*(PI*2-2*g),c=Math.sin(a),d=Math.cos(a),e=2/exp;P.push(s[3]+Math.sign(c)*Math.abs(c)**e*Math.max(s[1],.0005),s[0],s[4]+Math.sign(d)*Math.abs(d)**e*Math.max(s[2],.0005));}}
  const up=S[0][0]<S[S.length-1][0];for(let i=0;i<S.length-1;i++)for(let j=0;j<n;j++){const a=i*(n+1)+j,b=a+n+1;up?I.push(a,a+1,b,b,a+1,b+1):I.push(a,b,a+1,b,b+1,a+1);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(P.length/3*2).map((_,i)=>i%2?P[(i>>1)*3+1]*9:((i>>1)%(n+1))/n*9),2));g.setIndex(I);g.computeVertexNormals();
  if(!gap){const N=g.attributes.normal;for(let i=0;i<S.length;i++){const a=i*(n+1),b=a+n,v=[0,1,2].map(k=>(N.array[a*3+k]+N.array[b*3+k])/2);N.setXYZ(a,...v);N.setXYZ(b,...v);}}return g;}

/* ---- water / polished stone: mirrored view, softened, with ripples from footsteps ---- */
function mirror(mat,{k=.8,blur=.004,base=.06}={}){mat.onBeforeCompile=s=>{Object.assign(s.uniforms,{refl:U.refl,res:U.res,rip:U.rip,time:U.time});
  s.vertexShader='varying vec3 vW;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;');
  s.fragmentShader='varying vec3 vW;uniform sampler2D refl;uniform vec2 res;uniform vec3 rip[10];uniform float time;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    vec2 su=gl_FragCoord.xy/res;su.y=1.-su.y;vec2 of=vec2(0.);float hi=0.;
    for(int i=0;i<10;i++){float age=time-rip[i].z;if(age>0.&&age<4.){vec2 d=vW.xz-rip[i].xy;float l=length(d)+.001,w=0.;for(int q=0;q<3;q++){float r=age*1.15-float(q)*.17;if(r>0.)w+=exp(-pow((l-r)*13.,2.))*(1.-float(q)*.3);}w*=exp(-age*1.1);of+=d/l*w*.014;hi+=w;}}
    of+=vec2(sin(vW.x*3.1+time*.7+vW.z*1.7),cos(vW.z*3.7-time*.6))*.0011;
    vec3 c=vec3(0.);float tw=0.;for(int x=-2;x<=2;x++)for(int y=-1;y<=1;y++){float w=1.-.22*abs(float(x))-.2*abs(float(y));c+=texture2D(refl,clamp(su+of+vec2(float(x),float(y)*2.2)*${blur.toFixed(4)},.002,.998)).rgb*w;tw+=w;}c/=tw;
    vec3 vd=normalize(cameraPosition-vW);float fr=${base.toFixed(2)}+(1.-${base.toFixed(2)})*pow(1.-clamp(vd.y,0.,1.),3.);
    outgoingLight=mix(outgoingLight,c,clamp(fr*${k.toFixed(2)},0.,1.))+c*hi*.55+hi*.012;
    #include <opaque_fragment>`);};return mat;}
/* sky dome that shares tone mapping and fog colour with the scene */
function dome(g,a,b,c){const u={a:{value:new T.Color(a)},b:{value:new T.Color(b)},c:{value:new T.Color(c)}};const m=new T.Mesh(G.sph(90,32,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:u,vertexShader:'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform vec3 a,b,c;varying vec3 p;void main(){float y=p.y;vec3 q=mix(b,a,smoothstep(0.02,.55,y));q=mix(q,c,smoothstep(.02,-.18,y));gl_FragColor=vec4(q,1.);\n#include <colorspace_fragment>\n}'}));m.frustumCulled=false;m.renderOrder=-5;m.castShadow=false;g.add(m);m.u=u;return m;}
function envFrom(r,a,b,c,boxes=[]){const s=new T.Scene();dome(s,a,b,c).scale.setScalar(.1);for(const[w,h,x,y,z,i,col]of boxes){const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(col||'#fff').multiplyScalar(i),side:2}));m.position.set(x,y,z);m.lookAt(0,0,0);s.add(m);}const p=new T.PMREMGenerator(r),t=p.fromScene(s,.03).texture;p.dispose();return t;}
function sunLight(g,c,i,r=17,size=2048){const d=new T.DirectionalLight(c,i);d.castShadow=true;d.shadow.mapSize.set(size,size);Object.assign(d.shadow.camera,{left:-r,right:r,top:r,bottom:-r,near:1,far:80});d.shadow.bias=-.0003;d.shadow.normalBias=.03;d.shadow.radius=5;d.shadow.blurSamples=14;g.add(d,d.target);return d;}
/* soft contact shade where an object meets the ground */
let blobT;function contact(g,x,z,w,d,op=.4,y=.012){if(!blobT){const c=document.createElement('canvas');c.width=c.height=128;const q=c.getContext('2d'),r=q.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'rgba(0,0,0,1)');r.addColorStop(.55,'rgba(0,0,0,.55)');r.addColorStop(1,'rgba(0,0,0,0)');q.fillStyle=r;q.fillRect(0,0,128,128);blobT=new T.CanvasTexture(c);}
  const m=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:blobT,color:'#14100c',transparent:true,opacity:op,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));m.rotation.x=-PI/2;m.position.set(x,y,z);m.userData.dyn=1;m.renderOrder=1;g.add(m);return m;}

/* ---- poses ---- */
const POSE={ // spineX,spineY,hipY, LUx,LUz,LF, RUx,RUz,RF, headX,headY, Lh,Lk,Rh,Rk
  idle:t=>[.0,Math.sin(t*.5)*.03,0,.05,-.09,-.22,.02,.09,-.28,.02,Math.sin(t*.37)*.16,0,.03,-.05,.1],
  walk:t=>{const p=t*6.6,s=Math.sin(p),k=a=>Math.max(0,Math.sin(a))**1.4*.95+.06;return[.05,s*.07,-.018+Math.abs(Math.cos(p))*.028,s*.42,-.07,-.32-Math.max(0,-s)*.3,-s*.42,.07,-.32-Math.max(0,s)*.3,.0,-s*.05,-s*.46,k(p+PI*.5+PI),s*.46,k(p+PI*.5)];},
  phone:t=>[.03,0,0,-.38,.1,-1.55,-.5,-.12,-1.62+Math.sin(t*9)*.015,.4,.04,-.04,.08,.02,.03],
  wave:t=>[0,.05,0,.05,-.09,-.2,-.35,.62,-.5,-.02,.1,0,.03,-.04,.08,1.95+Math.sin(t*7)*.2],
  raise:t=>[0,0,0,.05,-.09,-.2,-2.75,.16,-.22,-.08,0,0,.03,0,.03],
  think:t=>[.02,0,0,-.3,.34,-1.45,-.62,-.1,-2.2,.1,.16+Math.sin(t*.6)*.06,0,.03,-.06,.12],
  applaud:t=>{const c=Math.sin(t*13)*.07;return[0,0,0,-.55,.2+c,-1.35,-.55,-.2-c,-1.35,.02,0,0,.03,0,.03];},
  explain:t=>[.02,Math.sin(t*.8)*.07,0,-.3+Math.sin(t*1.7)*.12,-.14,-1.15+Math.sin(t*1.3)*.12,-.42+Math.cos(t*1.5)*.14,.2,-1.05+Math.sin(t*2.1)*.18,.02+Math.sin(t*2.2)*.03,Math.sin(t*.9)*.12,0,.03,-.05,.1],
  sit:t=>[-.04,Math.sin(t*.4)*.04,-.395,-.42,-.03,-.72,-.42,.03,-.72,.05,Math.sin(t*.45)*.2,-1.5,1.46,-1.46,1.4],
  read:t=>[.08,0,-.395,-.5,.1,-1.2,-.5,-.1,-1.2,.42,Math.sin(t*.3)*.05,-1.5,1.46,-1.46,1.4]};
