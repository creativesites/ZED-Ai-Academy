/* Draws one place at a time and tells the app what was tapped. The app owns every
   screen, button and word around it. */
(()=>{
const send=m=>window.Cs?window.Cs.postMessage(JSON.stringify(m)):(window.sent=window.sent||[]).push(m);
window.onerror=(m,s,l)=>send({type:'error',message:`${m} (${String(s).split('/').pop()}:${l})`});
window.onunhandledrejection=e=>send({type:'error',message:String(e.reason)});
const cv=document.getElementById('world'),spots=document.getElementById('spots');
let R;try{R=new T.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});}catch(e){send({type:'error',message:'no 3D'});return;}
R.shadowMap.enabled=true;R.shadowMap.type=T.VSMShadowMap;R.toneMapping=T.ACESFilmicToneMapping;
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();send({type:'error',message:'lost 3D'});});

const scene=new T.Scene(),cam=new T.PerspectiveCamera(37,1,.05,220),cp=new T.Vector3(),cl=new T.Vector3(),v=new T.Vector3(),sph=new T.Spherical(),ray=new T.Raycaster();scene.fog=new T.Fog('#aaa',20,60);
let dpr=Math.min(devicePixelRatio||1,1.75),W=null,S=null,state=null,built='',age=0,yaw=0,drag=null,paused=false,running=false,last=0,slow=0,frames=0,calm=false,inset=0,mark,env,ready;

/* people rise, walk, turn and sit, each eased into the next (from the design) */
const SEAT={sit:1,read:1,desk:1},angle=a=>Math.atan2(Math.sin(a),Math.cos(a));
function damp(o,k,to,time,dt){const w=2/time,x=w*dt,e=1/(1+x+.48*x*x+.235*x*x*x),c=o[k]-to,q=((o['v'+k]||0)+w*c)*dt;o['v'+k]=((o['v'+k]||0)-w*q)*e;o[k]=to+(c+q)*e;}
function goTo(m,x,z,ry,pose,stand){const sit=SEAT[pose],st=stand||(sit?[x+Math.sin(ry)*.42,z+Math.cos(ry)*.42]:[x,z]);
  if(m.seat&&Math.hypot(m.seat.x-x,m.seat.z-z)<.05){m.q=[{k:'pose',pose,ry}];return;}
  m.q=[];if(m.seat)m.q.push({k:'rise',to:m.seat.stand});m.q.push({k:'walk',p:st},{k:'turn',ry},sit?{k:'sit',x,z,ry,pose,stand:st}:{k:'pose',pose,ry});}
function put(m,x,z,ry,pose){m.x=x;m.z=z;m.ry=ry;m.q=[];m.v=0;m.seat=SEAT[pose]?{x,z,stand:[x+Math.sin(ry)*.42,z+Math.cos(ry)*.42]}:null;m.p.pose=pose;}
function step(m,dt){const p=m.p,q=m.q[0];if(q){const turn=(a,k)=>{const d=angle(a-m.ry);m.ry+=d*(1-Math.exp(-dt*k));return Math.abs(d);};
  if(q.k=='rise'||q.k=='sit'){if(!q.f){q.f=[m.x,m.z];q.t=0;}p.pose=q.k=='sit'?q.pose:'idle';q.t+=dt/.95;const e=sst(0,1,q.t),to=q.k=='sit'?[q.x,q.z]:q.to;m.x=lerp(q.f[0],to[0],e);m.z=lerp(q.f[1],to[1],e);if(q.k=='sit')turn(q.ry,6);if(q.t>=1){m.seat=q.k=='sit'?{x:q.x,z:q.z,stand:q.stand}:null;m.q.shift();}}
  else if(q.k=='walk'){const dx=q.p[0]-m.x,dz=q.p[1]-m.z,d=Math.hypot(dx,dz),a=Math.atan2(dx,dz),off=d>.02?Math.abs(angle(a-m.ry)):0,vt=Math.min(d>4?1.95:1.4,Math.sqrt(4.8*d)+.12)*(off>1?.12:1);m.v+=clamp(vt-m.v,-dt*5,dt*3.2);if(d>.02)turn(a,off>1?6:8);p.pose=m.v>.12?'walk':'idle';const s=Math.min(d,m.v*dt);if(d>1e-4){m.x+=dx/d*s;m.z+=dz/d*s;}p.stride+=s*.635;if(d<=s+.015){m.q.shift();m.v=0;}}
  else if(q.k=='turn'){if(p.pose=='walk')p.pose='idle';if(turn(q.ry,7)<.09)m.q.shift();}else{p.pose=q.pose;turn(q.ry,6);m.last=q.ry;m.q.shift();}}
  else if(m.last!=null&&!m.seat)m.ry+=angle(m.last-m.ry)*(1-Math.exp(-dt*6));
  p.g.position.set(m.x,0,m.z);p.g.rotation.y=m.ry;}

