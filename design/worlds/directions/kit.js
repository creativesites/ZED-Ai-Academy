/* Shared kit: materials, shapes, prints and the one character rig all three directions use. */
const T = THREE;
const U = { bend:{value:0}, bz:{value:0}, lamps:{value:Array.from({length:6},()=>new T.Vector4(0,0,0,0))}, dusk:{value:0} };
const rng = s => () => { s|=0; s=s+0x6D2B79F5|0; let t=Math.imul(s^s>>>15,1|s); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)), lerp=(a,b,t)=>a+(b-a)*t;
const backOut=x=>{x=clamp(x);const c=1.4;return 1+(c+1)*(x-1)**3+c*(x-1)**2;};

/* World-space bend (rolling cloth), paper grain, rim light and lamp light live in one patch. */
function patch(m,{grain=0,rim=0,lamp=false,hull=0}={}){
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{bend:U.bend,bz:U.bz,lamps:U.lamps,dusk:U.dusk});
    s.vertexShader='uniform float bend,bz;varying vec3 vWP;\n'+s.vertexShader.replace('#include <project_vertex>',`
      ${hull?`transformed+=normalize(normal)*${hull.toFixed(3)};`:''}
      vec4 mvPosition=vec4(transformed,1.);
      vec4 wp=modelMatrix*mvPosition; vWP=wp.xyz; float dz=wp.z-bz; wp.y-=bend*dz*dz;
      mvPosition=viewMatrix*wp; gl_Position=projectionMatrix*mvPosition;`);
    s.fragmentShader='varying vec3 vWP;uniform vec4 lamps[6];uniform float dusk;float hs(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}\n'+s.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
        ${grain?`{vec3 q=floor(vWP*42.);float n=hs(q.xy+q.z*7.)*.6+hs(floor(vWP.xz*9.)+floor(vWP.y*9.))*.4;diffuseColor.rgb*=1.+${grain.toFixed(3)}*(n-.5);}`:''}
        ${lamp?`float L=0.;for(int i=0;i<6;i++){float d=distance(vWP.xz,lamps[i].xy);L+=lamps[i].w*pow(clamp(1.-d/lamps[i].z,0.,1.),.7);}L=clamp(L,0.,1.);
          float g=dot(diffuseColor.rgb,vec3(.3,.59,.11));vec3 base=diffuseColor.rgb;diffuseColor.rgb=mix(vec3(.17,.12,.30)+g*vec3(.34,.27,.50),base*1.06,mix(1.,L,dusk));`:''}`)
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
        ${rim?`totalEmissiveRadiance+=vec3(1.,.56,.62)*${rim.toFixed(2)}*pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.6);`:''}
        ${lamp?`totalEmissiveRadiance+=base*vec3(1.,.60,.30)*L*.36*dusk;`:''}`);
  };
  m.customProgramCacheKey=()=>[grain,rim,lamp,hull].join();
  return m;
}

/* A palette of cached materials. 'P','A','T' are the academy's primary, accent and trim. */
function Paint(style){
  const cache={},opt={paper:{grain:.10},cloth:{grain:.05},glow:{rim:.35,lamp:true}}[style];
  const f=(c,o={})=>{
    const k=c+JSON.stringify(o); if(cache[k])return cache[k];
    const m=o.glow?new T.MeshBasicMaterial({color:hex(c)}):new T.MeshLambertMaterial({color:hex(c),flatShading:!!o.flat,side:o.two?T.DoubleSide:T.FrontSide});
    if(o.map){m.map=o.map;m.color.set('#fff');}
    if(o.opacity){m.transparent=true;m.opacity=o.opacity;}
    m.userData.role=/^[PAT]$/.test(c)&&!o.map?c:null;
    return cache[k]=patch(m,o.glow?{}:{...opt,...(o.char?{grain:0}:{})});
  };
  f.brand={P:'#075BEB',A:'#FFB400',T:'#F000A8'};
  const hex=c=>f.brand[c]||c;
  f.set=b=>{f.brand=b;for(const k in cache){const m=cache[k];if(m.userData.role)m.color.set(b[m.userData.role]);}};
  f.style=style; return f;
}

