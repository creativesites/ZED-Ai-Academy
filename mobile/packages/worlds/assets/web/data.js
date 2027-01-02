/* What the app hands in, and the covers for its books. Nothing here is sample data. */
let DATA=null;
const LIB={COURSES:[],
  held:i=>!!LIB.COURSES[i].held,fin:i=>LIB.COURSES[i].pct==1,
  /* the same seven patterns, in the same order, as BookCover in the Flutter design package */
  cover(i){const c=LIB.COURSES[i],k=document.createElement('canvas');k.width=460;k.height=640;const x=k.getContext('2d'),W=(a,w=3)=>{x.strokeStyle=x.fillStyle=`rgba(239,233,221,${a})`;x.lineWidth=w;};x.fillStyle=c.c;x.fillRect(0,0,460,640);
    x.save();x.beginPath();x.rect(0,230,460,410);x.clip();
    [()=>{for(let j=0;j<7;j++){W(.16+j*.09);const h=60+j*42;x.fillRect(44+j*54,640-h,40,h);}},
     ()=>{for(let j=0;j<5;j++){W(.12+j*.1);x.fillRect(j*92,560-j*66,460,640);}},
     ()=>{for(let j=0;j<9;j++){W(.2+j*.07,5);x.beginPath();for(let a=0;a<=460;a+=8)x.lineTo(a,300+j*38+Math.sin(a/58+j*.55)*(26-j*2));x.stroke();}},
     ()=>{for(let a=0;a<8;a++)for(let b=0;b<8;b++){const d=Math.hypot(a-5.1,b-3.4);W(.18+.75*Math.max(0,1-d/4.6));x.beginPath();x.arc(52+a*51,266+b*51,4+13*Math.max(0,1-d/5),0,7);x.fill();}},
     ()=>{for(let j=0;j<8;j++){W(.2+j*.09,9);x.beginPath();x.arc(0,640,70+j*48,-Math.PI/2,0);x.stroke();}},
     ()=>{for(let a=0;a<5;a++)for(let b=0;b<6;b++){W(a==3&&b==2?.85:.1+((a*7+b*3)%5)*.05);x.fillRect(44+a*76,262+b*62,68,54);}},
     ()=>{[[372,.7],[300,.4],[340,.4],[214,.4],[320,.25],[260,.25]].forEach(([w,a],j)=>{W(a);x.fillRect(44,276+j*54,w,j?12:26);});}][c.pattern%7]();x.restore();
    x.fillStyle='#efe9dd';x.font=`600 ${c.title.length>34?42:52}px Geist`;let y=96,line='',n=0;
    for(const word of c.title.split(' ')){if(line&&x.measureText(line+' '+word).width>380){if(++n==3){line+='…';break;}x.fillText(line,40,y,392);y+=58;line=word;}else line=line?line+' '+word:word;}x.fillText(line,40,y,392);
    const g=x.createLinearGradient(0,0,34,0);g.addColorStop(0,'rgba(0,0,0,.24)');g.addColorStop(.7,'rgba(0,0,0,.05)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,34,640);return k;}};
/* the campus's little screens: a plain chart, without the design's sample words */
function screenTex(dark){const c=document.createElement('canvas');c.width=1024;c.height=576;const x=c.getContext('2d');x.fillStyle=dark?'#17181a':'#eceae5';x.fillRect(0,0,1024,576);x.strokeStyle=dark?'#ebe9e4':'#34363a';x.lineWidth=8;x.beginPath();x.moveTo(100,470);x.lineTo(930,140);x.moveTo(100,340);x.lineTo(930,300);x.stroke();const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t;}
