/* Three worlds on the same campus plan. Each returns {group, tick, spots, sky, cam, route...}. */
const PI=Math.PI;
function lights(g,sky,ground,hi,sun,si,pos,r=24){
  g.add(new T.HemisphereLight(sky,ground,hi));const d=new T.DirectionalLight(sun,si);d.position.set(...pos);d.castShadow=true;d.shadow.mapSize.set(2048,2048);
  Object.assign(d.shadow.camera,{left:-r,right:r,top:r,bottom:-r,near:1,far:90});d.shadow.bias=-.0006;d.shadow.normalBias=.04;d.shadow.radius=3;g.add(d,d.target);return d;
}
function skyTex(stops){return canvasTex(4,512,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);stops.forEach(([p,c])=>g.addColorStop(p,c));x.fillStyle=g;x.fillRect(0,0,w,h);});}
function crowd(g,paint,list){return list.map(([x,z,ry,pose,o])=>{const p=person(paint,o);p.pose=pose;p.g.position.set(x,0,z);p.g.rotation.y=ry;g.add(p.g);p.ry=ry;p.base=pose;return p;});}

/* ============ 1. POP-UP: a book that stands up into a campus ============ */
function worldPaper(emb){
  const g=new T.Group(),paint=Paint('paper'),W=40,D=30,items=[];
  const sun=lights(g,'#fdf6ff','#c9d7a0',1.75,'#fff0d2',2.5,[-14,24,16]);
  const map=canvasTex(2048,1536,()=>{});
  const PATHS=[[[0,14],[0,-9]],[[0,1],[-9,-1.5]],[[0,1],[9.4,-1.5]],[[-1,4],[-9.5,8.2]],[[1,4],[9.5,7.5]],[[0,-4],[-11.5,-7.4]],[[0,-4],[11.5,-8]]];
  const LABELS=[['Learning Centre',0,-7.6],['Tutor Pavilion',-9,1.5],['Library',9.6,1.3],['Lecture Hall',-12,-5.4],['Exhibition Hall',12,-5.8],['Student Centre',-10,10.8],['Garden Lab',10,10.4]];
  const paintMap=(b,names)=>map.redraw((x,w,h)=>{const u=w/W,X=v=>(v+W/2)*u,Y=v=>(v+D/2)*u,R=rng(3);
    const trace=s=>{x.beginPath();s.getPoints(8).forEach((p,j)=>j?x.lineTo(p.x,p.y):x.moveTo(p.x,p.y));x.closePath();};
    x.fillStyle='#8fcf5a';x.fillRect(0,0,w,h);
    for(let i=0;i<5;i++){x.fillStyle=['#83c550','#9bd968','#7cbd4b','#a3df70','#88ca54'][i];x.save();x.translate(X(-14+i*7),Y(i%2?8:-7));trace(blob(12,7*u,.35,i+4,.6));x.fill();x.restore();}
    x.lineCap=x.lineJoin='round';
    const paths=()=>{for(const[a,c]of PATHS){x.beginPath();x.moveTo(X(a[0]),Y(a[1]));x.quadraticCurveTo(X((a[0]+c[0])/2),Y(a[1]*.75+c[1]*.25),X(c[0]),Y(c[1]));x.stroke();}x.beginPath();x.arc(X(0),Y(1),4.6*u,0,7);x.stroke();x.fill();};
    x.strokeStyle=x.fillStyle='#5da538';x.lineWidth=2.45*u;x.save();x.translate(0,.12*u);paths();x.restore();
    x.strokeStyle=x.fillStyle='#fff3d6';x.lineWidth=2.2*u;paths();
    for(const[r,c]of[[4.1,b.P],[3.3,'#fff3d6'],[3.0,b.A],[2.2,'#fff3d6']]){x.fillStyle=c;x.beginPath();x.arc(X(0),Y(1),r*u,0,7);x.fill();}
    for(let i=0;i<24;i++){x.save();x.translate(X(0),Y(1));x.rotate(i*PI/12);x.fillStyle='#fff3d6';x.beginPath();x.moveTo(3.4*u,-.16*u);x.lineTo(3.95*u,0);x.lineTo(3.4*u,.16*u);x.fill();x.restore();}
    x.fillStyle='#4fb6e8';x.save();x.translate(X(14.6),Y(3.6));trace(blob(9,2.6*u,.3,9,.62));x.lineWidth=.35*u;x.stroke();x.fill();x.restore();
    for(let i=0;i<260;i++){const a=R()*W-W/2,c=R()*D-D/2;if(Math.hypot(a,c-1)<5.4||Math.abs(a)<1.8)continue;x.strokeStyle='#6fb343';x.lineWidth=.06*u;x.beginPath();x.moveTo(X(a)-.16*u,Y(c)-.18*u);x.lineTo(X(a),Y(c));x.lineTo(X(a)+.16*u,Y(c)-.18*u);x.stroke();}
    x.textAlign='center';x.font=`600 ${1.05*u}px Fredoka,sans-serif`;if(names)for(const[t,a,c]of LABELS){x.lineWidth=.28*u;x.strokeStyle='#fff3d6';x.strokeText(t,X(a),Y(c));x.fillStyle='#14234a';x.fillText(t,X(a),Y(c));}
    const q=x.createLinearGradient(X(-2.2),0,X(2.2),0);[[0,'rgba(20,35,74,0)'],[.47,'rgba(20,35,74,.16)'],[.5,'rgba(20,35,74,.4)'],[.53,'rgba(255,255,255,.2)'],[1,'rgba(255,255,255,0)']].forEach(a=>q.addColorStop(...a));x.fillStyle=q;x.fillRect(0,0,w,h);});
  const top=new T.Mesh(new T.PlaneGeometry(W,D),patch(new T.MeshLambertMaterial({map}),{grain:.1}));top.rotation.x=-PI/2;top.receiveShadow=true;g.add(top);
  const book=grp(g);for(let i=0;i<7;i++)add(book,G.box(W+.1+i*.05,.09,D+.1+i*.05),paint(i%2?'#e9dfc8':'#fffaf0'),0,-.08-i*.1,0);add(book,G.box(W+2,.3,D+2),paint('P'),0,-.92,0);bake(book);
  const table=new T.Mesh(new T.PlaneGeometry(200,200),new T.ShadowMaterial({color:'#0b3c78',opacity:.28}));table.rotation.x=-PI/2;table.position.y=-1.08;table.receiveShadow=true;g.add(table);
  /* every prop hangs from a hinge on its front crease */
  const item=(x,z,build,sq)=>{const out=grp(g,x,.01,z),h=grp(out);build(h);bake(h);items.push({h,d:Math.hypot(x,z-6)*.018,sq});return h;};
  const cut=(h,s,c,z=0,y=0,x=0,t=.09,ry=0)=>{const p=G.card(s,t);for(const q of p.groups){const e=new T.BufferGeometry();for(const a of['position','normal','uv']){const A=p.attributes[a],n=A.itemSize;e.setAttribute(a,new T.BufferAttribute(A.array.slice(q.start*n,(q.start+q.count)*n),n));}add(h,e,paint(q.materialIndex?'#fffdf6':c),x,y,z,{r:[0,ry,0]});}};
  const tree=(x,z,s=1,c=['#2f8f46','#3fa852','#63c25c'],seed=1)=>item(x,z,h=>{cut(h,rr(-.16*s,0,.32*s,1.5*s,.05),'#8a5a36',-.05);[[1.25,-.12,2.1],[.98,.06,2.0],[.66,.24,1.9]].forEach(([r,zz,yy],k)=>cut(h,blob(9,r*s,.28,seed+k,1.08),c[k],zz,yy*s,(k-1)*.1));cut(h,blob(9,1.05*s,.28,seed+7,1.1),c[1],0,2.05*s,0,.09,PI/2);});
  const cone=(x,z,s=1)=>item(x,z,h=>{cut(h,rr(-.12*s,0,.24*s,.8*s,.03),'#8a5a36');for(let i=0;i<3;i++){const w=(1.15-i*.27)*s,y=(.55+i*.72)*s,q=new T.Shape();q.moveTo(-w,y);for(let j=0;j<6;j++)q.quadraticCurveTo(-w+(j+.5)*w/3,y-.16*s,-w+(j+1)*w/3,y);q.lineTo(0,y+1.25*s);q.lineTo(-w,y);cut(h,q,['#1f7a5c','#2b9470','#46b184'][i],i*.1);}});
  const pleat=(h,w,d,y,c1,c2,n=12,rise=1)=>{for(const sd of[-1,1])for(let i=0;i<n;i++){const a=w/n;add(h,G.box(a*1.03,.07,Math.hypot(d/2,rise)),paint(i%2?c1:c2,{flat:1}),-w/2+a*(i+.5),y+rise/2,-(d-.8)/2+sd*d/4,{r:[sd*Math.atan2(rise,d/2),0,(i%2?1:-1)*.22]});}};
  const house=(x,z,w,ht,d,c,roof,holes,gable,extra)=>item(x,z,h=>{
    const s=new T.Shape();s.moveTo(-w/2,0);s.lineTo(w/2,0);s.lineTo(w/2,ht);
    if(gable=='step'){const n=4,q=w/2/(n+.6);for(let i=0;i<n;i++){s.lineTo(w/2-i*q,ht+(i+1)*.34);s.lineTo(w/2-(i+1)*q,ht+(i+1)*.34);}for(let i=n-1;i>=0;i--){s.lineTo(-w/2+(i+1)*q,ht+(i+1)*.34);s.lineTo(-w/2+i*q,ht+(i+1)*.34);}}
    else if(gable=='arc')s.absellipse(0,ht,w/2,1.5,0,PI,false);
    s.lineTo(-w/2,ht);s.lineTo(-w/2,0);holes.forEach(q=>s.holes.push(q));cut(h,s,c,0);
    for(const k of[-1,1])add(h,G.box(.09,ht,d),paint(c),k*(w/2-.05),ht/2,-d/2);add(h,G.box(w-.1,ht-.1,.05),paint('#ffe08a'),0,ht/2,-.7);add(h,G.box(w,ht,.08),paint(c),0,ht/2,-d);
    if(gable)add(h,G.box(w+.1,.09,d),paint(roof[0]),0,ht-.02,-d/2-.05);else pleat(h,w+.7,d+.8,ht,...roof);
    extra&&extra(h,w,ht,d);},1);
  const wins=(n,w,y,ww,hh,skip=[])=>Array.from({length:n},(_,i)=>skip.includes(i)?null:arch(-w/2+w/n*(i+.5),y,ww,hh)).filter(Boolean);
  // Learning Centre: a tunnel-book portal, card behind card
  item(0,-9.4,h=>{const cs=['P','A','T','#ff7a59','#ffd23f','#fffdf6'];
    for(let i=0;i<6;i++){const o=3.5-i*.42,s=new T.Shape(),n=9;s.moveTo(-o,0);s.lineTo(-o,2.6);for(let j=0;j<n;j++){const a1=PI-(j+1)/n*PI,am=PI-(j+.5)/n*PI,k=o*(i%2?1:1.13);s.quadraticCurveTo(Math.cos(am)*k,2.6+Math.sin(am)*k,Math.cos(a1)*o,2.6+Math.sin(a1)*o);}s.lineTo(o,0);s.lineTo(o-.55,0);s.lineTo(o-.55,2.6);s.absarc(0,2.6,o-.55,0,PI,false);s.lineTo(-o+.55,0);s.lineTo(-o,0);cut(h,s,cs[i],-i*.5);}
    cut(h,arch(0,0,3.6,4.6),'#2a1a5e',-3.1);
    const star=(x,y,r)=>{const s=new T.Shape();for(let i=0;i<10;i++){const a=PI/2+i*PI/5,q=i%2?r*.45:r;i?s.lineTo(Math.cos(a)*q,Math.sin(a)*q):s.moveTo(Math.cos(a)*q,Math.sin(a)*q);}s.closePath();cut(h,s,'#ffd23f',-2.9,y,x);};
    star(0,2.6,.55);star(-.7,3.4,.25);star(.7,1.7,.3);star(-.6,1.4,.2);star(.6,3.6,.18);},1);
  for(const d of[-1,1])house(d*5.4,-10,3.6,3,3,'#ff8f6b',['#ffd23f','#ffe27a'],wins(2,3.6,1,.8,1.4),null);
  house(-12,-8.2,6.4,3.2,3.6,'#7a5cf0',['#5a3fd0'],[arch(0,0,1.5,2.3),...wins(4,6.2,1.1,.7,1.3,[1,2])],'arc',(h,w,ht)=>{cut(h,rr(-1.5,0,3,.95,.1),'#fffdf6',.12,ht+.1);add(h,G.box(2.5,.12,.04),paint('T'),0,ht+.72,.23);add(h,G.box(1.7,.12,.04),paint('P'),-.4,ht+.42,.23);});
  house(9.6,-1.6,6,3.4,3.4,'#ff6b57',['#c93a2f'],[arch(0,0,1.4,2.2),...wins(4,5.8,1,.75,1.6,[1,2])],'step',(h,w,ht)=>{let x=-1.9;const R=rng(5);for(let i=0;i<9;i++){const a=.3+R()*.18,b=1.3+R()*.8;add(h,G.box(a,b,.9),paint(['P','A','T','#fffdf6','#2f8f46'][i%5]),x+a/2,ht+b/2+.05,-1.2,{r:[0,0,i==8?-.22:0]});x+=a+.05;}});
  house(12.2,-9,5,2.8,3,'#23b7a4',['#fffdf6','#a8f0e4'],[arch(0,0,1.3,2),...wins(3,5,1,.8,1.2,[1])],null);
  house(-10,7.7,5.6,2.8,3,'#ffb42e',['#ff6b57','#fffdf6'],[arch(0,0,1.5,2.1),...wins(3,5.6,.9,1.1,1.4,[1])],null,(h,w)=>{for(let i=0;i<9;i++)add(h,G.box(w/9,.06,1.1),paint(i%2?'#fffdf6':'#ff6b57'),-w/2+w/9*(i+.5),2.35,.5,{r:[.35,0,0]});});
  // Tutor pavilion: a folded paper fan on four strips
  item(-9.3,-1.4,h=>{for(const a of[-1.9,1.9])for(const b of[0,-2.8])add(h,G.box(.22,2.6,.22),paint('#fffdf6'),a,1.3,b);for(let i=0;i<20;i++){const a=i/20*PI*2;add(h,G.box(.86,.06,2.9),paint(i%2?'P':'#fffdf6',{flat:1}),Math.sin(a)*1.35,3.15,-1.4+Math.cos(a)*1.35).rotation.set(.42,a,0,'YXZ');}add(h,G.sph(.22),paint('A'),0,3.9,-1.4);add(h,G.box(5,.16,3.8),paint('#ffe08a'),0,.08,-1.4);cut(h,rr(-1.1,.5,2.2,1.4,.08),'#17614a',-2.7);});
  // Garden lab greenhouse
  item(9.6,7.2,h=>{for(let i=0;i<=5;i++){const s=arch(0,0,4.4,3.6);s.holes.push(arch(0,.02,4.1,3.42));cut(h,s,'#fffdf6',-i*.62);}for(let i=0;i<5;i++)cut(h,blob(7,.55,.4,i+2,1.3),['#3fa852','#ff6b9a','#63c25c','#ffd23f','#2f8f46'][i],-.5-i*.5,.8,-1.3+i*.65);},1);
  // landmark: the emblem on a folded plinth
  const em=item(0,-1.6,h=>{add(h,G.cyl(1.2,1.5,.5,10),paint('#fffdf6',{flat:1}),0,.25,-.6);add(h,G.cyl(.9,1.1,.35,10),paint('A',{flat:1}),0,.65,-.6);});
  const ep=new T.Mesh(new T.PlaneGeometry(2.5,2.5),patch(new T.MeshLambertMaterial({map:emb,transparent:true,alphaTest:.12,side:T.DoubleSide})));ep.position.set(0,2.05,-.55);ep.castShadow=true;em.add(ep);
  item(3.9,-2.8,h=>{for(const d of[-1,1])add(h,G.box(.16,2.2,.16),paint('#8a5a36'),d*.95,1.1,0);cut(h,rr(-1.1,0,2.2,1.4,.08),'#14234a',0,.9);for(const[a,b,c]of[[-.65,1.65,'#ff6b57'],[0,1.75,'#ffd23f'],[.62,1.6,'#fffdf6'],[-.4,1.05,'#8fe388'],[.35,1.1,'T']])cut(h,rr(-.24,0,.48,.45,.03),c,.1,b,a);});
  [[-15.5,2],[-16,10.5],[-5.6,11],[5.4,11.6],[15.6,11],[16.6,-3.6],[-16.8,-2.6],[6.1,3.2],[-5.8,5.2],[-4.9,-5.6]].forEach(([x,z],i)=>i%3==1?cone(x,z,1.15):tree(x,z,.95+(i%3)*.13,i%4==2?['#d9571f','#f2792e','#ffab4a']:undefined,i*3+1));cone(5.4,-6,1);cone(17,6.6,1.3);cone(-6,-3.6,.7);
  const R=rng(11);for(let i=0;i<22;i++){const x=(R()*2-1)*17,z=(R()*2-1)*12.6;if(Math.hypot(x,z-1)<5.8||Math.abs(x)<2)continue;item(x,z,h=>{const c=['#ff6b9a','#ffd23f','#fffdf6','#ff7a59'][i%4];for(let k=0;k<3;k++){add(h,G.box(.04,.4+k*.1,.04),paint('#2f8f46'),(k-1)*.24,.2,k*.05);cut(h,blob(6,.17,.5,i+k),c,k*.05,.45+k*.1,(k-1)*.24,.05);}});}
  for(let l=0;l<3;l++)item(0,-13.2-l*.55,h=>{const s=new T.Shape();s.moveTo(-19.6,0);for(let i=0;i<=40;i++)s.lineTo(-19.6+i*.98,[2.4,4.1,5.9][l]+Math.sin(i*.42+l*2)*[.6,.9,1.3][l]+Math.sin(i*.19+l)*.6);s.lineTo(19.6,0);s.lineTo(-19.6,0);cut(h,s,['#4fae5b','#2f9a7a','#3b86c4'][l]);});
  item(8.6,-14.75,h=>{add(h,G.box(.12,9,.05),paint('#fffdf6'),0,4.5,0);const s=new T.Shape();for(let i=0;i<32;i++){const a=i/32*PI*2,r=i%2?1.9:2.4;i?s.lineTo(Math.cos(a)*r,Math.sin(a)*r):s.moveTo(r,0);}s.closePath();cut(h,s,'#ffd23f',.1,9.4);cut(h,blob(24,1.5,0,1),'#ffb42e',.22,9.4);});
  const clouds=[[-9,9.5,-10,1.2],[3,10.8,-12,1],[13,8.6,-7,.9],[-15,8,-3,.8]].map(([x,y,z,s],i)=>{const c=grp(g,x,y,z),q=new T.Shape();q.moveTo(-2*s,0);q.bezierCurveTo(-2.7*s,.9*s,-1.6*s,1.4*s,-1.2*s,1*s);q.bezierCurveTo(-.9*s,2*s,.5*s,2*s,.7*s,1.15*s);q.bezierCurveTo(1.4*s,1.7*s,2.6*s,.9*s,2*s,0);q.lineTo(-2*s,0);cut(c,q,'#fffdf6');for(const d of[-1,1])add(c,G.box(.025,14,.025),paint('#fffdf6'),d*s,8,0,{cast:false});bake(c);c.userData={x,i};return c;});
  const lines=grp(g);for(const e of[-4.6,4.6])add(lines,G.box(.14,3.4,.14),paint('#fffdf6'),e,1.7,-4.4);for(let i=0;i<17;i++){const t=(i+.5)/17,s=new T.Shape();s.moveTo(-.22,0);s.lineTo(.22,0);s.lineTo(0,-.5);s.closePath();cut(lines,s,['P','A','T','#fffdf6'][i%4],-4.4,3.3-Math.sin(t*PI)*.75,lerp(-4.6,4.6,t),.03);}bake(lines);items.push({h:lines,d:.1,line:1});
  const people=crowd(g,paint,[[2.5,3.4,-.5,'phone',CAST[0]],[-3,-.9,.6,'idle',CAST[1]],[-3.7,.4,1.2,'explain',CAST[3]],[6.6,-.2,-.5,'idle',CAST[4]],[-5.6,7.6,.4,'celebrate',CAST[5]],[4.4,6.2,-1,'idle',CAST[2]]]);
  const tutor=person(paint,{skin:'#5f3724',hair:'#e9e2d8',style:'bun',top:'P',dress:1,plain:1,glasses:1,mood:'warm',legs:'#5f3724'});tutor.g.position.set(-8.4,.16,-2);tutor.g.rotation.y=.5;tutor.pose='explain';tutor.g.scale.setScalar(1.1);g.add(tutor.g);
  let f=1,named=false;
  return{group:g,paint,people,tutor,sun,name:'paper',bend:0,cam:{off:[0,11.5,17.5],fov:33},start:[.6,5.2],bg:'#56b9ee',
    brand(b){paint.set(b);paintMap(b,named);},
    ok:(x,z)=>Math.abs(x)<18.6&&z<14&&z>-9.2,solids:[[-9.3,-3.6,1.7],[9.6,-3.2,3.2],[-12,-9.8,3.5],[12.2,-10.4,3],[-10,6.2,3],[9.6,5.6,2.4],[0,-2.2,1.5],[3.9,-2.8,1],[-5.4,-11,2],[5.4,-11,2]],
    spots:[{x:0,z:-7.8,y:4.4,t:'Open the course portal',a:'lesson'},{x:-8.2,z:-.6,y:3.1,t:'Talk to Mrs Tembo',a:'lesson'},{x:9.6,z:0,y:3.6,t:'Join a focus table',a:'phone'},{x:2.5,z:3.4,y:2.7,t:'Wave to Chipo',a:'wave',who:0},{x:9.6,z:8.6,y:3,t:'Open the leaf experiment',a:'lesson'}],
    lever:v=>{f=v;},flat:()=>1-f,
    tick(t){if((f<.45)!=named){named=f<.45;paintMap(paint.brand,named);}for(const i of items){const e=backOut((f-i.d)/(1-.42));if(i.line)i.h.scale.y=Math.max(.01,e);else{i.h.rotation.x=-(1-e)*PI/2*.985;i.h.scale.z=i.sq?Math.max(.03,e):1;i.h.position.y=.02+(1-clamp(e))*.04;}}
      clouds.forEach(c=>{c.position.x=c.userData.x+Math.sin(t*.25+c.userData.i)*.5;c.rotation.y=Math.sin(t*.4+c.userData.i)*.1;c.visible=f>.35;});}
  };
}

