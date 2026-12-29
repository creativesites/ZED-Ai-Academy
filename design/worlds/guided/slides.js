/* The class slides, shared by the student's call, the library and the teacher's screen. Drawn, not pictures. */
const SLIDE=(()=>{function slide(n){const X=x=>40+x*.9,Y=y=>150-y/60000*130;return`<div class="sld s${n}">${[`<small>Business 101, week 4</small><b>Pricing and<br>break-even</b>`,
 `<b>Two kinds of cost</b><div class="cols"><div><i>Stays the same</i><p>Rent<span>K8,000</span></p><p>Salaries<span>K4,000</span></p></div><div><i>Comes with each cake</i><p>Flour, eggs<span>K75</span></p><p>Box<span>K15</span></p></div></div>`,
 `<b>150 cakes at K170</b><svg viewBox="0 0 330 165"><path class="ax" d="M40 12V150H318"/><path class="c1" d="M${X(0)} ${Y(12000)}L${X(300)} ${Y(39000)}"/><path class="c2" d="M${X(0)} ${Y(0)}L${X(300)} ${Y(51000)}"/><circle cx="${X(150)}" cy="${Y(25500)}" r="5"/><text x="252" y="58">Cost</text><text x="228" y="26">Sales</text></svg>`,
 `<small>Your turn</small><b>Find the price where 150 cakes cover the month</b>`,`<small>Questions</small><b>What’s still on<br>your mind?</b>`][n]}</div>`;}
return slide;})();
