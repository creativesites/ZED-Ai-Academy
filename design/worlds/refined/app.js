{
const $=s=>document.querySelector(s),$$=s=>document.querySelectorAll(s),still=matchMedia('(prefers-reduced-motion: reduce)');
let dir='day',acad=0,ui='hud',lev={day:DIR.day.v,object:1,night:DIR.night.v},W=null,me,pos=[0,0],path=[],face=PI,emote=null,emT=0,near=null,sitting=null,yaw=0,pit=0,zoom=1,shift=0,floorY=0,ripI=0,ripD=0,full=false;
const PL=loadPeople();PL.catch(()=>$('#load').textContent='The people didn’t load. Try reloading the page.');
const worlds={},scene=new T.Scene(),cam=new T.PerspectiveCamera(32,1,.1,200),cam2=new T.PerspectiveCamera(),focus=new T.Vector3(),v=new T.Vector3();scene.fog=new T.Fog('#ccc',30,60);cam2.matrixAutoUpdate=false;cam2.matrixWorldAutoUpdate=false;
let R1,R2,ok=true,dpr=Math.min(devicePixelRatio||1,1.75);
try{R1=new T.WebGLRenderer({canvas:$('#world'),antialias:true,powerPreference:'high-performance'});R2=new T.WebGLRenderer({canvas:$('#people'),antialias:true});}catch(e){ok=false;$('#load').textContent='This browser can’t show 3D. The screens below still work.';}
for(const r of ok?[R1,R2]:[]){r.shadowMap.enabled=true;r.shadowMap.type=T.VSMShadowMap;r.toneMapping=T.ACESFilmicToneMapping;r.setPixelRatio(dpr);}
const RT=new T.WebGLRenderTarget(8,8,{type:T.HalfFloatType,samples:2});U.refl.value=RT.texture;
const mark=new T.TextureLoader().load(MARK);mark.colorSpace=T.SRGBColorSpace;mark.anisotropy=8;
const marker=ok&&add(scene,G.ring(.2,.225,.004,0,PI*2,40),new T.MeshBasicMaterial({color:'#fff',transparent:true,opacity:.8,depthWrite:false}),0,0,0,{cast:false,recv:false});if(marker)marker.visible=false;

/* sound: quiet, synthesised, off until asked for */
let AC,amb,snd=false;const nb=()=>{const b=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate),d=b.getChannelData(0);let l=0;for(let i=0;i<d.length;i++){l=l*.98+(Math.random()*2-1)*.02;d[i]=l*4;}return b;};
function soundOn(on){snd=on;if(on&&!AC){AC=new(window.AudioContext||window.webkitAudioContext)();const s=AC.createBufferSource(),f=AC.createBiquadFilter();amb=AC.createGain();s.buffer=nb();s.loop=true;f.type='lowpass';f.frequency.value=420;amb.gain.value=0;s.connect(f).connect(amb).connect(AC.destination);s.start();}if(AC){AC.resume();amb.gain.setTargetAtTime(on?.09:0,AC.currentTime,.5);}}
function tone(f,l=.5,g=.05,ty='sine'){if(!snd)return;const o=AC.createOscillator(),a=AC.createGain();o.type=ty;o.frequency.value=f;a.gain.setValueAtTime(0,AC.currentTime);a.gain.linearRampToValueAtTime(g,AC.currentTime+.012);a.gain.exponentialRampToValueAtTime(.0001,AC.currentTime+l);o.connect(a).connect(AC.destination);o.start();o.stop(AC.currentTime+l);}
const step1=w=>{w?tone(420+Math.random()*160,.35,.035):tone(95+Math.random()*25,.07,.12,'triangle');};