/* Geometry */
const G={
  box:(w,h,d)=>new T.BoxGeometry(w,h,d),
  sph:(r,a=20,b=14)=>new T.SphereGeometry(r,a,b),
  ico:(r,d=1)=>new T.IcosahedronGeometry(r,d),
  cyl:(a,b,h,n=20)=>new T.CylinderGeometry(a,b,h,n),
  cap:(r,h)=>new T.CapsuleGeometry(r,h,5,12),
  tor:(r,t,arc=Math.PI*2,n=40)=>new T.TorusGeometry(r,t,8,n,arc),
  lathe:(p,n=24)=>new T.LatheGeometry(p.map(a=>new T.Vector2(a[0],a[1])),n),
  card:(shape,t=.08,holes=[])=>{holes.forEach(h=>shape.holes.push(h));return new T.ExtrudeGeometry(shape,{depth:t,bevelEnabled:false,curveSegments:10});},
  rbox:(w,h,d,r=.15)=>{const s=rr(-w/2+r*.0,0,w,h,r);const g=new T.ExtrudeGeometry(s,{depth:Math.max(.01,d-r*1.0),bevelEnabled:true,bevelSize:r*.5,bevelThickness:r*.5,bevelOffset:-r*.5,bevelSegments:3,curveSegments:6});g.translate(0,0,-(d-r)/2);return g;}
};
function rr(x,y,w,h,r){const s=new T.Shape();s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);return s;}
function arch(x,y,w,h){const s=new T.Shape();s.moveTo(x-w/2,y);s.lineTo(x+w/2,y);s.lineTo(x+w/2,y+h-w/2);s.absarc(x,y+h-w/2,w/2,0,Math.PI,false);s.lineTo(x-w/2,y);return s;}
function blob(n,r,j,seed,sy=1){const R=rng(seed),s=new T.Shape(),p=[];for(let i=0;i<n;i++){const a=i/n*Math.PI*2,q=r*(1-j/2+R()*j);p.push([Math.cos(a)*q,Math.sin(a)*q*sy]);}
  const m=i=>{const a=p[i%n],b=p[(i+1)%n];return[(a[0]+b[0])/2,(a[1]+b[1])/2];};s.moveTo(...m(n-1));
  for(let i=0;i<n;i++){const a=m(i+n-1),b=m(i),c=p[i];s.quadraticCurveTo(c[0]*1.18,c[1]*1.18,b[0],b[1]);}return s;}
function add(g,geo,mat,x=0,y=0,z=0,o={}){const m=new T.Mesh(geo,mat);m.position.set(x,y,z);if(o.r)m.rotation.set(...o.r);if(o.s)m.scale.set(...(Array.isArray(o.s)?o.s:[o.s,o.s,o.s]));m.castShadow=o.cast!==false;m.receiveShadow=true;g.add(m);return m;}
function grp(p,x=0,y=0,z=0,ry=0){const g=new T.Group();g.position.set(x,y,z);g.rotation.y=ry;p&&p.add(g);return g;}

/* Merge a finished prop into one mesh per material, which is what Godot would batch too. */
function bake(g){
  g.updateMatrixWorld(true);const inv=g.matrixWorld.clone().invert(),by=new Map();
  g.traverse(m=>{if(m.isMesh&&!m.userData.dyn){const k=m.material.uuid+m.castShadow;(by.get(k)||by.set(k,[]).get(k)).push(m);}});
  const out=[];
  for(const list of by.values()){
    const P=[],N=[],V=[];
    for(const m of list){const q=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();q.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,m.matrixWorld));
      const push=(a,b)=>{for(let i=0;i<b.length;i++)a.push(b[i]);};push(P,q.attributes.position.array);push(N,q.attributes.normal.array);
      q.attributes.uv?push(V,q.attributes.uv.array):push(V,new Float32Array(q.attributes.position.count*2));}
    const b=new T.BufferGeometry();b.setAttribute('position',new T.Float32BufferAttribute(P,3));b.setAttribute('normal',new T.Float32BufferAttribute(N,3));b.setAttribute('uv',new T.Float32BufferAttribute(V,2));
    const m=new T.Mesh(b,list[0].material);m.castShadow=list[0].castShadow;m.receiveShadow=true;out.push(m);list.forEach(x=>x.removeFromParent());
  }
  out.forEach(m=>g.add(m));return g;
}
function canvasTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');draw(x,w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;t.wrapS=t.wrapT=T.RepeatWrapping;t.redraw=d=>{x.clearRect(0,0,w,h);(d||draw)(x,w,h);t.needsUpdate=true;};return t;}

