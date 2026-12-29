/* The student's library, fed by the academy app next to it. Same pages, same code as the student app. */
const LIVE={slide:SLIDE};
{const $=(s,r=document)=>r.querySelector(s),hud=$('#hud'),pages=[],read={},I={back:'M14.500 5.500L8 12l6.500 6.500',down:'M5.500 9l6.500 6.500L18.500 9'};
const ic=n=>`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${I[n]||I.back}"/></svg>`,top_=()=>pages[pages.length-1];
function fill(g,keep){const[k,a]=g.k.split(':');let d;try{d=LIB.PG[k](a);}catch(e){return;}const el=g.el,sc=$('.scr',el),y=sc?sc.scrollTop:0;
 if(!sc||!keep){el.className='page '+(d.cls||'');el.innerHTML=`<header class="hd"><button class="rd" data-act="pop" aria-label="Back">${ic('back')}</button><div><b>${d.t}</b><small>${d.s||''}</small></div></header>${d.pre||''}<div class="scr">${d.b}</div>${d.f||''}`;}else{sc.innerHTML=d.b;$('.hd small',el).textContent=d.s||'';}$('.scr',el).scrollTop=keep?y:0;}
function open(k,still){if(top_()?.k==k)return fill(top_());const el=document.createElement('section');hud.append(el);const g={k,el};pages.push(g);fill(g);if(!still)el.classList.add('in');}
const pop=()=>{if(pages.length>1){pages.pop().el.remove();fill(top_(),1);}},home=()=>{while(pages.length>1)pages.pop().el.remove();fill(pages[0]);},say=t=>{$('#say').textContent=t;clearTimeout(say.t);say.t=setTimeout(()=>$('#say').textContent='',2600);};
const refresh=k=>{const g=top_();if(g&&(!k||g.k==k))fill(g,1);},no=()=>{};
LIB.init({covers:()=>refresh(),moved:i=>{home();say('It’s on your shelf.');},shelf:no,pop,page:()=>top_()?.k||'',open,ready:f=>f(),tone:no,slide:()=>fill(top_()),restart:home,refill:f=>{const g=top_(),y=$('.scr',g.el).scrollTop;fill(g);$('.scr',g.el).scrollTop=g.k=='lib'?0:y;if(f){const i=$(f);i.focus();i.setSelectionRange(99,99);}},draw:no,refresh,closeAll:home,take:i=>LIB.act(`b:les-${i}-${LIB.nextL(i)}`),drawer:i=>open('drawer:'+i),zoom:()=>open('reader'),go:()=>say('Dr Tembo opens in the student app.'),paid:no,read,ic});
document.addEventListener('click',e=>{const h=e.target.closest('[data-hl]');if(h){const k=h.dataset.hl;read[k]=!read[k];h.setAttribute('aria-pressed',read[k]);return;}const b=e.target.closest('button');if(!b||b.disabled)return;const D=b.dataset;if(D.open)return open(D.open);if(D.act=='pop')return pop();if(D.act)LIB.act(D.act);});
setInterval(()=>LIB.tick(.2),200);
let want='';addEventListener('message',e=>{const d=e.data;if(e.source!==parent||!d)return;if(d.t=='hi')return parent.postMessage({t:'ready'},'*');if(d.t!='set')return;LIB.set(d.courses,d.files,d.plan);LIB.as(d.who,d.peek);document.body.style.setProperty('--tint',d.tint);
 const key=d.page+d.who+d.peek+d.tab,same=key==want&&pages.length;want=key;
 const y=same?$('.scr',top_().el).scrollTop:0;pages.splice(0).forEach(g=>g.el.remove());if(d.tab)LIB.act('b:tab-'+d.tab);open('lib',1);if(d.page.startsWith('les-')){const[,i,j]=d.page.split('-').map(Number);LIB.cur={c:i,l:j};open('reader',1);}else if(d.page!='lib')open(d.page,1);if(same)$('.scr',top_().el).scrollTop=y;});
parent.postMessage({t:'ready'},'*');}