function build(d){if(worlds[d])return worlds[d];const w=DIR[d].build(R1,mark);w.me=person(ME,{mood:'warm'});(w.F?w.F[0]:w.group).add(w.me.g);w.mats=new Set();w.group.traverse(o=>{if(o.isMesh){for(const m of[].concat(o.material))if(m.isMeshStandardMaterial)w.mats.add(m);if(o.material.isShaderMaterial||o.material.depthWrite===false)o.castShadow=false;}});return worlds[d]=w;}
function finish(){const c=ACADEMY[acad].c;ACC.color.set(c);document.body.style.setProperty('--acc',c);}
const vs=l=>l.style.setProperty('--v',(l.value-l.min)/(l.max-l.min)*100+'%');
function panel(){const D=DIR[dir];$('#panel').innerHTML=`<h2>${D.n}</h2><p>${D.line}</p><label><span class="lbl"><b>${D.lever}</b><span id="levv"></span></span><input type="range" id="lever" min="0" max="1" step="0.005" value="${lev[dir]}" aria-label="${D.lever}"></label><div><b>Academy finish</b><div class="fin">${ACADEMY.map((a,i)=>`<button data-acad="${i}" aria-pressed="${i==acad}"><i style="background:linear-gradient(135deg,color-mix(in srgb,${a.c} 70%,#fff),${a.c} 55%)"></i>${a.n}<small>${a.f}</small></button>`).join('')}</div></div><p class="note">Tap to walk. Drag to look around.</p>`;vs($('#lever'));}
function copy(){const D=DIR[dir];$('#rules').innerHTML=`<div class="rh"><h2>${D.head}</h2><p>${D.sum}</p></div><div class="rg">${D.rules.map(r=>`<div><h3>${r[0]}</h3><p>${r[1]}</p></div>`).join('')}</div>`;
  $('#screens').innerHTML=`<h2>The student app</h2><div class="phones">${SCREENS(dir).map(s=>`<figure><div class="device"><div class="screen">${s[2]}</div></div><figcaption><b>${s[0]}</b>${s[1]}</figcaption></figure>`).join('')}</div>`;
  $('#mats').innerHTML=D.mats.map(m=>`<div style="background:${m[1]};color:${m[2]}"><b>${m[0]}</b>${m[1]}</div>`).join('')+'<div style="background:var(--acc);color:#fff"><b>Academy</b>finish</div>';}
