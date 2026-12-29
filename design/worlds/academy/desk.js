/* The one 3D object in the academy app: the book you're making. Front, back or open at the lesson you're writing. */
/* the same spring the student app uses (people.rig.js) */
function damp(o,k,to,time,dt){const w=2/time,x=w*dt,e=1/(1+x+.48*x*x+.235*x*x*x),c=o[k]-to,v=o['v'+k]||0,q=(v+w*c)*dt;o['v'+k]=(v-w*q)*e;return o[k]=to+(c+q)*e;}
const DESK=(()=>{const cv=document.querySelector('#book'),calm=matchMedia('(prefers-reduced-motion:reduce)');let R,sc,cam,sh,cur=null,B={},mode='front',ch=0,awake=0,last=0,spin=0,to=0,cw=0,cx=0,pg=0,cz=1,drag=null,raf=0,band='',ft=0;
function boot(){if(R)return true;try{R=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:true});}catch(e){return false;}R.outputColorSpace=T.SRGBColorSpace;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=.82;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFShadowMap;sc=new T.Scene();cam=new T.PerspectiveCamera(26,1,.05,10);sc.environment=envFrom(R,'#c9c9c8','#efeeec','#8f8d89',[[4,3,-5,5,5,4]]);
 const l=new T.DirectionalLight('#fff3e2',2.1);l.position.set(-.7,1.5,1.9);l.castShadow=true;l.shadow.mapSize.set(1024,1024);Object.assign(l.shadow.camera,{left:-.5,right:.5,top:.5,bottom:-.5,near:.5,far:4});l.shadow.radius=3.5;l.shadow.bias=-.0006;sc.add(l);
 sh=add(sc,new T.PlaneGeometry(3,3),new T.ShadowMaterial({opacity:.2}),0,0,-.026,{cast:false});new ResizeObserver(size).observe(cv.parentElement);return true;}
function size(){const p=cv.parentElement,w=p.clientWidth,h=p.clientHeight;if(!w||!h||!R)return;R.setPixelRatio(Math.min(2,devicePixelRatio));R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();wake();}
const wake=(s=1.6)=>{awake=Math.max(awake,s);if(!raf&&R){last=performance.now();raf=requestAnimationFrame(loop);}};
function loop(n){raf=0;const dt=Math.min(.05,(n-last)/1000);last=n;frame(dt);if(awake>0)raf=requestAnimationFrame(loop);}
function frame(dt){if(!cur||!cv.parentElement.clientWidth)return;awake-=dt;const q=calm.matches?.01:.35;const o=mode=='open';if(ft>0&&(ft-=dt)<=0)cur.fresh();
 if(!drag)spin+=(to-spin)*(1-Math.exp(-dt/(q*.45)));cur.to=o&&Math.abs(spin%(PI*2))<.5?1:0;if(calm.matches&&!drag){cur.open=cur.to;spin=to;}cur.rotation.set(-.05,spin+(o?0:-.16*Math.cos(spin)),0);cur.tick(dt);
 const op=clamp(cur.open);if(op>.02){cur.band('',1);}const need=lerp(Math.max(.27/cam.aspect,.37)*1.16,Math.max(BW*1.14/cam.aspect,BH*1.1),op),k=calm.matches?1:1-Math.exp(-dt*6);cx+=((o?(pg?BW/2:-BW/2)*op:0)-cx)*k;const z=need/2/Math.tan(cam.fov*PI/360);cz+=(z-cz)*(cz==1?1:1-Math.exp(-dt*7));cam.position.set(cx,.02,cz);cam.lookAt(cx,0,0);R.render(sc,cam);}
cv.addEventListener('pointerdown',e=>{if(!cur)return;drag={x:e.clientX,s:spin,t:Date.now()};cv.setPointerCapture(e.pointerId);});
cv.addEventListener('pointermove',e=>{if(!drag)return;spin=drag.s+(e.clientX-drag.x)*.0125;wake();});
const up=e=>{if(!drag)return;const d=e.clientX-drag.x,t=Date.now()-drag.t;drag=null;if(Math.abs(d)<6&&t<350){if(mode=='open'){pg=1-pg;wake(2);return;}flip();return;}to=Math.round(spin/PI)*PI;wake();};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
function flip(){if(mode=='open')return;to=Math.abs(Math.round(to/PI))%2?0:PI;wake();}
return{get ok(){return!!R;},flip,wake,get at(){return{mode,spin,open:cur?.open,band:cur?.banded,i:cur?.userData.book};},frame,
 show(i,m,c=0,b=''){if(!boot())return;if(!B[i]){B[i]=makeBook(i);B[i].band(b,1);}if(cur!=B[i]){cur&&sc.remove(cur);cur=B[i];sc.add(cur);spin=0;size();}const bk=LIB.COURSES[i];if(!bk.flow||bk.from!=c||ch!=c){bk.flow=1;bk.from=c;cur.fresh();pg=0;}mode=m;ch=c;to=m=='back'?PI:0;if(m=='open')cur.show(0);cur.band(m=='open'?'':b,m=='open');wake(2.4);},
 fresh(){if(cur&&ft<=0){ft=.12;wake();}},reset(){if(cur)sc.remove(cur);cur=null;B={};}};})();
