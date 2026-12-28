/* Sample people, conversations and discussion posts. Every reply here is scripted. */
const WHO={joseph:['Joseph Phiri','Classmate'],chipo:['Chipo Mwansa','Classmate'],grace:['Grace Zulu','Classmate'],mutale:['Mutale Banda','Study partner'],anita:['Anita Daka','Classmate'],paul:['Paul Sakala','Classmate'],tembo:['Dr Tembo','AI tutor'],me:['You','']};
const VOICE={joseph:.9,paul:.85,mutale:.95,chipo:1.05,grace:1.1,anita:1.1,tembo:.95};
/* opening line, quick replies [say, answer, mood, effect] */
const TALK={
 joseph:['You’re early. Did you finish the pricing sheet?',['Nearly done','Same here. Let’s compare answers at the break.','happy'],['Not yet','No stress. Sit with me and we’ll work through it in class.','encouraging']],
 joseph2:['The showcase is on Friday. Are you presenting?',['I am','Good. I’ll save you the first slot.','proud'],['Still deciding','Decide by Wednesday and I’ll help you practise.','encouraging']],
 tembo:['Yes, go ahead. What would you like to ask?',['Why do costs start at K12,000?','That’s rent and salaries. You pay them before you sell a single thing.','warm'],['Can we slow down?','Of course. Let’s take it one column at a time.','encouraging']],
 chipo:['I think it’s higher than K150. What do you think?',['I agree','Then move the price up and see if the sixth column turns.','happy'],['I’m not sure','Try it. Watch the column marked 150 units.','curious']],
 mutale:['I kept you a seat. Shall we do twenty-five quiet minutes?',['Yes, let’s start','Good. I’ll turn the lights down.','happy','quiet'],['In a minute','Take your time. I’m still on chapter two.','warm']],
 garden:['We’re planning a study night up here. Pricing or cash flow?',['Pricing','Good, I need the practice.','happy'],['Cash flow','Brave. Grace will be pleased.','surprised']],
 studio:['Good to see you. What’s on your mind?',['Why do fixed costs matter?','Because they’re due before you sell anything. Know that number, and you know what every sale is working towards.','warm'],['Plan my week','Three short sessions, each a little longer than the last. We finish on forecasting.','proud'],['I feel behind','You’re not behind. You’ve finished two thirds of the course. Let’s do one small thing today.','encouraging']]};
/* messages that arrive by themselves, once per place */
const ARRIVE={hallway:['grace','Morning! I saved the slides from Tuesday. Do you want them before class?',['Yes please','Sent. Page six is the one everyone asks about.','happy'],['I have them','Perfect. See you inside.','warm']],
 library:['anita','There you are. Can you show me how you worked out the 150 units?',['Sure, after this chapter','Thank you! I’ll be by the window.','happy'],['It’s 12,000 divided by 80','Oh, that’s much simpler than what I did.','surprised']],
 garden:['paul','Your answer on the board helped me. I’d been stuck on that for days.',['Glad it helped','Let me know if I can return the favour.','proud'],['Which part?','The bit about margin. It finally clicked.','happy']]};
const now=()=>new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});
const CHATS={
 cohort:{n:'Cohort 4',s:'Business 101, 24 learners',un:3,m:[['anita','Does anyone have a clear way to explain contribution margin?','08:41'],['paul','I think of it as what’s left from each sale to help pay the rent.','08:43'],['anita','That’s better than the textbook, thank you.','08:44'],['me','I drew it as stacked blocks. I can bring it to class.','08:50'],['chipo','Please do!','08:51'],['grace','Study night is on Wednesday, on the roof. Seven o’clock.','09:02'],['joseph','I’ll bring the practice questions.','09:03'],['chipo','I’ll bring snacks, which is the important part.','09:05']]},
 joseph:{m:[['joseph','Are you coming in today?','08:20'],['me','Yes, on my way.','08:24']]},grace:{m:[['me','Did Tuesday’s class run over?','Tue'],['grace','Only ten minutes. Worth it.','Tue']]},
 tembo:{m:[['tembo','You did well on margins yesterday. Next we’ll put them to work.','Yesterday']]},chipo:{m:[]},mutale:{m:[]},anita:{m:[]},paul:{m:[]}};
const POSTS=[
 {id:'p1',by:'tembo',at:'Today',t:'Which price would you choose for the bakery, and why?',b:'Fixed costs are K12,000 a month and each unit costs K90. Vote first, then explain your choice below.',poll:[['K150',5],['K170',11],['K200',6]],h:9,r:[['mutale','K170. You need 150 sales, which is about six a day. That feels honest.','09:10',6],['paul','K200 only needs 110 sales, but I don’t think people would pay it.','09:14',4]]},
 {id:'p2',by:'grace',at:'Today',t:'Study night on the roof, Wednesday at seven',b:'We’ll go through the practice questions together. Bring one thing you’re stuck on.',h:14,r:[['joseph','Count me in. Mine is cash flow timing.','08:58',2],['chipo','Snacks are sorted.','09:06',8]]},
 {id:'p3',by:'paul',at:'Yesterday',t:'Is a delivery driver a fixed or variable cost?',b:'We pay per trip, but there’s also a monthly minimum. I’ve gone round in circles on this.',h:5,r:[['anita','Both, I think. The minimum is fixed and the trips are variable.','Yesterday',7],['tembo','Exactly right, Anita. We call that a mixed cost. Split it into its two parts before you use it.','Yesterday',12]]},
 {id:'p4',by:'chipo',at:'Monday',t:'My first real customer said yes',b:'I practised saying the price out loud like the book suggests. It worked. That’s all, I just wanted to tell someone.',h:21,r:[['grace','This made my morning.','Monday',9]]},
 {id:'p5',by:'joseph',at:'Monday',t:'Who is presenting at Friday’s showcase?',b:'We have five slots and three names so far. Five minutes each, no slides needed.',h:3,r:[]}];
/* a small scripted listener for typed messages */
function answer(id,t){const q=t.toLowerCase(),P=(...a)=>a[Math.floor(Math.random()*a.length)];
 if(/170|150 units|break.?even/.test(q))return['K170 and 150 units. Each sale leaves K80, and that covers the K12,000.','proud'];
 if(/fixed|rent|salar/.test(q))return['Fixed costs stay put however much you sell. That’s why selling more helps.','warm'];
 if(/thank|thanks|cheers/.test(q))return[P('Any time.','You’re welcome.','Happy to help.'),'happy'];
 if(/^(hi|hey|hello|morning|good )/.test(q))return[id=='tembo'?'Hello. What are we working on today?':'Hey! Good to see you.','happy'];
 if(/sorry|stuck|hard|difficult|confus/.test(q))return[id=='tembo'?'That’s fine. Tell me the last part that made sense, and we’ll start there.':'I was stuck there too. Want to look at it together?','encouraging'];
 if(/\?$/.test(q.trim()))return[id=='tembo'?'Good question. What do you think happens if you sell one more unit?':P('I’m not sure. Let’s ask on the board.','I think so, but check with Dr Tembo.'),'curious'];
 return[id=='tembo'?'Tell me more. What makes you say that?':P('That makes sense.','I like that. Tell me more at the break.','Okay, I’ll think about that one.'),'warm'];}