function levLabel(){const s=W?W.label(lev[dir]):'';$('#levv')&&($('#levv').textContent=s);const l=$('#locs');if(!l||!W)return;if(dir=='day')l.textContent=s;if(dir=='night')l.textContent=lev.night>.7?'Just you':'With six others';if(dir=='object')l.textContent=`Floor ${W.fl+1} of 4`;}
function show(u,tab){ui=u;stand();$('#hud').classList.toggle('off',u!='hud');$('#over').innerHTML=u=='phone'?phoneHTML(dir,tab):u=='lesson'?lessonHTML():u=='classic'?homeHTML()+`<button class="btn" data-do="close" style="position:absolute;left:50%;bottom:96px;transform:translateX(-50%);width:auto;padding-inline:22px">Back to campus</button>`:'';path=[];if(W){W.tutor.talk=u=='lesson';if(u=='lesson')setTimeout(()=>W.tutor.talk=0,3600);else W.tutor.mood('warm');}yaw=u=='hud'?yaw:0;}
function stand(){if(sitting){pos=sitting.back;sitting=null;}}
function setFloor(i,p){W.setFloor(i);W.F[i].add(me.g);pos=p||[0,3.4];path=[];sitting=null;$('#locn').textContent=W.floors[i];$$('[data-floor]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.floor==i));levLabel();if(lev.object<.8)setLev(1);tone(300+i*90,.6,.05);}
let lt=null;function setLev(x){lt=x;}
function select(d,push){dir=d;document.body.className=d+(full?' full':'');$$('#tabs button').forEach(b=>b.setAttribute('aria-selected',b.dataset.dir==d));if(push)history.replaceState(null,'','#'+DIR[d].hash);W&&stand();panel();copy();$('#hud').innerHTML=hudHTML(d);show('hud');if(!ok)return;if(!worlds[d])$('#load').classList.remove('done');
  PL.then(()=>setTimeout(()=>{if(dir!=d)return;const w=build(d);if(W)scene.remove(W.group);W=w;me=w.me;scene.add(w.group);scene.environment=w.env;w.envI=-1;pos=[...w.start];if(w.F){w.setFloor(0);w.F[0].add(me.g);}path=[];face=PI*.0;yaw=.0;lt=null;w.lever(lev[d]);w.tick(performance.now()/1000,9,R1);floorY=w.fy?w.fy():0;focus.set(pos[0],w.cam.y+floorY,pos[1]);R1.shadowMap.needsUpdate=true;levLabel();castLight();$('#load').classList.add('done');},worlds[d]?0:80));}

$('#tabs').innerHTML=Object.entries(DIR).map(([k,D])=>`<button role="tab" data-dir="${k}">${D.n}</button>`).join('');
let who=0,mood='warm',act='phone';
$('#who').innerHTML=['Everyone','Chipo','Dr Tembo','Joseph'].map((n,i)=>`<button data-who="${i}" aria-pressed="${!i}">${n}</button>`).join('');
$('#moods').innerHTML=Object.keys(MOODS).map(m=>`<button data-mood="${m}" aria-pressed="${m==mood}">${m[0].toUpperCase()+m.slice(1)}</button>`).join('');
$('#poses').innerHTML=[['phone','Text'],['wave','Wave'],['raise','Ask'],['applaud','Applaud'],['think','Think'],['walk','Walk']].map(p=>`<button data-act="${p[0]}" aria-pressed="${p[0]==act}">${p[1]}</button>`).join('');
$('#choose').innerHTML=`<h2>Which one, and why</h2><div class="cmp">${Object.values(DIR).map(D=>`<div><img src="${D.hash}.jpg" alt="${D.n} campus" loading="lazy"><h3>${D.n}</h3><dl><dt>Best at</dt><dd>${D.cmp[0]}</dd><dt>Weakest at</dt><dd>${D.cmp[1]}</dd><dt>Expected cost on a phone</dt><dd>${D.cmp[2]}</dd></dl></div>`).join('')}</div>
<div class="pick"><h2>I’d build Daylight, with After Hours as its night</h2><div><p>They’re the same campus at two times of day. Daylight gives every academy a calm, credible home. After sunset, the court goes dark, the pool becomes the water, and the Quiet slider arrives for people studying after work.</p><p>I’d also take one idea from Object: the building that opens floor by floor makes a better campus map than any flat plan.</p></div></div>`;

const press=(s,b)=>$$(s).forEach(q=>q.setAttribute('aria-pressed',q===b));
const cap=(t,ms=3000)=>{const c=$('#cap');if(!c)return;c.textContent=t;c.hidden=false;clearTimeout(cap.t);cap.t=setTimeout(()=>c.hidden=true,ms);};
const go=k=>{if(W.F){show('hud');return setFloor(+k);}const s=W.spots,p={hall:dir=='day'?[0,-10.6]:[0,-8.6],lib:[9.4,-2.2],tut:[-7.2,-.9],mid:[.3,2.4]}[k];show('hud');pos=p;};
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const D=b.dataset,live=b.closest('#screen');
  if(D.dir)return select(D.dir,1);if(D.acad){acad=+D.acad;press('[data-acad]',b);finish();tone(520,.7,.04);return;}
  if(D.who){who=+D.who;press('[data-who]',b);return;}if(D.mood){mood=D.mood;press('[data-mood]',b);return;}if(D.act){act=D.act;press('[data-act]',b);return;}
  if(b.id=='full'){full=!full;b.setAttribute('aria-pressed',full);b.textContent=full?'Phone view':'Full view';document.body.classList.toggle('full',full);return;}
  if(b.id=='sound'){soundOn(!snd);b.setAttribute('aria-pressed',snd);return;}
  if(D.tab){live?show('phone',D.tab):b.closest('.screen').innerHTML=phoneHTML(dir,D.tab);return;}
  if('check'in D){const s=b.closest('.sheet'),p=+s.querySelector('[data-price]').value,u=Math.round(12000/(p-90)),good=p==170;s.querySelector('[data-fb]').textContent=good?'Exactly. At K170 you earn K80 on each unit, and 150 of those covers K12,000.':`At K${p} you’d need ${u} units. ${p<170?'A higher price needs fewer sales.':'A lower price would be enough.'}`;if(live&&W){W.tutor.mood(good?'proud':'encouraging');W.tutor.talk=1;setTimeout(()=>W.tutor.talk=0,2200);tone(good?660:330,.8,.05);}return;}
  if(!live||!W)return;
  if(D.floor)return setFloor(+D.floor);if(D.go)return go(D.go);
  if(D.emote){$('#wheel').hidden=true;stand();emote=D.emote;emT=3;path=[];if(emote=='wave')W.people.forEach(p=>{if(near2(p)<5)p.back=2.6;});return;}
  switch(D.do){case'phone':return show('phone');case'close':return show('hud');case'classic':return show('classic');case'wheel':return void($('#wheel').hidden=!$('#wheel').hidden);
    case'talk':b.classList.toggle('on');return b.classList.contains('on')?cap('Listening',1e6):cap('Microphone off',1200);
    case'class':show('hud');W.F?setFloor(2,[0,-1.2]):go('hall');return cap('Your class starts here in 12 minutes');
    case'prompt':if(!near)return;if(near.a=='wave'){emote='wave';emT=2.6;W.people[near.who].back=2.8;return cap('Chipo waves back');}if(near.a=='sit'){sitting={at:near.at,ry:near.ry,back:[...pos]};path=[];return;}return show(near.a,'team');}});