/* ---- The print engine: three inks in, a repeatable academy cloth out. ---- */
const MOTIFS={
  river(x,s,b){x.fillStyle=b.P;x.fillRect(0,0,s,s);x.lineCap='round';for(let k=-1;k<5;k++){for(const[c,w,o]of[[b.C,s*.13,0],[b.A,s*.065,0],[b.T,s*.022,s*.125]]){x.strokeStyle=c;x.lineWidth=w;x.beginPath();for(let i=-8;i<=72;i++){const X=i/64*s,Y=k*s/4+s/8+o+Math.sin(i/64*Math.PI*4)*s*.05;i==-8?x.moveTo(X,Y):x.lineTo(X,Y);}x.stroke();}}},
  sun(x,s,b){x.fillStyle=b.P;x.fillRect(0,0,s,s);const d=(cx,cy,r)=>{x.fillStyle=b.A;for(let i=0;i<16;i++){x.save();x.translate(cx,cy);x.rotate(i*Math.PI/8);x.beginPath();x.ellipse(r*.78,0,r*.26,r*.085,0,0,7);x.fill();x.restore();}for(const[q,c]of[[.5,b.C],[.4,b.T],[.22,b.C],[.1,b.P]]){x.fillStyle=c;x.beginPath();x.arc(cx,cy,r*q,0,7);x.fill();}};
    d(s/2,s/2,s*.4);for(const p of[[0,0],[s,0],[0,s],[s,s]])d(...p,s*.27);},
  maize(x,s,b){x.fillStyle=b.C;x.fillRect(0,0,s,s);const n=4,c=s/n;for(let i=0;i<n;i++)for(let j=-1;j<=n;j++){const X=i*c+c/2,Y=j*c+(i%2?c/2:0)+c/2;x.fillStyle=b.P;x.beginPath();x.ellipse(X,Y,c*.43,c*.47,0,0,7);x.fill();x.fillStyle=b.A;for(let u=-1;u<=1;u++)for(let v=-2;v<=2;v++){x.beginPath();x.ellipse(X+u*c*.17,Y+v*c*.14,c*.07,c*.055,0,0,7);x.fill();}x.fillStyle=b.T;x.beginPath();x.arc(X+c/2,Y+c/2,c*.07,0,7);x.fill();}},
  loom(x,s,b){const n=8,c=s/n;x.fillStyle=b.P;x.fillRect(0,0,s,s);for(let i=0;i<n;i++)for(let j=0;j<n;j++){const k=(i+j)%4,u=(i-j+n)%4;x.fillStyle=k==0?b.A:u==0?b.C:(k==2&&u==2)?b.T:b.P;x.beginPath();x.moveTo(i*c+c/2,j*c);x.lineTo(i*c+c,j*c+c/2);x.lineTo(i*c+c/2,j*c+c);x.lineTo(i*c,j*c+c/2);x.fill();}}
};

/* ---- Faces: eight moods drawn as few parameters, standing in for the ARKit shapes. ---- */
const MOODS={ // eyeOpen, eyeSmile, browLift, browTilt, mouthCurve, mouthOpen, look
  neutral:[1,0,0,0,.25,0,0],warm:[.95,.25,.1,0,.7,0,0],happy:[1,1,.3,0,1,.55,0],proud:[.75,.5,.35,-.1,.9,0,-.1],
  curious:[1.12,0,.6,.35,.2,.12,.15],surprised:[1.3,0,1,0,0,.8,0],concerned:[.95,0,.25,.8,-.6,0,0],encouraging:[1.05,.35,.5,.1,1,.3,0]};