function drop(){held=null;if(!W)return;scene.remove(W.g);W.g.traverse(o=>{if(o.geometry)o.geometry.dispose();});W=null;}
function build(){const P=PLACES[state.place];drop();DATA=state.data;LIB.COURSES.length=0;
  for(const k of['shelf','browse'])for(const c of DATA[k])Object.assign(c,{c:c.colour,by:c.by||'',h:'About this course',can:c.about?[c.about]:[],ch:[],t:[c.title]});
  W=P.build(R,mark);W.me=person('me',{mood:'warm'});(W.mePar||W.g).add(W.me.g);W.M={p:W.me,x:0,z:0,ry:0,v:0,q:[],seat:null};
  W.g.traverse(o=>{if(o.isMesh){for(const m of[].concat(o.material)){if(m.isMeshStandardMaterial)m.envMapIntensity=W.env;if(m.isShaderMaterial||m.depthWrite===false)o.castShadow=false;}}});
  scene.add(W.g);scene.environment=env||(env=envFrom(R,'#8b8e92','#c6c7c9','#6c6e71',[[7,3,-6,6,4,5],[3,7,7,3,2,3.2],[6,2,0,7,-6,2.4]]));R.toneMappingExposure=W.exp||1;scene.fog.color.set(P.bg);[scene.fog.near,scene.fog.far]=W.fog||[20,60];document.body.style.background=P.bg;age=calm?9:0;}
function stop(id,first){const P=PLACES[state.place];S=P.stops.find(s=>s.id==id)||P.stops[0];yaw=0;const[x,z,ry,pose]=S.me,m=W.M;
  if(state.place=='campus'||state.place=='you')put(m,x,z,ry,pose);
  else if(first||calm||S.hide){put(m,x,z,ry,pose);if(first&&!calm&&!SEAT[pose]){put(m,x*.6,z+1.2,Math.PI,'idle');goTo(m,x,z,ry,pose,S.stand);}}
  else goTo(m,x,z,ry,pose,S.stand);
  spots.textContent='';for(const[at,label,kind,pid]of S.spots||[]){const b=document.createElement('button');b.textContent=label;b.onclick=()=>send({type:'pick',kind,id:pid});b.at=at;spots.appendChild(b);}}
const spotAt=a=>[a[0],typeof a[1]=='string'?(a[1]=='f4'?W.floor(3)+4.9:W.floor(+a[1][1])+1.5):a[1],a[2]];

/* a book taken off its shelf: it comes to you, lets its band go and opens at its contents */
let held=null;const hp=new T.Vector3(),hd=new T.Vector3();
function take(next){const id=next&&next.id,q=id&&W&&(W.books||[]).find(b=>b.userData.pick[1]===id);
  if(held&&held!==q){held.to=0;held.band(held.home.band,true);}
  if(q){const b=LIB.COURSES[q.userData.book],toc=next.toc&&next.toc.length?next.toc:null;if(JSON.stringify(b.toc||null)!==JSON.stringify(toc)){b.toc=toc;q.fresh();}
    if(held!==q){q.band('',false);if(calm){q.position.copy(heldAt());q.quaternion.copy(cam.quaternion);}}}
  held=q||null;}
/* far enough that the open book fits the width */
function heldAt(){const wide=2*Math.tan(cam.fov*PI/360)*cam.aspect,d=Math.max(.95,(BW*2+.09)/wide);return hp.copy(cam.position).add(hd.set(0,.01,-d).applyQuaternion(cam.quaternion));}
function carry(dt){const k=calm?1:1-Math.exp(-dt*6);for(const q of W.books||[]){const on=q===held,at=on?heldAt():q.home.p,to=on?cam.quaternion:q.home.q;q.position.lerp(at,k);q.quaternion.slerp(to,k);
  if(on)q.to=q.position.distanceTo(at)<.25?1:0;}}
function frame(now){if(paused){running=false;return;}requestAnimationFrame(frame);const raw=Math.min(1,(now-last)/1000);last=now;if(!W||!S)return;
  if(raw<.4&&!document.hidden){slow=slow*.95+raw*.05;if(++frames>70&&slow>.032&&dpr>.8){dpr=Math.max(.8,dpr-.3);frames=0;}}
  tick(Math.min(raw,.05),now/1000);}