/* ============ 2. WOVEN: the ground is one long printed cloth, rolling over the horizon ============ */
function worldCloth(emb){
  const g=new T.Group(),paint=Paint('cloth'),W=36,D=64,Z0=-10;let brand=paint.brand,motif='river';
  const sun=lights(g,'#fff0dc','#a070b0',2.0,'#ffdca8',2.9,[-16,17,13],25);
  const print=canvasTex(512,512,()=>{}),small=canvasTex(512,512,()=>{}),garment=canvasTex(512,512,()=>{}),ground=canvasTex(1536,2730,()=>{});small.repeat.set(3,1);garment.repeat.set(3,1.4);
  const paintAll=()=>{const b={...brand,C:'#fff4dd'};for(const t of[print,small,garment])t.redraw((x,s)=>MOTIFS[motif](x,s,b));
    const tile=document.createElement('canvas');tile.width=tile.height=240;MOTIFS[motif](tile.getContext('2d'),240,b);
    ground.redraw((x,w,h)=>{const u=w/W,X=v=>(v+W/2)*u,Y=v=>(v-Z0+D/2)*u;
      x.fillStyle='#3fae5c';x.fillRect(0,0,w,h);x.fillStyle='#5cc46f';for(let i=0;i<19;i++)for(let j=0;j<34;j++){x.save();x.translate(X(-18+i*2+(j%2)),Y(-42+j*2));x.rotate((i+j)%2?.6:-.6);for(const d of[-1,1]){x.beginPath();x.ellipse(d*.3*u,0,.18*u,.52*u,d*.5,0,7);x.fill();}x.restore();}
      const strip=(x0,y0,x1,y1,wd)=>{const L=Math.hypot(x1-x0,y1-y0);x.save();x.translate(X(x0),Y(y0));x.rotate(Math.atan2(y1-y0,x1-x0));x.fillStyle='#23804a';x.fillRect(0,(-wd/2+.12)*u,L*u,wd*u);x.fillStyle='#ffe3ae';x.fillRect(0,-wd/2*u,L*u,wd*u);for(const s of[-1,1]){x.fillStyle=b.P;x.fillRect(0,(s*(wd/2-.22)-.13)*u,L*u,.26*u);x.fillStyle=b.A;for(let i=0;i<L/.5;i++){x.beginPath();x.moveTo(i*.5*u,s*(wd/2-.45)*u);x.lineTo((i*.5+.5)*u,s*(wd/2-.45)*u);x.lineTo((i*.5+.25)*u,s*(wd/2-.75)*u);x.fill();}}x.restore();};
      strip(-9,-.5,9,-.5,2.6);strip(-9.5,8.6,9.5,8.6,2.4);strip(0,22,0,-42,3.2);strip(-11,-7.6,11,-7.6,2.4);
      const disc=(r,c)=>{x.fillStyle=c;x.beginPath();x.arc(X(0),Y(1),r*u,0,7);x.fill();};
      disc(5.4,b.P);disc(5.1,x.createPattern(tile,'repeat'));disc(3.7,'#ffe3ae');
      for(let k=0;k<28;k++){x.save();x.translate(X(0),Y(1));x.rotate(k*PI/14);x.fillStyle=k%2?b.A:b.T;x.beginPath();x.moveTo(3.5*u,-.3*u);x.lineTo(2.75*u,0);x.lineTo(3.5*u,.3*u);x.fill();x.restore();}x.strokeStyle=b.P;x.lineWidth=.16*u;x.beginPath();x.arc(X(0),Y(1),2.5*u,0,7);x.stroke();
      for(const s of[0,1]){x.save();x.translate(s?w-1.5*u:0,0);x.fillStyle=x.createPattern(tile,'repeat');x.fillRect(0,0,1.5*u,h);x.fillStyle='#fff4dd';x.fillRect(s?-.12*u:1.5*u,0,.12*u,h);x.restore();}});
  };
  const gm=new T.Mesh(new T.PlaneGeometry(W,D,1,90),patch(new T.MeshLambertMaterial({map:ground}),{grain:.05}));gm.rotation.x=-PI/2;gm.position.z=Z0;gm.receiveShadow=true;gm.frustumCulled=false;g.add(gm);
  const edge=grp(g);for(const s of[-1,1]){const e=new T.Mesh(new T.PlaneGeometry(D,2.2,90,1),paint('#fff4dd',{two:1}));e.position.set(s*W/2,-1.1,Z0);e.rotation.y=s*PI/2;edge.add(e);for(let i=0;i<120;i++)add(edge,G.box(.5,.05,.12),paint(i%2?'A':'#fff4dd'),s*(W/2+.25),-.02,Z0-D/2+i*D/120);}bake(edge);
  const prop=(x,z,b,ry=0)=>{const h=grp(g,x,0,z,ry);b(h);bake(h);return h;};
  const frieze=paint('P',{map:small});
  const breeze=(h,x,y,z,nx,ny,c='#fff0d2')=>{for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){add(h,new T.TorusGeometry(.19,.05,6,14),paint(c),x+(i-nx/2+.5)*.5,y+j*.5+.25,z);add(h,G.box(.06,.5,.12),paint(c),x+(i-nx/2)*.5,y+j*.5+.25,z);add(h,G.box(.5,.06,.12),paint(c),x+(i-nx/2+.5)*.5,y+j*.5,z);}add(h,G.box(.06,ny*.5,.12),paint(c),x+nx*.25,y+ny*.25,z);add(h,G.box(nx*.5,.06,.12),paint(c),x,y+ny*.5,z);};
  const block=(x,z,w,ht,d,c,roof,more)=>prop(x,z,h=>{
    add(h,G.rbox(w,ht,d,.35),paint(c),0,0,-d/2);add(h,G.rbox(w+1.5,.3,d+2.2,.2),paint(roof),0,ht+.12,-d/2+.35,{r:[.05,0,0]});
    add(h,G.box(w*.96,.55,.05),frieze,0,ht-.45,.04);for(const s of[-1,1])add(h,G.cyl(.12,.15,ht+.1,12),paint('#fff4dd'),s*(w/2+.35),ht/2,1.05);
    add(h,G.box(w+1.2,.14,1.5),paint('#e8b06a'),0,.07,.7);add(h,G.rbox(1.3,2.05,.12,.2),paint('#2b1c4a'),0,.1,.02);add(h,G.rbox(1.05,1.85,.12,.18),paint('#ffc56b'),0,.1,.06);
    for(const s of[-1,1]){const X=s*w*.33;add(h,G.rbox(w*.24,1.3,.1,.12),paint('#2b1c4a'),X,.85,0);breeze(h,X,.98,.1,Math.max(2,Math.round(w*.24/.5)),2);}
    more&&more(h,w,ht,d);});
  // Learning Centre: a curtain-of-strips portal under a loom
  block(-6.1,-11,4.6,3.1,3.6,'#ff7a4d','#2a2e86');block(6.1,-11,4.6,3.1,3.6,'#ff7a4d','#2a2e86');
  prop(0,-10.6,h=>{for(const s of[-1,1])add(h,G.rbox(.7,6.4,.8,.25),paint('#2a2e86'),s*2.5,0,0);add(h,G.rbox(6.4,.8,.9,.25),paint('#2a2e86'),0,5.7,0);add(h,G.box(5.8,.5,.06),frieze,0,6.1,.5);for(let i=0;i<9;i++)add(h,G.cyl(.06,.06,1.4,8),paint(i%2?'A':'#fff4dd'),-2.4+i*.6,7.1,0);add(h,G.rbox(6,.35,.5,.15),paint('T'),0,7.7,0);add(h,G.box(4.4,5.6,.05),paint('#ffd27a',{glow:1}),0,2.8,-.5);});
  const strips=[];for(let i=0;i<9;i++){const s=grp(g,-1.92+i*.48,5.6,-10.3),m=new T.Mesh(new T.PlaneGeometry(.45,5.3),i%2?paint('P',{map:garment,two:1}):paint(['A','T','P'][i%3],{two:1}));m.position.y=-2.65;m.castShadow=true;s.add(m);strips.push(s);}
  block(-11.6,-9,6,3.6,4,'#8b63e6','#ffb42e',(h,w,ht)=>{add(h,G.rbox(3.4,1.7,.15,.15),paint('#2b1c4a'),0,ht+.45,.9);add(h,G.box(3.05,1.35,.05),paint('#dff6ff',{glow:1}),0,ht+1.28,1.0);add(h,G.box(1.6,.13,.03),paint('P'),-.5,ht+1.5,1.04);add(h,G.box(2.2,.13,.03),paint('T'),-.2,ht+1.2,1.04);});
  block(10.6,-2.2,6,3.3,4,'#f7b23b','#c93a2f',(h,w,ht)=>{for(let i=0;i<6;i++)add(h,G.rbox(.28+.06*(i%3),.9+.18*(i%2),.7,.08),paint(['P','T','#1f8f63','#fff4dd','#ff7a4d'][i%5]),-1.2+i*.45,ht+.35,-.8);});
  block(12,-9.6,5,3,3.6,'#19a095','#fff0d2');block(-10.8,9.6,5.6,3,3.6,'#f2668b','#1f8f63',h=>{for(let i=0;i<3;i++){add(h,G.cyl(.5,.42,.09,18),paint('#fff4dd'),-2+i*2,.75,2.6);add(h,G.cyl(.07,.07,.7,8),paint('#2b1c4a'),-2+i*2,.37,2.6);}});
  // Tutor pavilion: hung cloth roof. The sag is modelled, so there is no cloth simulation.
  {const w=5.2,d=4.2,y=3.7,q=new T.PlaneGeometry(w,d,14,10);q.rotateX(-PI/2);const p=q.attributes.position;for(let i=0;i<p.count;i++){const a=p.getX(i)/w*2,b=p.getZ(i)/d*2;p.setY(i,-.7*(1-a*a*.85)*(1-b*b*.4)+(b>0?-.35*b:0));}q.computeVertexNormals();add(g,q,paint('P',{map:print,two:1}),-9.4,y,-1.9);
    prop(-9.4,-1.9,h=>{for(const a of[-1,1])for(const b of[-1,1]){add(h,G.cyl(.09,.11,y+.2,10),paint('#fff4dd'),a*w/2,y/2,b*d/2);add(h,G.sph(.17,12,8),paint('A'),a*w/2,y+.2,b*d/2);}add(h,G.rbox(5.4,.18,4.4,.1),paint('#e8b06a'));add(h,G.rbox(2.6,1.5,.12,.12),paint('#17614a'),.2,.9,-1.7);add(h,G.rbox(1.5,.12,.8,.06),paint('#8a4a2a'),1.3,.75,0);add(h,G.box(.12,.75,.6),paint('#8a4a2a'),1.3,.4,0);});}
  const lampL=new T.PointLight('#ffe2b8',26,9,1.6);lampL.position.set(-8,2.9,2);g.add(lampL);
  // breeze-block garden lab
  prop(10.2,7,h=>{add(h,G.rbox(5.4,.25,4,.1),paint('#e8b06a'),0,0,-2);breeze(h,0,.25,-3.8,10,5);for(const s of[-1,1])breeze(grp(h,s*2.6,0,-2,PI/2),0,.25,0,7,3);for(let i=0;i<4;i++){add(h,G.rbox(.9,.55,.8,.1),paint(['#ff7a4d','A','P','T'][i]),-1.8+i*1.2,.25,-1.6);add(h,G.ico(.55,1),paint(['#2aa674','#4fc06b','#1f8f63','#7bcf4f'][i]),-1.8+i*1.2,1.2,-1.6,{s:[1,1.25,1]});}});
  const jac=(x,z,s,c)=>prop(x,z,h=>{add(h,G.cyl(.16*s,.3*s,2.4*s,10),paint('#6b3f2d'),0,1.2*s,0);for(const d of[-1,1])add(h,G.cyl(.09*s,.15*s,1.7*s,8),paint('#6b3f2d'),d*.55*s,2.7*s,0,{r:[0,0,-d*.75]});const R=rng(Math.round(x*7+z));for(let i=0;i<10;i++){const a=i*2.4,r=(i?1.35:0)*s;add(h,G.ico((.95+R()*.35)*s,2),paint(c[i%c.length]),Math.cos(a)*r,(3.7+R()*.8+(i?0:.6))*s,Math.sin(a)*r*.8,{s:[1,.72,1]});}for(let i=0;i<16;i++)add(h,G.cyl(.09,.09,.02,6),paint(c[i%c.length]),(R()-.5)*4.6*s,.02,(R()-.5)*3.8*s,{cast:false});});
  const J=['#9a78f2','#8560e0','#b79bff'],F=['#ff5a3c','#ff7a3c','#e23d2e'],L=['#1f8f63','#2fb074','#157a55'];
  [[-5.8,-4.6,1,J],[6,-5,1.05,J],[-15.4,2.4,1.15,F],[15.4,2.4,1.1,J],[9.4,13.4,1,F],[-4.9,12.6,1.05,J],[-15.6,-3.8,1,J],[15.6,-6,1,L],[-15.4,6.4,1,L],[4.8,-17,1.1,J],[-5,-18,1.2,F],[-13,-17,1.2,J],[12,-18,1.2,L],[15.3,13,1,J],[2.6,-25,1.1,J],[-9,-26,1.2,L],[8,-26,1.2,F]].forEach(a=>jac(...a));
  // the campus shuttle: fast travel you can see
  prop(5.6,8.4,h=>{add(h,G.rbox(1.7,1.55,3.6,.3),paint('#2f7df6'),0,.35,0);add(h,G.box(1.74,.28,3.3),paint('#fff4dd'),0,.95,0);add(h,G.rbox(1.55,.55,2.9,.2),paint('#1b1838'),0,1.27,.1);add(h,G.rbox(1.6,.15,3.1,.1),paint('#fff4dd'),0,1.86,.05);for(const a of[-1,1])for(const b of[-1,1]){add(h,G.cyl(.36,.36,.24,18),paint('#1b1838'),a*.78,.36,b*1.15,{r:[0,0,PI/2]});add(h,G.cyl(.16,.16,.26,12),paint('A'),a*.79,.36,b*1.15,{r:[0,0,PI/2]});}for(const a of[-1,1])add(h,G.sph(.14,10,8),paint('#fff2b0',{glow:1}),a*.55,.8,1.78);},-1.3);
  prop(0,-1.4,h=>{add(h,G.cyl(1.25,1.45,.45,28),paint('#fff4dd'),0,.22,0);add(h,G.cyl(1.05,1.05,.3,28),paint('P'),0,.55,0);for(const s of[-1,1])add(h,G.cyl(.1,.12,3.4,12),paint('#6b3f2d'),s*1.35,1.9,0);add(h,G.cyl(.1,.1,3.1,12),paint('#6b3f2d'),0,3.55,0,{r:[0,0,PI/2]});});
  const flag=add(g,new T.PlaneGeometry(2.4,2.5),paint('P',{map:print,two:1}),0,2.25,-1.42);
  add(g,G.cyl(.86,.86,.06,32),paint('#fff4dd'),0,2.3,-1.36,{r:[PI/2,0,0]});const ep=new T.Mesh(new T.PlaneGeometry(1.35,1.35),patch(new T.MeshLambertMaterial({map:emb,transparent:true,alphaTest:.12})));ep.position.set(0,2.32,-1.3);g.add(ep);
  prop(3.9,-2.6,h=>{for(const s of[-1,1])add(h,G.cyl(.08,.08,2.4,8),paint('#6b3f2d'),s,1.2,0);add(h,G.rbox(2.3,1.4,.14,.1),paint('#fff4dd'),0,1,0);for(const[a,b,c]of[[-.7,1.95,'P'],[0,1.9,'A'],[.68,1.95,'T'],[-.45,1.35,'#1f8f63'],[.4,1.35,'#ff7a4d']])add(h,G.box(.5,.45,.04),paint(c),a,b,.1);});
  for(const[x,z]of[[-2.9,-1.9],[-3.9,3.9]])prop(x,z,h=>{add(h,G.cyl(.42,.3,.7,16),paint('#ff7a4d'),0,.35,0);for(let i=0;i<7;i++)add(h,G.sph(.3,10,8),paint('#2fb074'),Math.sin(i*.9)*.24,1.05,Math.cos(i*.9)*.24,{s:[.32,1.5,.32]}).rotation.set(Math.cos(i*.9)*.5,0,-Math.sin(i*.9)*.5);});
  const wear=o=>({...o,map:garment,wrap:garment});
  const people=crowd(g,paint,[[2.5,3.4,-.5,'phone',CAST[0]],[-2.9,.4,.8,'idle',wear(CAST[2])],[-1.9,.9,-1,'explain',CAST[1]],[7.4,.2,-.4,'idle',wear(CAST[4])],[-6.6,10.4,.4,'celebrate',CAST[5]],[3.4,7,-.6,'idle',wear(CAST[3])]]);
  const tutor=person(paint,{skin:'#5f3724',style:'wrap',wrap:garment,map:garment,dress:1,glasses:1,mood:'warm',legs:'#5f3724'});tutor.g.position.set(-8.9,.18,-1.5);tutor.g.rotation.y=.5;tutor.pose='explain';tutor.g.scale.setScalar(1.1);g.add(tutor.g);
  return{group:g,paint,people,tutor,sun,name:'cloth',bend:.0165,cam:{off:[0,10.4,17.8],fov:33},start:[.6,4.8],bg:skyTex([[0,'#1fa7c9'],[.38,'#7fd3cf'],[.62,'#ffd98a'],[1,'#ffb347']]),garment,
    brand(b){brand=b;paint.set(b);paintAll();},motif(m){motif=m;paintAll();},
    ok:(x,z)=>Math.abs(x)<15.8&&z<15&&z>-9.6,solids:[[-9.2,-3.8,1.3],[10.6,-4.2,3.4],[-11.6,-11,3.6],[12,-11.4,3],[-10.8,7.8,3.1],[10.2,5,2.8],[0,-1.4,1.5],[3.9,-2.6,1.1],[5.6,8.4,1.7],[-6.1,-12.8,2.9],[6.1,-12.8,2.9]],
    spots:[{x:0,z:-8.6,y:4.4,t:'Step through the portal',a:'lesson'},{x:-8.2,z:-.3,y:3.2,t:'Talk to Mrs Tembo',a:'lesson'},{x:10.6,z:-.4,y:3.6,t:'Join a focus table',a:'phone'},{x:2.5,z:3.4,y:2.7,t:'Wave to Chipo',a:'wave',who:0},{x:4.2,z:9.8,y:3,t:'Ride the campus shuttle',a:'phone'},{x:10.2,z:8,y:3,t:'Open the leaf experiment',a:'lesson'}],
    lever(){},flat:()=>0,
    tick(t){strips.forEach((s,i)=>{s.rotation.x=Math.sin(t*1.5+i*.6)*.05+.03;s.rotation.y=Math.sin(t*1.1+i)*.22;});flag.rotation.x=Math.sin(t*1.2)*.012;}
  };
}