function drawFace(x,s,p,look,blink=0,talk=0){
  const[eo,es,bl,bt,mc,mo0,lk]=p,mo=Math.max(mo0*(talk?.5:1),talk);x.clearRect(0,0,s,s);x.lineCap='round';x.lineJoin='round';
  const ink=look.ink;
  for(const d of[-1,1]){const ex=s*(.5+d*.19),ey=s*.47;
    x.fillStyle=look.blush;x.globalAlpha=.5;x.beginPath();x.ellipse(ex+d*s*.075,ey+s*.15,s*.07,s*.042,0,0,7);x.fill();x.globalAlpha=1;
    if(es>.8||blink){x.strokeStyle=ink;x.lineWidth=s*.03;x.beginPath();blink?(x.moveTo(ex-s*.05,ey),x.lineTo(ex+s*.05,ey)):x.arc(ex,ey+s*.035,s*.06,Math.PI*1.08,Math.PI*1.92);x.stroke();}
    else{const h=s*.075*eo;if(look.white){x.fillStyle='#fff';x.beginPath();x.ellipse(ex,ey,s*.074,h*1.12,0,0,7);x.fill();}
      x.fillStyle=ink;x.beginPath();x.ellipse(ex+lk*s*.1,ey+s*.004,s*(look.white?.058:.05),h*(look.white?.98:1.05),0,0,7);x.fill();
      x.fillStyle='#fff';x.beginPath();x.arc(ex+lk*s*.1+s*.017,ey-h*.36,s*.018,0,7);x.fill();}
    x.strokeStyle=look.brow;x.lineWidth=s*.026;const by=ey-s*.145-bl*s*.045;x.beginPath();x.moveTo(ex-d*s*.055,by-bt*s*.045);x.quadraticCurveTo(ex,by-s*.022,ex+d*s*.06,by+bt*s*.03+s*.008);x.stroke();}
  const my=s*.68,mw=s*.095;
  if(mo>.08){x.fillStyle='#5b1423';x.beginPath();x.moveTo(-mw+s/2,my);x.quadraticCurveTo(s/2,my-s*.02*(1-mc),s/2+mw,my);x.quadraticCurveTo(s/2,my+s*.24*mo,s/2-mw,my);x.fill();x.fillStyle='#fff';x.beginPath();x.moveTo(s/2-mw*.7,my+s*.002);x.lineTo(s/2+mw*.7,my+s*.002);x.quadraticCurveTo(s/2,my+s*.05,s/2-mw*.7,my);x.fill();}
  else{x.strokeStyle=ink;x.lineWidth=s*.026;x.beginPath();x.moveTo(s/2-mw,my-mc*s*.008);x.quadraticCurveTo(s/2,my+mc*s*.085,s/2+mw,my-mc*s*.008);x.stroke();}
}