function tick(dt,t){age+=dt;U.time.value=calm?0:t;const w=innerWidth,h=innerHeight,place=state.place,m=W.M,me=W.me;
  for(const[g,d]of W.pc||[]){const e=clamp((age-d-.1)/.95);g.scale.y=Math.max(.002,1-Math.pow(1-e,4));}const shown=age>.75||place=='you';
  step(m,dt);if(W.tick)W.tick(t,dt,m);
  me.g.visible=shown&&!(S.hide&&!m.q.length&&age>.8);if(place=='you')me.look=cam.position;me.tick(t,dt);
  for(const p of W.people){const G=p.g.position;p.g.visible=shown;if(place!='campus')p.look=Math.hypot(m.x-G.x,m.z-G.z)<3.6&&!/phone|read|walk/.test(p.pose)?me.head(p.lk||(p.lk=new T.Vector3())):null;p.tick(t,dt);}
  if(cv._w!=w||cv._h!=h||cv._d!=dpr){R.setPixelRatio(dpr);R.setSize(w,h,false);cv._w=w;cv._h=h;cv._d=dpr;}
  const spin=place=='campus'||place=='you';if(!drag&&!spin)yaw*=Math.exp(-dt*3);if(place=='campus'&&!drag&&!calm)yaw+=dt*.035;
  const lk=[...S.look];v.set(S.cam[0]-lk[0],S.cam[1]-lk[1],S.cam[2]-lk[2]);const hc=place=='campus'?(W.floor(3)+4)/2:0;if(hc)lk[1]=hc;sph.setFromVector3(v);sph.theta+=yaw+(calm?0:Math.sin(t*.35)*.012);if(hc)sph.radius*=lerp(.85,1.38,W.open);v.setFromSpherical(sph);
  const to=[lk[0]+v.x,lk[1]+v.y,lk[2]+v.z];['x','y','z'].forEach((k,i)=>{if(calm||age<=dt){cp[k]=to[i];cl[k]=lk[i];}else{damp(cp,k,to[i],drag&&spin?.12:.62,dt);damp(cl,k,lk[i],.54,dt);}});
  cam.position.copy(cp);cam.lookAt(cl);cam.aspect=w/h;
  /* lift the room above whatever the app lays over the bottom of it */
  cam.setViewOffset(w,h,0,Math.round(h*inset*.45),w,h);cam.updateProjectionMatrix();cam.updateMatrixWorld();
  for(const b of spots.children){v.set(...spotAt(b.at)).project(cam);const x=(v.x+1)/2*w,y=(1-v.y)/2*h;const on=shown&&v.z<1&&age>1;b.style.visibility=on?'visible':'hidden';if(on){const half=b.offsetWidth/2+8;b.style.transform=`translate(${clamp(x,half,w-half)}px,${clamp(y,72,h*(1-inset)-28)}px) translate(-50%,-50%)`;}}
  carry(dt);R.render(scene,cam);}

function tap(x,y){ray.setFromCamera({x:x/innerWidth*2-1,y:1-y/innerHeight*2},cam);for(const hit of ray.intersectObjects(W.pickables||[],true)){let o=hit.object;while(o&&!o.userData.pick)o=o.parent;if(o){const[kind,id]=o.userData.pick;return send({type:'pick',kind,id:id||''});}}}
cv.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY,yaw,t:performance.now(),far:0};cv.setPointerCapture(e.pointerId);});
cv.addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag.x;drag.far=Math.max(drag.far,Math.hypot(dx,e.clientY-drag.y));const spin=state&&(state.place=='campus'||state.place=='you');yaw=spin?drag.yaw-dx*.006:clamp(drag.yaw-dx*.0016,-.32,.32);});
cv.addEventListener('pointerup',e=>{if(!drag)return;const dx=e.clientX-drag.x,quick=performance.now()-drag.t<320;if(drag.far<10&&W&&S)tap(e.clientX,e.clientY);else if(quick&&Math.abs(dx)>60&&Math.abs(dx)>Math.abs(e.clientY-drag.y)*1.6&&state.place!='campus'&&state.place!='you')send({type:'swipe',dir:dx<0?1:-1});drag=null;});
cv.addEventListener('pointercancel',()=>drag=null);

function run(){if(!running&&!paused){running=true;last=performance.now();requestAnimationFrame(frame);}}
window.cs={
  /* state: {place, stop, data, calm, inset, held} */
  async show(next){await ready;calm=!!next.calm;inset=next.inset||0;const key=next.place+JSON.stringify(next.data);const fresh=key!==built;state=next;
    if(fresh){built=key;try{build();}catch(e){built='';send({type:'error',message:String(e&&e.stack||e)});return;}stop(next.stop,true);W.me.tick(0,2);for(const q of W.people)q.tick(0,2);tick(1/60,performance.now()/1000);send({type:'shown',place:next.place});}else if(!S||next.stop!==S.id)stop(next.stop);take(next.held);run();},
  pause(on){paused=!!on;run();},
};
ready=(async()=>{const face=new FontFace('Geist',`url(${FONT})`,{weight:'100 900'});document.fonts.add(await face.load());
  mark=new T.TextureLoader().load(MARK);mark.colorSpace=T.SRGBColorSpace;await loadPeople();})();
ready.then(()=>send({type:'ready'})).catch(e=>send({type:'error',message:String(e)}));
})();
