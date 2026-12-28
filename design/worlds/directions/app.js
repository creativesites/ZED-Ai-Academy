{
const $=s=>document.querySelector(s),still=matchMedia('(prefers-reduced-motion: reduce)');
let dir='cloth',acad=ACADEMIES[0],motif='river',levers={paper:1,glow:.62},ui='hud',tutorMood='warm',studentPose='phone';
const lum=h=>{const c=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(v=>v<=.03928?v/12.92:((v+.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2];};
const on=h=>lum(h)>.3?'#1a1440':'#ffffff';
let R1,R2,ok=true;
try{R1=new T.WebGLRenderer({canvas:$('#world'),antialias:true,powerPreference:'high-performance'});R2=new T.WebGLRenderer({canvas:$('#people'),antialias:true,alpha:true});}catch(e){ok=false;$('#load').textContent='This browser can’t show 3D. The screens below still work.';}
let dpr=Math.min(devicePixelRatio||1,1.75);
for(const r of ok?[R1,R2]:[]){r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;r.setPixelRatio(dpr);}
const emb=new T.TextureLoader().load(EMBLEM);emb.colorSpace=T.SRGBColorSpace;
const cam=new T.PerspectiveCamera(33,1,.5,140),scene=new T.Scene(),cScene=new T.Scene(),cCam=new T.PerspectiveCamera(24,1,.1,60);
const worlds={};let W,me,cast,pos=[0,0],path=[],face=0,emote=null,emoteT=0,near=null,focus=new T.Vector3(),zoom=1,shift=0,flat=0;
const ptr=ok&&(()=>{const g=new T.Group(),m=new T.Mesh(new T.RingGeometry(.3,.44,36),new T.MeshBasicMaterial({color:'#fff',transparent:true,depthWrite:false}));m.rotation.x=-Math.PI/2;g.add(m);g.visible=false;scene.add(g);return g;})();

function load(d){
  if(worlds[d])return worlds[d];
  const w=DIR[d].build(emb);
  w.me=person(w.paint,{skin:'#7a4a2e',style:'afro',pack:1,legs:'#27325c',...(d=='cloth'?{}:{})});w.group.add(w.me.g);
  const cg=new T.Group();lights(cg,...({paper:['#fdf6ff','#7f9ac8',1.9,'#fff0d2',2.3],cloth:['#ffe9c9','#7a4a9a',1.7,'#ffd9a0',2.7],glow:['#c9b0ff','#ff8f7a',1.7,'#ffc9a5',1.7]}[d]),[-5,8,7],5);
  const mk=(x,o,s=1)=>{const p=person(w.paint,o);p.g.position.x=x;p.g.scale.setScalar(s);cg.add(p.g);return p;};
  const elder={skin:'#5f3724',hair:'#e9e2d8',style:'bun',top:'P',dress:1,plain:1,glasses:1,mood:'warm',legs:'#5f3724'};
  w.cast=[mk(-1.55,{skin:'#7a4a2e',style:'afro',pack:1,legs:'#27325c',mood:'happy'}),mk(0,d=='cloth'?{...elder,style:'wrap',map:w.garment,wrap:w.garment,plain:0}:{...elder,lantern:d=='glow'},1.1),mk(1.55,{skin:'#b57a50',style:d=='cloth'?'hijab':'fade',wrapc:'A',top:'T',coat:1,plain:1,legs:'#33405f',mood:'curious',off:3})];
  const floor=new T.Mesh(new T.CircleGeometry(7,40),new T.ShadowMaterial({opacity:.35}));floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;cg.add(floor);w.castGroup=cg;
  return worlds[d]=w;
}
function applyBrand(){
  const b=document.body.style;b.setProperty('--P',acad.P);b.setProperty('--A',acad.A);b.setProperty('--T',acad.T);b.setProperty('--onP',on(acad.P));b.setProperty('--onA',on(acad.A));
  const url=m=>{const c=document.createElement('canvas');c.width=c.height=160;MOTIFS[m](c.getContext('2d'),160,{...acad,C:'#fff4dd'});return`url(${c.toDataURL()})`;};
  b.setProperty('--print',url(motif));Object.keys(MOTIFS).forEach((m,i)=>b.setProperty('--print'+i,url(m)));
  if(W){W.brand(acad);W.motif&&W.motif(motif);}
}
function panel(){
  const D=DIR[dir],L=D.lever;
  $('#panel').innerHTML=`<h2>${D.n}</h2><p>${D.idea}</p><div><span class="lbl">${L.l}</span>${L.motifs?`<div class="mot">${Object.keys(MOTIFS).map((m,i)=>`<button data-motif="${m}" aria-pressed="${m==motif}" style="background-image:var(--print${i})"><b>${m[0].toUpperCase()+m.slice(1)}</b></button>`).join('')}</div>`:`<input type="range" id="lever" min="0" max="1" step="0.01" value="${levers[dir]}" aria-label="${L.l}"><div class="lev"><span>${L.a}</span><span>${L.b}</span></div>`}</div>
  <div><span class="lbl">Try another academy</span><div class="acads">${ACADEMIES.map(a=>`<button data-acad="${a.id}" aria-pressed="${a==acad}"><i style="background:conic-gradient(${a.P} 0 50%,${a.A} 0 78%,${a.T} 0)"></i>${a.n}</button>`).join('')}</div></div><p class="note">Academies, people and classes are samples.</p>`;
}
function copy(){
  const D=DIR[dir];
  $('#rules').innerHTML=`<h2>${D.head}</h2><div class="ruleg">${D.rules.map(r=>`<div><h3>${r[0]}</h3><p>${r[1]}</p></div>`).join('')}</div>`;
  $('#castline').textContent=D.cast;$('#uiline').textContent=D.ui;
  $('#phones').innerHTML=SCREENS(dir).map(s=>`<figure><div class="device"><div class="screen">${s[2]}</div></div><figcaption><b>${s[0]}</b>${s[1]}</figcaption></figure>`).join('');
  $('#swatches').innerHTML=D.pal.map(p=>`<div style="background:${p[1]};color:${p[2]}"><b>${p[0]}</b>${p[1]}</div>`).join('');
}
function hud(){$('#hud').innerHTML=hudHTML(dir,acad);}
function show(v,tab){ui=v;$('#hud').classList.toggle('off',v!='hud');$('#over').innerHTML=v=='phone'?phoneHTML(tab):v=='lesson'?lessonHTML():v=='classic'?classicHTML()+`<button class="pill" data-do="close" style="position:absolute;right:14px;bottom:92px;background:var(--ink);color:var(--field)">${ic('map')}Back to 3D</button>`:'';if(W)W.tutor.talk=v=='lesson';if(v=='lesson')setTimeout(()=>{if(W&&ui=='lesson')W.tutor.talk=false;},3500);path=[];}
function select(d,push){
  dir=d;document.body.className=d;document.querySelectorAll('#tabs button').forEach(b=>b.setAttribute('aria-selected',b.dataset.dir==d));
  if(push)history.replaceState(null,'','#'+DIR[d].hash);
  panel();copy();hud();show('hud');applyBrand();
  if(!ok)return;$('#load').hidden=!!worlds[d];
  setTimeout(()=>{if(dir!=d)return;const w=load(d);if(W){scene.remove(W.group);cScene.remove(W.castGroup);}W=w;me=w.me;scene.add(W.group);cScene.add(W.castGroup);scene.background=typeof W.bg=='string'?new T.Color(W.bg):W.bg;
    W.brand(acad);W.motif&&W.motif(motif);if(d in levers)W.lever(levers[d]);pos=[...W.start];path=[];face=0;focus.set(pos[0],1,pos[1]);$('#load').hidden=true;},worlds[d]?0:60);
}
$('#tabs').innerHTML=Object.entries(DIR).map(([k,D])=>`<button role="tab" data-dir="${k}" style="background-image:url(${D.hash}.jpg)"><span><b>${D.n}</b><small>${D.s}</small></span></button>`).join('');
$('#moods').innerHTML=Object.keys(MOODS).map(m=>`<button data-mood="${m}" aria-pressed="${m==tutorMood}">${m}</button>`).join('');
$('#poses').innerHTML=[['phone','Text a friend'],['wave','Wave'],['raise','Raise hand'],['celebrate','Celebrate'],['think','Think'],['walk','Walk']].map(p=>`<button data-pose="${p[0]}" aria-pressed="${p[0]==studentPose}">${p[1]}</button>`).join('');
$('#choose').innerHTML=`<h2>How the three compare</h2><div class="cmp">${Object.values(DIR).map(D=>`<div><img src="${D.hash}.jpg" alt="${D.n} campus" loading="lazy"><h3>${D.n}</h3><dl><dt>Best at</dt><dd>${D.cmp[0]}</dd><dt>Weakest at</dt><dd>${D.cmp[1]}</dd><dt>Cost to build and run</dt><dd>${D.cmp[2]}</dd></dl></div>`).join('')}</div>
<div class="pick"><div><h2>I’d build Woven</h2><p>It’s the only one that solves your hardest problem, which is hundreds of academies that each need to feel like themselves. One print system does that from three colours and a motif.</p><p>It also belongs to where you’re starting. A campus with jacarandas, breeze-blocks and printed cloth is something a global competitor is unlikely to make.</p></div><div><h3 style="margin-bottom:12px">Then borrow the best idea from each of the others</h3><ul><li><b>From Pop-Up, the fold.</b> The cloth lies flat for Classic 2D and rises into the campus for 3D, using the same hinge.</li><li><b>From Lamplight, the lamps.</b> In the evening, windows light up for the topics you’ve mastered.</li><li><b>Keep one character rig.</b> All three worlds here already share it, so changing your mind later costs materials, not animation.</li></ul></div></div>`;

const press=(sel,b)=>document.querySelectorAll(sel).forEach(q=>q.setAttribute('aria-pressed',q===b));
const doEmote=e=>{emote=e;emoteT=2.6;path=[];face=0;if(e=='wave')W&&W.people.forEach(p=>{if(Math.hypot(p.g.position.x-pos[0],p.g.position.z-pos[1])<5)p.back=2.6;});};
const caption=(t,ms=3200)=>{const c=$('#cap');if(!c)return;c.hidden=false;c.textContent=t;clearTimeout(caption.t);caption.t=setTimeout(()=>c.hidden=true,ms);};
const PLACES=['Learning Centre','Tutor Pavilion','Library'];
const travel=n=>{const i=PLACES.indexOf(n);let p=i>=0?W.spots[i]:n=='Garden Lab'?W.spots[W.spots.length-1]:null;const q=p?[p.x,p.z+1]:W.name=='glow'?[-10.5,12]:[-7.5,-6.4];pos=q;path=[];show('hud');caption(`You’re at the ${n}`);};
document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;const D=b.dataset,live=b.closest('#screen');
  if(D.dir)return select(D.dir,1);
  if(D.acad){acad=ACADEMIES.find(a=>a.id==D.acad);press('[data-acad]',b);applyBrand();hud();return;}
  if(D.motif){motif=D.motif;press('[data-motif]',b);applyBrand();return;}
  if(D.mood){tutorMood=D.mood;press('[data-mood]',b);return;}
  if(D.pose){studentPose=D.pose;press('[data-pose]',b);return;}
  if(D.app){const s=b.closest('.sheet'),h=phoneHTML(D.app);if(live)show('phone',D.app);else s.parentNode.innerHTML=h;return;}
  if(D.opt){const s=b.closest('.sheet');s.querySelectorAll('.opt').forEach(o=>o.className='opt');b.classList.add(D.opt);s.querySelector('[data-fb]').textContent=D.opt=='ok'?'Yes. Those are chloroplasts, and they trap sunlight.':'Not that one. Look for the green parts.';if(live&&W){W.tutor.mood(D.opt=='ok'?'proud':'encouraging');if(D.opt=='ok')emote='celebrate',emoteT=2.4;}return;}
  if(!live||!W)return;
  if(D.emote){$('#wheel').hidden=true;return doEmote(D.emote);}
  switch(D.do){
    case'phone':return show('phone','cal');
    case'close':if(ui=='classic'&&dir=='paper')setLever(1);W.tutor.mood('warm');return show('hud');
    case'wheel':return void($('#wheel').hidden=!$('#wheel').hidden);
    case'classic':if(dir=='paper'&&!still.matches){setLever(0);setTimeout(()=>levers.paper<.05&&show('classic'),1500);}else show('classic');return;
    case'voice':b.classList.toggle('on');return caption(b.classList.contains('on')?'Listening. Try “take me to the library”.':'Mic off');
    case'teleport':return travel('Lecture Hall');
    case'go':return travel(D.to);
    case'say':W.tutor.talk=true;setTimeout(()=>W.tutor.talk=false,3000);return;
    case'prompt':if(!near)return;if(near.a=='wave'){doEmote('wave');return caption('Chipo waved back');}return show(near.a,'squad');
  }
});
let levT=null;function setLever(v){levT=v;levers[dir]=v;const l=$('#lever');if(l)l.value=v;}
document.addEventListener('input',e=>{if(e.target.id=='lever'){levT=null;cur[dir]=levers[dir]=+e.target.value;W&&W.lever(levers[dir]);if(ui=='classic')show('hud');}});
const cur={paper:1,glow:.62};

/* tap to walk: march the ray against the bent ground */
const ray=new T.Raycaster(),v2=new T.Vector2();
$('#world').addEventListener('click',e=>{if(!W||ui!='hud'||W.flat()>.5)return;const r=e.target.getBoundingClientRect();v2.set((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2);ray.setFromCamera(v2,cam);
  const o=ray.ray.origin,d=ray.ray.direction;for(let s=0;s<90;s+=.1){const x=o.x+d.x*s,y=o.y+d.y*s,z=o.z+d.z*s;if(y<=-W.bend*(z-U.bz.value)**2){walk([x,z]);return;}}});
function free(p){if(!W.ok(...p))return false;return true;}
function walk(p){const q=W.route?W.route(pos,p):[[clamp(p[0],-18,18),clamp(p[1],-9,14)]];path=q;emote=null;const e=q[q.length-1];ptr.position.set(e[0],.06,e[1]);ptr.visible=true;ptr.userData.t=0;$('#world').focus({preventScroll:true});}
const keys={};addEventListener('keydown',e=>{if(e.target.matches('input'))return;const a=document.activeElement===$('#world');if(/^Arrow/.test(e.key)&&!a)return;keys[e.key.toLowerCase()]=1;if(a&&/^Arrow/.test(e.key))e.preventDefault();});addEventListener('keyup',e=>delete keys[e.key.toLowerCase()]);addEventListener('blur',()=>{for(const k in keys)delete keys[k];});

function step(dt,t){
  let vx=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0),vz=(keys.s||keys.arrowdown?1:0)-(keys.w||keys.arrowup?1:0),mv=false;
  if(ui!='hud')vx=vz=0;
  if(vx||vz){path=[];ptr.visible=false;}else if(path.length){vx=path[0][0]-pos[0];vz=path[0][1]-pos[1];if(Math.hypot(vx,vz)<.14){path.shift();vx=vz=0;if(!path.length)ptr.visible=false;}}
  const L=Math.hypot(vx,vz);
  if(L>.01){const s=Math.min(4.6*dt,path.length?L:9);let n=[pos[0]+vx/L*s,pos[1]+vz/L*s];
    for(const[x,z,r]of W.solids){const d=Math.hypot(n[0]-x,n[1]-z),q=r+.35;if(d<q){const a=Math.atan2(n[1]-z,n[0]-x)+(path.length?.03:0);n=[x+Math.cos(a)*q,z+Math.sin(a)*q];if(path.length==1&&Math.hypot(path[0][0]-x,path[0][1]-z)<q+.2)path=[];}}
    if(free(n)){mv=Math.hypot(n[0]-pos[0],n[1]-pos[1])>s*.2;pos=n;}else if(free([n[0],pos[1]]))pos=[n[0],pos[1]],mv=true;else if(free([pos[0],n[1]]))pos=[pos[0],n[1]],mv=true;else path=[];
    const a=Math.atan2(vx,vz);face+=Math.atan2(Math.sin(a-face),Math.cos(a-face))*(1-Math.exp(-dt*12));emote=null;}
  if(emote&&(emoteT-=dt)<0)emote=null;
  if(ui=='phone')face+=(0.25-face)*(1-Math.exp(-dt*8));
  me.pose=ui=='phone'?'phone':emote||(mv?'walk':'idle');me.mood(emote=='celebrate'||emote=='wave'?'happy':'warm');
  me.g.position.set(pos[0],W.height?W.height(...pos):0,pos[1]);me.g.rotation.y=face;me.g.scale.setScalar(1.06);
  const fl=W.flat();for(const p of[me,W.tutor,...W.people]){p.g.rotation.x=-fl*Math.PI/2*.97;p.g.rotation.order='XYZ';if(fl>.02)p.g.rotation.y*=1-fl;else if(p.ry!==undefined)p.g.rotation.y=p.ry;}
  W.people.forEach(p=>{if(p.back>0){p.back-=dt;p.pose='wave';p.mood('happy');}else p.pose=p.base;p.tick(t,dt);});
  me.g.visible=ui!='lesson';W.tutor.g.rotation.y=ui=='lesson'?.12:.5*(1-fl);me.tick(t,dt);W.tutor.tick(t,dt);
  if(levT!==null&&dir in cur){cur[dir]+=clamp(levT-cur[dir],-dt*.85,dt*.85);if(still.matches)cur[dir]=levT;W.lever(cur[dir]);if(cur[dir]==levT)levT=null;}
  if(ptr.visible){ptr.userData.t+=dt;ptr.scale.setScalar(1+.18*Math.sin(ptr.userData.t*7));}
  W.tick(still.matches?0:t,dt);
}
const v3=new T.Vector3();
function view(dt){
  const c=$('#world'),dv=$('#device').getBoundingClientRect(),r=$('#stage').getBoundingClientRect(),w=r.width,h=r.height;
  if(c._w!=w||c._h!=h||c._d!=dpr){R1.setPixelRatio(dpr);R1.setSize(w,h,false);c._w=w;c._h=h;c._d=dpr;}
  const k=1-Math.exp(-dt*5),fl=W.flat(),tz=ui=='phone'?.47:ui=='lesson'?.42:1,ts=ui=='phone'?.325:ui=='lesson'?.325:0;
  zoom=lerp(zoom,tz,k);shift=lerp(shift,ts,k);
  const tg=ui=='lesson'?W.tutor.g.position:me.g.position,close=clamp((1-zoom)/.6);
  v3.set(tg.x*(1-fl),lerp(1.1,1.35,close),(tg.z-.8*(1-close))*(1-fl)+fl*.6);focus.lerp(v3,ui=='hud'?1-Math.exp(-dt*6):k);
  const o=W.cam.off,z=lerp(zoom,2.75,fl);
  cam.position.set(focus.x+o[0]*z,lerp(o[1]*zoom*lerp(1,.42,close),58,fl)+focus.y*close,focus.z+lerp(o[2]*zoom,.6,fl));
  cam.fov=2*Math.atan(Math.tan(W.cam.fov*Math.PI/360)*h/dv.height)*180/Math.PI;cam.aspect=w/h;
  const cx=dv.left+dv.width/2-r.left,cy=dv.top+dv.height/2-r.top;cam.setViewOffset(w,h,w/2-cx,h/2-cy+shift*dv.height,w,h);
  cam.lookAt(focus);cam.updateMatrixWorld();
  U.bz.value=focus.z+1;U.bend.value=W.bend;U.dusk.value=1;
  W.sun.position.set(focus.x*.6-14,22,focus.z*.6+14);W.sun.target.position.set(focus.x*.6,0,focus.z*.6);
  // prompt follows the nearest station
  near=null;let b=2.7;if(ui=='hud'&&fl<.1&&!path.length)for(const s of W.spots){const d=Math.hypot(s.x-pos[0],s.z-pos[1]);if(d<b){b=d;near=s;}}
  const p=$('#prompt');if(p){p.hidden=!near;if(near){if(p.textContent!=near.t)p.textContent=near.t;v3.set(near.x,near.y,near.z);v3.y-=W.bend*(near.z-U.bz.value)**2;v3.project(cam);const hw=p.offsetWidth/2+8,W1=dv.width-22,x=(v3.x+1)/2*w-(dv.left+11-r.left),y=(1-v3.y)/2*h-(dv.top+11-r.top);p.style.left=clamp(x,hw,W1-hw)+'px';p.style.top=clamp(y,190,dv.height*.6)+'px';}}
  $('#hud').style.opacity=ui=='hud'&&fl>.3?0:'';$('#hud').style.visibility=ui=='hud'&&fl>.3?'hidden':'';
  R1.render(scene,cam);
}
function drawCast(t,dt){
  const c=$('#people'),w=c.clientWidth,h=c.clientHeight;if(c._w!=w||c._h!=h){R2.setSize(w,h,false);c._w=w;c._h=h;}
  const need=5.0/ (w/h)/2;const dist=Math.max(2.75/2,need)/Math.tan(12*Math.PI/180);cCam.aspect=w/h;cCam.position.set(0,1.6,dist);cCam.lookAt(0,1.24,0);cCam.updateProjectionMatrix();
  const[a,b,n]=W.cast;a.pose=studentPose;b.pose='explain';n.pose='idle';b.mood(tutorMood);a.mood(studentPose=='think'?'curious':studentPose=='phone'?'warm':'happy');a.g.rotation.y=studentPose=='walk'?.9:.28;b.g.rotation.y=Math.sin(t*.5)*.1;n.g.rotation.y=-.3;
  W.cast.forEach(p=>p.tick(t,dt));U.bend.value=0;U.dusk.value=0;R2.render(cScene,cCam);
}
const vis={};if('IntersectionObserver'in window){const io=new IntersectionObserver(es=>es.forEach(e=>vis[e.target.id]=e.isIntersecting));io.observe($('#stage'));io.observe($('#cast'));}
let last=0,slow=0,n=0;
function frame(now){
  requestAnimationFrame(frame);const raw=(now-last)/1000;last=now;if(!W)return;const dt=Math.min(raw,.05),t=now/1000;
  if(raw<.3&&!document.hidden){slow=slow*.95+raw*.05;if(++n>80&&slow>.034&&dpr>1){dpr=Math.max(1,dpr-.35);n=0;}}
  if(vis.stage!==false){step(dt,t);view(dt);}
  if(vis.cast){drawCast(t,dt);}
}
const fromHash=()=>Object.keys(DIR).find(k=>'#'+DIR[k].hash==location.hash);
addEventListener('hashchange',()=>{const d=fromHash();d&&d!=dir&&select(d);});
select(fromHash()||'cloth');
document.fonts&&document.fonts.ready.then(()=>W&&W.brand(acad));
if(ok)requestAnimationFrame(frame);
window.csStudio={get info(){return R1.info.render;},get W(){return W;},scene,R1,go:(x,z)=>{pos=[x,z];path=[];},still(p,l,f,w,h){const c=new T.PerspectiveCamera(f,w/h,.5,160);c.position.set(...p);c.lookAt(...l);R1.setPixelRatio(1);R1.setSize(w,h,false);ptr.visible=false;U.bz.value=1;U.bend.value=W.bend;U.dusk.value=1;R1.render(scene,c);const u=$('#world').toDataURL('image/jpeg',.86);$('#world')._w=0;return u;},cur};
}