/* ---- One rig, three finishes. ---- */
const POSES={ // Lux,Luz,Lfx, Rux,Ruz,Rfx, headX,headZ, drop, legs
  idle:t=>[.05,-.12,-.2,.05,.12,-.2,Math.sin(t*1.4)*.03,0,0,0],
  walk:(t,v=1)=>{const s=Math.sin(t*9);return[s*.75,-.1,-.45,-s*.75,.1,-.45,.03,0,-Math.abs(Math.cos(t*9))*.05,s*.75];},
  phone:t=>[-.75,.18,-1.25,-.85+Math.sin(t*13)*.03,-.22,-1.2+Math.sin(t*17)*.05,.34,0,0,0],
  wave:t=>[.05,-.12,-.2,-.25,2.45+Math.sin(t*9)*.28,-.25,-.05,.1,0,0],
  raise:t=>[.05,-.12,-.2,-.1,2.95,0,-.12,0,.03,0],
  celebrate:t=>[-.2,-2.6+Math.sin(t*9)*.2,-.2,-.2,2.6-Math.sin(t*9)*.2,-.2,-.14,0,Math.abs(Math.sin(t*7))*.24,0],
  think:t=>[-.55,.35,-1.0,-1.0,-.3,-1.75,.06,.13,0,0],
  explain:t=>[-.75+Math.sin(t*2.3)*.18,-.35,-.8,-1.0+Math.cos(t*2)*.2,.42,-.7+Math.sin(t*3)*.15,-.03,Math.sin(t*1.7)*.06,0,0],
  sit:t=>[-.55,-.05,-.7,-.55,.05,-.7,.08,0,-.42,1.5]
};
function person(paint,o={}){
  const st=paint.style,S={paper:{h:.36,b:1,w:1},cloth:{h:.335,b:1.12,w:.94},glow:{h:.44,b:.92,w:.98}}[st];
  o={skin:'#8a5433',hair:'#1c1420',style:'afro',top:'P',legs:'#27325c',shoes:'#fff',mood:'warm',...o};
  const flat=st=='paper',g=new T.Group(),body=grp(g),m=(c,q={})=>paint(c,{char:1,...q}),skin=m(o.skin),hair=m(o.hair,{flat}),top=o.map?paint('P',{map:o.map,char:1}):m(o.top,{flat}),trim=m('A',{flat}),pants=m(o.legs,{flat});
  const legH=.46*S.b,torH=.56*S.b,seg=flat?7:18,arms=[],legs=[],hipY=legH+.1;
  for(const d of[-1,1]){const l=grp(body,d*.125,hipY,0);add(l,G.cyl(.105,.085,legH,seg),pants,0,-legH/2,0);add(l,G.rbox(.2,.13,.32,.06),m(o.shoes,{flat:0}),0,-legH-.1,.05);legs.push(l);}
  const tor=grp(body,0,hipY,0);
  const prof=o.dress?[[.0,-.28],[.36,-.28],[.27,.05],[.2,.22],[.215,torH-.08],[.12,torH],[0,torH]]:[[0,-.06],[.2,-.06],[.255,.04],[.235,.25],[.225,torH-.1],[.12,torH],[0,torH]];
  add(tor,G.lathe(prof,flat?8:24),top,0,0,0,{s:[S.w,1,.82*S.w]});
  if(!o.map&&!o.plain)add(tor,G.tor(.15,.055),trim,0,torH-.03,-.02,{r:[Math.PI/2-.25,0,0],s:[1,.85,1]});
  if(o.coat){const w=m('#fff',{flat});add(tor,G.lathe([[.27,-.3],[.262,.1],[.25,torH-.12],[.14,torH+.01]],flat?8:24),paint('#fffdf8',{char:1,two:1}),0,0,-.015,{s:[S.w*1.03,1,.86]});add(tor,G.box(.13,torH*.85,.03),top,0,torH*.4,.215);}
  if(!o.dress&&!o.coat)add(tor,G.cyl(.065,.065,.02,18),m(o.map?'#fff6e6':'T'),.1,torH*.66,.192,{r:[Math.PI/2-.06,0,0]});
  if(o.pack){add(tor,G.rbox(.34,.42,.18,.09),m('A',{flat:0}),0,.07,-.27);add(tor,G.rbox(.24,.16,.08,.05),m('T',{flat:0}),0,.1,-.38);}
  for(const d of[-1,1]){const a=grp(tor,d*.225*S.w,torH-.1,0);add(a,G.cyl(.078,.07,.27,seg),o.coat?m('#fffdf8'):top,0,-.11,0);add(a,G.sph(.08,12,8),o.coat?m('#fffdf8'):top);
    const f=grp(a,0,-.25,0);add(f,G.cyl(.062,.055,.2,seg),o.coat?m('#fffdf8'):top,0,-.09,0);add(f,G.sph(.068,12,8),skin,0,-.23,0);arms.push([a,f]);}
  const phone=grp(arms[1][1],-.04,-.29,.06);add(phone,G.rbox(.13,.22,.03,.03),m('#1c1420'));add(phone,G.box(.105,.18,.005),paint('#bff2ff',{glow:1}),0,.11,-.02);phone.rotation.x=1.2;phone.visible=false;
  const hr=S.h,head=grp(tor,0,torH+.02,0);add(head,G.cyl(.075,.085,.12,12),skin,0,0,0);
  const sk=grp(head,0,hr*.93,0);add(sk,G.sph(hr,28,20),skin,0,0,0,{s:[.96,1,.92]});for(const d of[-1,1])add(sk,G.sph(hr*.2,10,8),skin,d*hr*.93,-hr*.06,0);add(sk,G.sph(hr*.1,10,8),skin,0,-hr*.12,hr*.92).userData.plain=1;
  const cap=(k=1.07,th=1.5,rx=-.42)=>add(sk,new T.SphereGeometry(hr*k,flat?10:26,flat?7:16,0,Math.PI*2,0,th),hair,0,hr*.03,-hr*.03,{r:[rx,0,0],s:[.98,1,.97]});
  if(o.style=='afro'){cap(1.08);const R=rng(7);for(let i=0;i<15;i++){const a=i/15*Math.PI*2;add(sk,flat?G.ico(hr*.5,0):G.sph(hr*.46,14,10),hair,Math.cos(a)*hr*.72,hr*(.62+.18*Math.sin(a*3)),-hr*.28+Math.sin(a)*hr*.52);}add(sk,flat?G.ico(hr*.85,1):G.sph(hr*.85),hair,0,hr*.62,-hr*.22);}
  if(o.style=='puffs'){cap(1.06,1.45);for(const d of[-1,1]){add(sk,flat?G.ico(hr*.5,1):G.sph(hr*.5),hair,d*hr*.8,hr*.82,-hr*.2);add(sk,G.tor(hr*.24,hr*.07),trim,d*hr*.6,hr*.6,-hr*.16,{r:[.9,d*.8,0]});}}
  if(o.style=='fade'){cap(1.06,1.25,-.32);add(sk,G.cyl(hr*.74,hr*.92,hr*.42,flat?9:24),hair,0,hr*.8,-hr*.12,{r:[-.16,0,0]});}
  if(o.style=='locs'){cap(1.08,1.5);for(let i=0;i<13;i++){const a=Math.PI*(.98+i/12*1.04);add(sk,G.cap(hr*.13,hr*1.0),hair,Math.cos(a)*hr*.98,-hr*.32,Math.sin(a)*hr*.88+.02);}}
  if(o.style=='bun'){cap(1.06,1.5);add(sk,flat?G.ico(hr*.46,1):G.sph(hr*.46),hair,0,hr*1.05,-hr*.42);}
  if(o.style=='wrap'||o.style=='hijab'){const w=o.wrap?paint('P',{map:o.wrap,char:1}):m(o.wrapc||'T',{flat});add(sk,new T.SphereGeometry(hr*1.11,flat?12:28,16,0,7,0,1.5),w,0,hr*.05,-hr*.05,{r:[-.42,0,0]});
    if(o.style=='wrap'){add(sk,G.sph(hr*.52),w,0,hr*.98,-hr*.35,{s:[1.15,.75,1]});add(sk,G.tor(hr*.42,hr*.13),w,0,hr*.86,-hr*.1,{r:[1.2,0,.2]});}else{add(sk,G.lathe([[hr*1.05,.1],[hr*1.12,-hr*.4],[hr*.95,-hr*1.15],[hr*.6,-hr*1.2]]),paint(o.wrapc||'T',{char:1,two:1}),0,0,-hr*.32,{s:[.98,1,.85]});}}
  const look={ink:'#1d1220',brow:o.hair=='#e9e2d8'?'#cfc4b6':'#1d1220',blush:{paper:'#ff6f61',cloth:'#c9482f',glow:'#ff7d9e'}[st],white:st!='glow'};
  const FS=256,fc=document.createElement('canvas');fc.width=fc.height=FS;const fx=fc.getContext('2d'),ft=new T.CanvasTexture(fc);ft.colorSpace=T.SRGBColorSpace;
  const fm=patch(new T.MeshBasicMaterial({map:ft,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));
  const face=new T.Mesh(new T.SphereGeometry(hr*1.012,24,18,Math.PI/2-.98,1.96,.68,1.75),fm);face.scale.set(.96,1,.92);face.renderOrder=2;sk.add(face);
  if(o.glasses)for(const d of[-1,1]){add(sk,G.tor(hr*.27,hr*.035,7,24),m('T'),d*hr*.36,hr*.06,hr*.93,{r:[0,d*.36,0]}).userData.plain=1;}
  if(o.lantern){const l=grp(arms[0][1],0,-.3,.02);add(l,G.sph(.12,14,10),paint('#ffd48a',{glow:1}),0,-.14,0);add(l,G.cyl(.05,.05,.03),m('A'),0,-.03,0);halo(l,0,-.14,0,1.1,'#ffb765',.8);}
  if(st=='paper'){ // the cut-out border: one inverted hull, like a sticker trimmed from a sheet
    const hm=patch(new T.MeshBasicMaterial({color:'#fffdf6',side:T.BackSide,polygonOffset:true,polygonOffsetFactor:6,polygonOffsetUnits:900}),{hull:.032});const l=[];g.traverse(q=>q.isMesh&&q!==face&&!q.userData.plain&&l.push(q));l.forEach(q=>{const h=new T.Mesh(q.geometry,hm);h.position.copy(q.position);h.rotation.copy(q.rotation);h.scale.copy(q.scale);q.parent.add(h);});}
  for(const l of legs)bake(l);const keep=[...arms.flat(),head];keep.forEach(k=>k.removeFromParent());bake(tor);
  arms.forEach(([a,f])=>{f.removeFromParent();bake(a);phone.removeFromParent();});
  arms.forEach(([a,f],i)=>{bake(f);tor.add(a);a.add(f);if(i==1)f.add(phone);});
  sk.remove(face);bake(head);tor.add(head);const fw=grp(head,0,hr*.93,0);fw.add(face);
  let mood=o.mood,blinkT=2+Math.random()*3,cur=POSES.idle(0),last='';
  const api={g,head,mood:v=>{mood=v;last='';},pose:'idle',talk:false,tall:hipY+torH+hr*2.1,
    tick(t,dt){
      const p=POSES[api.pose](t+(o.off||0)),k=1-Math.exp(-dt*(api.pose=='walk'?24:11));for(let i=0;i<10;i++)cur[i]=lerp(cur[i],p[i],k);
      const sit=api.pose=='sit';arms[0][0].rotation.set(cur[0],0,cur[1]);arms[0][1].rotation.x=cur[2];arms[1][0].rotation.set(cur[3],0,cur[4]);arms[1][1].rotation.x=cur[5];
      head.rotation.set(cur[6],0,cur[7]);body.position.y=cur[8];legs[0].rotation.x=sit?-cur[9]:cur[9];legs[1].rotation.x=-cur[9];
      phone.visible=api.pose=='phone';tor.scale.y=1+Math.sin(t*1.8+(o.off||0))*.008;
      blinkT-=dt;const bl=blinkT<.12;if(blinkT<0)blinkT=2.5+Math.random()*3;const tk=api.talk?Math.round((.25+.6*Math.abs(Math.sin(t*8)*Math.sin(t*5.3)))*6)/6:0,key=mood+bl+tk;
      if(key!=last){last=key;drawFace(fx,FS,MOODS[mood],look,bl,tk);ft.needsUpdate=true;}
    }};
  api.tick(0,1);return api;
}
let haloTex;
function halo(g,x,y,z,s,c,op=1){haloTex=haloTex||canvasTex(128,128,(q,w)=>{const r=q.createRadialGradient(w/2,w/2,0,w/2,w/2,w/2);r.addColorStop(0,'rgba(255,255,255,.85)');r.addColorStop(.25,'rgba(255,255,255,.32)');r.addColorStop(1,'rgba(255,255,255,0)');q.fillStyle=r;q.fillRect(0,0,w,w);});
  const m=new T.Sprite(new T.SpriteMaterial({map:haloTex,color:c,transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity:op}));m.position.set(x,y,z);m.scale.set(s,s,1);m.userData.op=op;g.add(m);return m;}
const CAST=[{skin:'#6b3f28',style:'puffs',hair:'#1a1220',pack:1,legs:'#27325c'},{skin:'#9a6240',style:'fade',legs:'#3d3a4f',off:2},{skin:'#4f2d1f',style:'locs',top:'A',plain:1,legs:'#2c2440',off:4},{skin:'#c68a5e',style:'hijab',top:'P',wrapc:'T',dress:1,off:6,legs:'#30294d'},{skin:'#7a4a30',style:'bun',top:'T',plain:1,pack:1,legs:'#27325c',glasses:1,off:8},{skin:'#e0ab83',style:'fade',hair:'#4a2c1c',top:'P',legs:'#5a4632',off:9}];