const near2=p=>Math.hypot(p.g.position.x-pos[0],p.g.position.z-pos[1]);
document.addEventListener('input',e=>{const l=e.target;if(l.type!='range')return;vs(l);if(l.id=='lever'){lt=null;lev[dir]=+l.value;W&&W.lever(lev[dir]);levLabel();}if('price'in l.dataset){const s=l.closest('.sheet');s.querySelector('[data-chart]').innerHTML=chart(+l.value);s.querySelector('[data-pv]').textContent='K'+l.value;}});

/* tap to walk, drag to orbit */
const cv=$('#world'),ray=new T.Raycaster(),v2=new T.Vector2(),pln=new T.Plane(new T.Vector3(0,1,0),0);let dn=null;
cv.addEventListener('pointerdown',e=>{dn={x:e.clientX,y:e.clientY,yaw,pit,m:0};});
addEventListener('pointermove',e=>{if(!dn)return;const dx=e.clientX-dn.x,dy=e.clientY-dn.y;if(Math.hypot(dx,dy)>7)dn.m=1;if(dn.m){cv.classList.add('drag');yaw=dn.yaw-dx*.006;if(e.pointerType=='mouse')pit=clamp(dn.pit+dy*.003,-.16,.5);}});
addEventListener('pointercancel',()=>{dn=null;cv.classList.remove('drag');});
addEventListener('pointerup',e=>{const d=dn;dn=null;cv.classList.remove('drag');if(!d||d.m||!W||e.target!=cv||ui!='hud')return;const r=cv.getBoundingClientRect();v2.set((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2);ray.setFromCamera(v2,cam);pln.constant=-(W.fy?W.fy():0);if(ray.ray.intersectPlane(pln,v)&&v.distanceTo(cam.position)<60){stand();emote=null;path=[[v.x,v.z]];if(!W.ok(v.x,v.z)){let a=1;while(a>0&&!W.ok(pos[0]+(v.x-pos[0])*a,pos[1]+(v.z-pos[1])*a))a-=.02;path=[[pos[0]+(v.x-pos[0])*a,pos[1]+(v.z-pos[1])*a]];}marker.visible=true;cv.focus({preventScroll:true});}});
const K={};addEventListener('keydown',e=>{if(e.target.matches('input'))return;const a=document.activeElement===cv;if(/^Arrow/.test(e.key)){if(!a)return;e.preventDefault();}K[e.key.toLowerCase()]=1;});addEventListener('keyup',e=>delete K[e.key.toLowerCase()]);addEventListener('blur',()=>{for(const k in K)delete K[k];});

function move(dt,t){let x=(K.d||K.arrowright?1:0)-(K.a||K.arrowleft?1:0),z=(K.s||K.arrowdown?1:0)-(K.w||K.arrowup?1:0),mv=false;if(ui!='hud')x=z=0;
  if(x||z){stand();path=[];const c=Math.cos(yaw),s=Math.sin(yaw);[x,z]=[x*c+z*s,z*c-x*s];}else if(path.length){x=path[0][0]-pos[0];z=path[0][1]-pos[1];if(Math.hypot(x,z)<.08){path=[];x=z=0;}}
  const L=Math.hypot(x,z);if(L>.01){const s=Math.min(2.9*dt,path.length?L:9);let n=[pos[0]+x/L*s,pos[1]+z/L*s];for(const[a,b,r]of W.solids){const q=Math.hypot(n[0]-a,n[1]-b),R=r+.25;if(q<R){const an=Math.atan2(n[1]-b,n[0]-a)+(path.length?.02:0);n=[a+Math.cos(an)*R,b+Math.sin(an)*R];if(path.length&&Math.hypot(path[0][0]-a,path[0][1]-b)<R+.1)path=[];}}
    const o=pos;if(W.ok(...n))pos=n;else if(W.ok(n[0],pos[1]))pos=[n[0],pos[1]];else if(W.ok(pos[0],n[1]))pos=[pos[0],n[1]];else path=[];const g=Math.hypot(pos[0]-o[0],pos[1]-o[1]);mv=g>s*.2;
    const a=Math.atan2(x,z);face+=Math.atan2(Math.sin(a-face),Math.cos(a-face))*(1-Math.exp(-dt*9));emote=null;ripD+=g;if(ripD>.72){ripD=0;const w=W.wet(...pos);if(w)U.rip.value[ripI++%10].set(pos[0],pos[1],t);step1(w);}}
  if(marker){marker.visible=!!path.length;if(path.length){marker.position.set(path[0][0],(W.fy?W.fy():0)+W.y(...path[0])+.015,path[0][1]);}}
  if(emote&&(emT-=dt)<0)emote=null;
  if(ui=='phone'){const a=yaw+.35;face+=Math.atan2(Math.sin(a-face),Math.cos(a-face))*(1-Math.exp(-dt*6));}
  const p=sitting?sitting.at:pos;me.pose=ui=='phone'?'phone':sitting?'sit':emote||(mv?'walk':'idle');me.mood(emote?'happy':'warm');me.g.position.x=lerp(me.g.position.x,p[0],sitting?1-Math.exp(-dt*8):1);me.g.position.z=lerp(me.g.position.z,p[1],sitting?1-Math.exp(-dt*8):1);me.g.position.y=lerp(me.g.position.y,W.y(...pos),1-Math.exp(-dt*14));me.g.rotation.y=sitting?sitting.ry:face;
  U.pl.value.set(p[0],0,p[1]);
  for(const q of[W.tutor,...W.people]){const f=q.fl===undefined||q.fl==W.fl,d=f?near2(q):99,tu=q==W.tutor;const a=Math.atan2(pos[0]-q.g.position.x,pos[1]-q.g.position.z)-q.g.rotation.y;q.headTurn=d<4.2&&q.base!='phone'&&q.base!='read'?clamp(Math.atan2(Math.sin(a),Math.cos(a)),-.9,.9):0;if(tu){q.g.rotation.y=ui=='lesson'?.1:q.ry;if(ui=='lesson')q.headTurn=-.05;}else{if(q.back>0){q.back-=dt;q.pose='wave';q.mood('happy');}else{q.pose=q.base;q.mood(d<4?'warm':q.o.mood);}}
    if(f||Math.random()<.3)q.tick(t,f?dt:dt*3);}
  me.g.visible=ui!='lesson';me.tick(t,dt);if(lt!==null){lev[dir]+=clamp(lt-lev[dir],-dt,dt);if(still.matches)lev[dir]=lt;W.lever(lev[dir]);const l=$('#lever');if(l){l.value=lev[dir];vs(l);}levLabel();if(Math.abs(lev[dir]-lt)<.002)lt=null;}
  W.tick(t,dt,R1);}
function view(dt,t){const dv=$('#device').getBoundingClientRect(),r=$('#stage').getBoundingClientRect(),w=r.width,h=r.height;
  if(cv._w!=w||cv._h!=h||cv._d!=dpr){R1.setPixelRatio(dpr);R1.setSize(w,h,false);cv._w=w;cv._h=h;cv._d=dpr;R1.getDrawingBufferSize(U.res.value);RT.setSize(U.res.value.x/2|0,U.res.value.y/2|0);}
  const k=1-Math.exp(-dt*4.5),wide=full&&w>860,tz=ui=='phone'?.235:ui=='lesson'?.225:1,ts=wide?0:ui=='phone'?.325:ui=='lesson'?.325:0,cl=clamp((1-zoom)/.76);zoom=lerp(zoom,tz,k);shift=lerp(shift,ts,k);
  const tg=ui=='lesson'?W.tutor.g.position:me.g.position,fy=W.fy?(ui=='lesson'?(W.fl!=1&&setFloor(1,[2.2,-.6]),W.F[1].position.y):W.fy()):0;v.set(tg.x+(wide&&ui!='hud'?.35:0),fy+(ui=='hud'?W.cam.y+tg.y*.6:tg.y+(ui=='lesson'?1.46:1.42)),tg.z-(ui=='hud'?.9:0));focus.lerp(v,1-Math.exp(-dt*(ui=='hud'?5:4.5)));if(focus.distanceTo(v)>14)focus.copy(v);
  const o=W.cam.off,ds=o[2]*zoom,open=W.F?lev.object:1,far=W.F?lerp(2.35,1,open):1,yw=yaw+(W.F&&open<.3?0:0),hh=lerp(o[1]+pit*o[2],.5,cl)*lerp(1,.24,cl)*(W.F?lerp(1.9,1,open):1);if(W.F)focus.y=lerp(focus.y,5.4,(1-open)*k);
  cam.position.set(focus.x+Math.sin(yw)*ds*far,focus.y+hh,focus.z+Math.cos(yw)*ds*far);cam.fov=2*Math.atan(Math.tan(W.cam.fov*(wide?.92:1)*PI/360)*h/dv.height)*180/PI;cam.aspect=w/h;const cx=dv.left+dv.width/2-r.left,cy=dv.top+dv.height/2-r.top;cam.setViewOffset(w,h,w/2-cx,h/2-cy+shift*dv.height,w,h);cam.lookAt(focus);cam.updateMatrixWorld();
  const sy=W.fy?focus.y-1:0,sd=W.sun.dir||[-9,17,9];W.sun.position.set(focus.x*.4+sd[0],sy+sd[1],focus.z*.4-3+sd[2]);W.sun.target.position.set(focus.x*.4,sy,focus.z*.4-3);
  light();
  near=null;let b=1.75;if(ui=='hud'&&!path.length&&!sitting)for(const s of W.spots){const d=Math.hypot(s.x-pos[0],s.z-pos[1]);if(d<b){b=d;near=s;}}
  const p=$('#prompt');if(p){p.hidden=!near;if(near){if(p.textContent!=near.t){p.textContent=near.t;tone(740,.4,.025);}v.set(near.x,near.y+fy,near.z).project(cam);const hw=p.offsetWidth/2+14,bw=dv.width-(full?0:18);p.style.left=clamp((v.x+1)/2*w-(dv.left-r.left),hw,bw-hw-(dir=='object'?86:0))+'px';p.style.top=clamp((1-v.y)/2*h-(dv.top-r.top),130,dv.height*.66)+'px';}}
  draw(cam);}
function light(){if(Math.abs((W.envI??-1)-W0.envI)>.004){W.envI=W0.envI;W.mats.forEach(m=>m.envMapIntensity=W0.envI);}R1.toneMappingExposure=W0.exp;scene.fog.color.copy(W0.fog[0]);scene.fog.near=W0.fog[1];scene.fog.far=W0.fog[2];}
function draw(c){if(W.mirror){const s=new T.Matrix4().makeScale(1,-1,1);s.elements[13]=2*W.waterY;const f=new T.Matrix4().makeScale(1,-1,1);cam2.matrixWorld.copy(s).multiply(c.matrixWorld).multiply(f);cam2.matrixWorldInverse.copy(cam2.matrixWorld).invert();cam2.projectionMatrix.copy(c.projectionMatrix);cam2.projectionMatrix.elements[9]*=-1;cam2.projectionMatrixInverse.copy(cam2.projectionMatrix).invert();
    W.mirror.forEach(m=>m.visible=false);const mv=marker.visible;marker.visible=false;R1.setRenderTarget(RT);R1.render(scene,cam2);R1.setRenderTarget(null);W.mirror.forEach(m=>m.visible=true);marker.visible=mv;R1.shadowMap.autoUpdate=false;R1.render(scene,c);R1.shadowMap.autoUpdate=true;}else R1.render(scene,c);}

/* ---- cast ---- */
let CS,CC,trio,cyaw=0,ct=new T.Vector3(0,.95,0),cd=6,cx0=0,cl;
function initCast(){CS=new T.Scene();CC=new T.PerspectiveCamera(24,1,.1,60);CS.background=new T.Color('#1b1b1c');CS.environment=envFrom(R2,'#3b3c3e','#4a4846','#161617',[[4,6,-6,4,4,4,'#fff1de'],[2,6,7,3,0,2.2,'#dfe8f2'],[6,1.5,0,7,1,2]]);
  const k=sunLight(CS,'#fff0de',3,4,2048);k.position.set(-4,6,5);cl=k;const rm=new T.DirectionalLight('#dbe6f2',2.4);rm.position.set(4,3.5,-5);CS.add(rm,new T.HemisphereLight('#cfd3d8','#2a2725',.5));
  const fl=add(CS,new T.CircleGeometry(30,60),std('#1d1d1e',.55),0,0,0,{r:[-PI/2,0,0],cast:false});CS.fog=new T.Fog('#1b1b1c',8,20);
  trio=[[-.82,'chipo'],[0,'tembo'],[.84,'joseph']].map(([x,o])=>{const p=person(o);p.g.position.x=x;CS.add(p.g);return p;});}
function castLight(){if(cl)cl.color.set({day:'#fff0de',object:'#ffffff',night:'#ffdcb4'}[dir]);}
function drawCast(t,dt){if(!CS)initCast(),castLight();const c=$('#people'),w=c.clientWidth,h=c.clientHeight,mob=innerWidth<=860;if(c._w!=w||c._h!=h){R2.setSize(w,h,false);c._w=w;c._h=h;}
  const T0=who?[[-.82,1.54],[0,1.56],[.84,1.67]][who-1]:[0,.93],k=1-Math.exp(-dt*4);ct.lerp(v.set(T0[0],T0[1],0),k);cd=lerp(cd,who?1.75:mob?Math.max(5.4,3.1/(w/h)/.42):5.6,k);CC.aspect=w/h;CC.position.set(ct.x,ct.y+(who?.02:.18),cd);CC.setViewOffset(w,h,mob?0:-w*.17,0,w,h);CC.lookAt(ct);
  const[a,b,j]=trio;a.pose=act;a.mood(act=='phone'?'neutral':act=='think'?'curious':'happy');b.pose=who==2?'idle':'explain';b.mood(mood);j.pose='idle';a.g.rotation.y=cyaw+(act=='walk'?.75:.22);b.g.rotation.y=cyaw;j.g.rotation.y=cyaw-.24;trio.forEach((p,i)=>p.g.visible=!who||i==who-1);for(const p of trio){p.tick(t,dt);p.c.mat.forEach(m=>m.envMapIntensity=.6);}W.envI=-1;R2.toneMappingExposure=1.05;R2.render(CS,CC);}
{const c=$('#people');let d=null;c.addEventListener('pointerdown',e=>d=[e.clientX,cyaw]);addEventListener('pointermove',e=>{if(d)cyaw=d[1]+(e.clientX-d[0])*.008;});addEventListener('pointerup',()=>d=null);addEventListener('pointercancel',()=>d=null);}

const vis={};{const io=new IntersectionObserver(es=>es.forEach(e=>vis[e.target.id]=e.isIntersecting));io.observe($('#stage'));io.observe($('#cast'));}
let last=0,slow=0,n=0;function frame(now){requestAnimationFrame(frame);const raw=(now-last)/1000;last=now;if(!W)return;const dt=Math.min(raw,.05),t=now/1000;U.time.value=still.matches?0:t;if(raw<.4&&!document.hidden){slow=slow*.95+raw*.05;if(++n>70&&slow>.032&&dpr>.8){dpr=Math.max(.8,dpr-.3);n=0;}}
  if(vis.stage!==false){move(dt,t);view(dt,t);}if(vis.cast&&W)drawCast(t,dt);}
const fh=()=>Object.keys(DIR).find(k=>'#'+DIR[k].hash==location.hash);addEventListener('hashchange',()=>{const d=fh();d&&d!=dir&&select(d);});
finish();select(fh()||'day');if(ok)requestAnimationFrame(frame);
window.studio={get W(){return W;},get info(){return R1.info.render;},go:(x,z)=>{pos=[x,z];path=[];},view:(y,p=0)=>{yaw=y;pit=p;},still(p,l,f,w,h){const c=new T.PerspectiveCamera(f,w/h,.1,200);c.position.set(...p);c.lookAt(...l);c.updateMatrixWorld();R1.setPixelRatio(1);R1.setSize(w,h,false);U.res.value.set(w,h);RT.setSize(w,h);light();draw(c);const u=cv.toDataURL('image/jpeg',.88);cv._w=0;return u;}};
}