/* ============ 3. LAMPLIGHT: islands at dusk that take on colour as you master them ============ */
function worldGlow(emb){
  const g=new T.Group(),paint=Paint('glow');let m=.62,sm=.62;
  const sun=lights(g,'#a98cff','#ff7f86',1.12,'#ffb08c',1.15,[-14,20,12],24);
  const I=[{x:0,z:0,r:6.6,at:0},{x:-13.4,z:-4.4,r:4.7,at:.18},{x:13.4,z:-4.8,r:4.8,at:.38},{x:-11,z:10,r:4.3,at:.56},{x:11.4,z:9.4,r:4.4,at:.74},{x:0,z:-15.6,r:5.6,at:.9}];
  const R=rng(21),glows=[],lit=[];
  const glow=(i,h,x,y,z,s,c,o=1)=>glows.push([i,halo(h,x,y,z,s,c,o)]);
  const lampMat=(i,c)=>{const q=patch(new T.MeshBasicMaterial({color:c}));lit.push([i,q,new T.Color(c)]);return q;};
  I.forEach((s,i)=>{const h=grp(g,s.x,0,s.z);add(h,G.cyl(s.r,s.r*.93,.7,40),paint(['#5fbf8a','#58b89a','#6bbf78','#7cc46a','#4fbf9a','#68b98f'][i]),0,-.35,0);add(h,G.cyl(s.r*.93,s.r*.8,.55,26),paint('#c98a6a'),0,-.95,0);
    const n=[];for(let k=5;k>=0;k--)n.push([s.r*.8*(1-k/5)**.7,-1.2-k*s.r*.2]);add(h,G.lathe(n,9),paint('#8a5a78',{flat:1}));
    add(h,G.cyl(s.r*.62,s.r*.62,.04,40),paint('#f3bd8c'),0,.02,0,{cast:false});add(h,G.tor(s.r*.62,.1),paint(i%2?'A':'P'),0,.03,0,{r:[PI/2,0,0],cast:false});
    for(let k=0;k<9;k++){const a=R()*7,r=s.r*(.75+R()*.18);add(h,G.sph(.13,8,6),paint(['#ff9ac0','#ffd27a','#c7a6ff'][k%3]),Math.cos(a)*r,.18,Math.sin(a)*r);}
    bake(h);});
  const prop=(i,x,z,b)=>{const h=grp(g,I[i].x+x,0,I[i].z+z);b(h,i);bake(h);return h;};
  const dyn=q=>{q.userData.dyn=1;return q;};
  const lantern=(h,i,x,y,z,r,ht,c,ribs=6)=>{const R2=t=>r*(.42+.58*Math.sin(PI*(.08+t*.84))**.8),p=[];for(let k=0;k<=12;k++)p.push([R2(k/12),y+k/12*ht]);dyn(add(h,G.lathe(p,28),lampMat(i,c),x,0,z));for(let k=1;k<ribs;k++)add(h,G.tor(R2(k/ribs)+.01,.045,PI*2,32),paint('#fff1dc'),x,y+k/ribs*ht,z,{r:[PI/2,0,0]});
    add(h,G.cyl(r*.5,r*.6,.22,20),paint('P'),x,y+.04,z);add(h,G.cyl(r*.34,r*.62,.34,20),paint('P'),x,y+ht+.1,z);glow(i,h,x,y+ht/2,z,r*6.5,c,.42);};
  const door=(h,x,z,w=1.2,ht=2)=>{add(h,G.rbox(w+.3,ht+.18,.2,.3),paint('#fff1dc'),x,0,z);add(h,G.rbox(w,ht,.24,.28),paint('#3a1c52'),x,0,z+.02);};
  // hub landmark: a great lamp holding the academy emblem
  prop(0,0,-2.3,(h,i)=>{add(h,G.cyl(1.3,1.6,.5,28),paint('#fff1dc'),0,.25,0);add(h,G.cyl(.16,.24,1.4,12),paint('P'),0,1,0);dyn(add(h,G.sph(1.35,30,20),paint('#ffe7bd',{opacity:.35}),0,2.8,0,{cast:false}));add(h,G.tor(1.37,.07),paint('A'),0,2.8,0);add(h,G.cyl(.3,.55,.35,16),paint('A'),0,4.15,0);glow(i,h,0,2.8,0,7,'#ffc27a',.55);});
  const ep=new T.Mesh(new T.PlaneGeometry(1.75,1.75),new T.MeshBasicMaterial({map:emb,transparent:true,alphaTest:.12}));ep.position.set(0,2.8,-2.25);ep.renderOrder=4;g.add(ep);
  // tutor pavilion, library, student centre, garden lab, learning centre
  prop(1,0,-1.6,(h,i)=>{for(let k=0;k<6;k++){const a=k/6*PI*2;add(h,G.cyl(.09,.12,2.8,10),paint('#fff1dc'),Math.cos(a)*2.1,1.4,Math.sin(a)*2.1);}add(h,G.lathe([[2.75,0],[2.6,.2],[1.5,1.0],[.5,1.9],[.12,2.6],[0,2.7]],28),paint('P',{two:1}),0,2.7,0);add(h,G.tor(2.7,.1),paint('A'),0,2.75,0,{r:[PI/2,0,0]});add(h,G.cyl(2.4,2.5,.16,28),paint('#ffd9a8'),0,.08,0);dyn(add(h,G.sph(.42,18,12),lampMat(i,'#ffd48a'),0,2.45,0));glow(i,h,0,2.4,0,5,'#ffb765',.8);});
  prop(2,0,-1.8,(h,i)=>{lantern(h,i,0,0,0,2.3,3.7,'#ff9e6b',7);door(h,0,2.02);for(let k=0;k<5;k++)add(h,G.rbox(2.4-k*.3,.34,1.7-k*.2,.1),paint(['P','A','T','#fff1dc','#8f6bff'][k]),.1*(k%2),4.05+k*.35,0,{r:[0,k*.35,0]});lantern(h,i,-2.6,0,.7,.75,1.5,'#ffc27a',4);});
  prop(3,0,-1.6,(h,i)=>{lantern(h,i,-1.1,0,0,1.5,2.7,'#ff7f9e',6);lantern(h,i,1.4,0,.2,1.15,2,'#ffb765',5);door(h,-1.1,1.4,1,1.7);});
  prop(4,0,-1.6,(h,i)=>{dyn(add(h,new T.SphereGeometry(2.3,28,14,0,PI*2,0,PI/2),paint('#c8fff0',{opacity:.3,two:1}),0,.2,0,{cast:false}));for(let k=0;k<4;k++)add(h,G.tor(2.32,.06,PI,30),paint('#fff1dc'),0,.2,0,{r:[0,k*PI/4,0]});add(h,G.cyl(2.45,2.5,.3,30),paint('A'),0,.15,0);for(let k=0;k<6;k++){const a=k*1.05,s=.6+(k%3)*.25;add(h,G.cyl(.05,.07,s*1.6,7),paint('#3f9f78'),Math.cos(a)*1.1,s*.8+.3,Math.sin(a)*1.1);dyn(add(h,G.sph(.3*s+.1,14,10),lampMat(i,['#8fffd0','#ffd27a','#ff9ac0'][k%3]),Math.cos(a)*1.1,s*1.6+.4,Math.sin(a)*1.1,{s:[1,1.25,1]}));}glow(i,h,0,1.6,0,7.5,'#7dffc8',.45);});
  prop(5,0,-1.2,(h,i)=>{for(const s of[-1,1])lantern(h,i,s*3.4,0,-.3,1.25,3.2,s<0?'#ffb765':'#ff7f9e',7);add(h,G.tor(2.25,.28,PI*2,48),paint('P'),0,2.5,0);add(h,G.tor(1.92,.1,PI*2,48),paint('A'),0,2.5,.05);add(h,G.rbox(3.6,.5,1.6,.2),paint('#fff1dc'));dyn(add(h,new T.CircleGeometry(1.95,48),lampMat(i,'#ff9ad0'),0,2.5,0,{cast:false}));glow(i,h,0,2.5,.2,9,'#ff9ad0',.6);});
  const ring=[0,1,2].map(k=>{const q=new T.Mesh(new T.TorusGeometry(1.5-k*.5,.05,8,40,PI*1.5),lampMat(5,['#fff1dc','#ffd27a','#ffffff'][k]));q.position.set(0,2.5,-16.65);g.add(q);return q;});
  // balloon-seed trees and lamp posts
  const tree=(i,x,z,s,c)=>prop(i,x,z,h=>{add(h,G.cyl(.09*s,.2*s,2*s,9),paint('#7a4a68'),0,s,0);for(const[a,b,d,r]of[[0,2.7,0,1],[-.75,2.2,.2,.68],[.78,2.3,-.1,.72],[.1,2.1,.7,.55]])add(h,G.sph(r*s,20,14),paint(c),a*s,b*s,d*s,{s:[1,.92,1]});const l=lampMat(i,'#ffd48a');for(let k=0;k<4;k++)dyn(add(h,G.sph(.1,8,6),l,Math.cos(k*1.7)*.85*s,(1.55+.15*k)*s,Math.sin(k*1.7)*.75*s+.35));});
  [[0,-4.6,-2.9,1.05,'#3fa98a'],[0,5,-2.6,.95,'#a06be0'],[0,-5,2.6,.85,'#ff8fae'],[1,-3.4,1,.9,'#7a6be8'],[2,3.5,1.2,.95,'#ff8f7a'],[3,-3.2,1,.8,'#3fa98a'],[4,3.3,.7,.85,'#a06be0'],[5,-4,2.3,.9,'#ff8fae'],[5,4.2,2.2,.8,'#3fa98a']].forEach(a=>tree(...a));
  [[0,-3.6,1.6],[0,3.6,1.6],[0,-2.6,4.2],[0,4.3,3.2],[1,2.7,1.4],[2,-2.7,1.6],[3,2.7,.8],[4,-2.7,1],[5,-2,2.9],[5,2,2.9]].forEach(a=>prop(...a,(h,i)=>{add(h,G.cyl(.05,.08,1.7,8),paint('#fff1dc'),0,.85,0);dyn(add(h,G.sph(.2,14,10),lampMat(i,'#ffd48a'),0,1.85,0));add(h,G.cyl(.05,.2,.14,12),paint('A'),0,2.06,0);glow(i,h,0,1.85,0,2.6,'#ffb765',.8);}));
  // bridges: planks that arrive one by one
  const planks=[],pg=G.rbox(1.7,.14,.42,.08);I.slice(1).forEach(s=>{const L=Math.hypot(s.x,s.z),a=Math.atan2(s.x,s.z),n=Math.round((L-5.7-s.r)/.55)+1;for(let j=0;j<n;j++){const d=6.4+j*.55,b=add(g,pg,paint(j%2?'#ffd9a8':'#fff1dc'),Math.sin(a)*d,0,Math.cos(a)*d,{r:[0,a,0]});b.userData={at:s.at,j:j/n,y:-.12+Math.sin(j/(n-1||1)*PI)*.32};planks.push(b);}});
  // cloud sea
  const cg=grp(g),cm=patch(new T.MeshLambertMaterial({color:'#f7b3b4',emissive:'#8a4a86',emissiveIntensity:.42}));for(let k=0;k<120;k++)add(cg,G.sph(2+R()*2.6,30,18),cm,(R()*2-1)*44,-9.5-R()*1.6,-46+R()*66,{s:[1,.42,1],cast:false});bake(cg);cg.children.forEach(c=>c.receiveShadow=false);
  const N=70,fp=new Float32Array(N*3),fs=Array.from({length:N},()=>[R()*36-18,1+R()*6,R()*34-20,R()*7]),fg=new T.BufferGeometry();fg.setAttribute('position',new T.BufferAttribute(fp,3));const pts=new T.Points(fg,new T.PointsMaterial({size:.34,map:haloTex,color:'#ffe0a0',transparent:true,blending:T.AdditiveBlending,depthWrite:false}));pts.frustumCulled=false;g.add(pts);
  const people=crowd(g,paint,[[2.5,2.6,-.5,'phone',CAST[0]],[-2.7,.2,.9,'idle',CAST[1]],[-3.4,1.2,1.2,'explain',CAST[3]],[15,-2.6,-.4,'idle',CAST[4]],[-10,11.8,.4,'celebrate',CAST[5]],[10.2,11.8,.4,'idle',CAST[2]]]);
  const tutor=person(paint,{skin:'#5f3724',hair:'#e9e2d8',style:'bun',top:'P',dress:1,plain:1,glasses:1,lantern:1,mood:'warm',legs:'#5f3724'});tutor.g.position.set(-12.9,.16,-5);tutor.g.rotation.y=.6;tutor.pose='explain';tutor.g.scale.setScalar(1.1);g.add(tutor.g);
  const dim=new T.Color('#574775'),on=i=>clamp((sm-I[i].at)/.16+(i?0:.35));
  const seg=(x,z,s)=>{const L=s.x*s.x+s.z*s.z,u=clamp((x*s.x+z*s.z)/L);return Math.hypot(x-s.x*u,z-s.z*u);};
  return{group:g,paint,people,tutor,sun,name:'glow',bend:0,cam:{off:[0,11,18.5],fov:33},start:[.6,3.6],bg:skyTex([[0,'#2b1650'],[.35,'#5b2a78'],[.62,'#c2578f'],[.82,'#ff9e86'],[1,'#ffc58a']]),
    brand(b){paint.set(b);},height:(x,z)=>I.some(s=>Math.hypot(x-s.x,z-s.z)<s.r-.1)?0:.22,
    ok:(x,z)=>I.some(s=>Math.hypot(x-s.x,z-s.z)<s.r-.45)||I.slice(1).some(s=>seg(x,z,s)<.6),
    route(a,b){const dd=(p,s)=>Math.hypot(p[0]-s.x,p[1]-s.z)-s.r,near=p=>I.reduce((q,s,i)=>dd(p,s)<dd(p,I[q])?i:q,0),i=near(a),j=near(b),s=I[j],d=Math.hypot(b[0]-s.x,b[1]-s.z),e=d>s.r-.6?[s.x+(b[0]-s.x)/d*(s.r-.6),s.z+(b[1]-s.z)/d*(s.r-.6)]:b;if(i==j)return[e];const gate=k=>{const q=I[k],L=Math.hypot(q.x,q.z);return[5.4,L-q.r+1].map(v=>[q.x/L*v,q.z/L*v]);};const r=[];if(i)r.push(...gate(i).reverse());if(j)r.push(...gate(j));r.push(e);return r;},
    solids:[[0,-2.3,1.7],[13.4,-6.6,2.4],[-12.1,8.4,1.6],[-9.6,8.6,1.3],[11.4,7.8,2.5],[0,-16.8,1]],
    spots:[{x:0,z:-14,y:4.6,t:'Enter the expedition ring',a:'lesson'},{x:-12.4,z:-3.4,y:3.2,t:'Talk to Mrs Tembo',a:'lesson'},{x:13.4,z:-3,y:3.6,t:'Join a focus table',a:'phone'},{x:2.5,z:2.6,y:2.7,t:'Wave to Chipo',a:'wave',who:0},{x:11.4,z:11.6,y:3,t:'Open the leaf experiment',a:'lesson'}],
    lever:v=>{m=v;},flat:()=>0,
    tick(t,dt){sm=lerp(sm,m,1-Math.exp(-dt*5));I.forEach((s,i)=>U.lamps.value[i].set(s.x,s.z,s.r*2,on(i)*1.25));
      glows.forEach(([i,q])=>q.material.opacity=q.userData.op*on(i)*(.92+.08*Math.sin(t*2+i)));lit.forEach(([i,q,c])=>q.color.copy(dim).lerp(c,on(i)));
      planks.forEach(b=>{const e=clamp((sm-b.userData.at+.13-b.userData.j*.1)/.05);b.scale.setScalar(.35+.65*backOut(e));b.position.y=b.userData.y-(1-e)*.25;});
      ring.forEach((q,k)=>q.rotation.z=t*(k%2?-.8:.6)*(1+k*.3));
      fs.forEach((f,k)=>{fp[k*3]=f[0]+Math.sin(t*.4+f[3])*1.1;fp[k*3+1]=f[1]+Math.sin(t*.7+f[3]*2)*.5;fp[k*3+2]=f[2]+Math.cos(t*.35+f[3])*1.1;});fg.attributes.position.needsUpdate=true;pts.material.opacity=.25+.75*sm;}
  };
}
