-- Sample people, academies and courses for local development and the API tests. Never run this on a real database.
begin;
insert into companies(id,name,slug,primary_color,status) values
 ('org_kapiri','Kapiri Business School','kapiri','#7c5c3c','active'),('org_ndola','Ndola Tech','ndola','#4a5a6a','active') on conflict do nothing;
insert into profiles(id,full_name,email,role) values
 ('user_owner','Mercy Phiri','mercy@example.com','company_admin'),('user_teacher','Joseph Zulu','joseph@example.com','teacher'),
 ('user_chipo','Chipo Banda','chipo@example.com','learner'),('user_paul','Paul Mumba','paul@example.com','learner'),
 ('user_grace','Grace Tembo','grace@example.com','learner'),('user_natasha','Natasha Zimba','natasha@example.com','learner'),('user_kelvin','Kelvin Mwila','kelvin@example.com','learner'),
 ('user_other','Ruth Sakala','ruth@example.com','company_admin') on conflict do nothing;
update companies set admin_id='user_owner' where id='org_kapiri'; update companies set admin_id='user_other' where id='org_ndola';
insert into company_members(company_id,profile_id,role,status,joined_at) values
 ('org_kapiri','user_owner','company_admin','active',now()),('org_kapiri','user_teacher','teacher','active',now()),
 ('org_kapiri','user_chipo','learner','active',now()),('org_kapiri','user_paul','learner','active',now()),('org_kapiri','user_natasha','learner','active',now()),('org_kapiri','user_kelvin','learner','active',now()),
 ('org_ndola','user_other','company_admin','active',now()) on conflict do nothing;
insert into courses(id,slug,title,description,level,instructor_id,status,price_type,price_amount,company_id,is_public_marketplace) values
 ('c0000000-0000-4000-8000-000000000001','pricing-with-confidence','Pricing with confidence','Set a price that pays you properly, and say it without apologising.','beginner','user_teacher','published','free',null,'org_kapiri',true),
 ('c0000000-0000-4000-8000-000000000002','sell-on-whatsapp','Sell on WhatsApp','Turn chats into orders, and orders into regular customers.','beginner','user_teacher','published','one_time',250,'org_kapiri',true),
 ('c0000000-0000-4000-8000-000000000003','cash-before-profit','Cash before profit','Why a busy shop can still run out of money.','intermediate','user_teacher','draft','one_time',180,'org_kapiri',false),
 ('c0000000-0000-4000-8000-000000000004','first-website','Your first website','Put one clear page online this week.','beginner','user_other','published','one_time',300,'org_ndola',false);
insert into modules(id,course_id,title,position) values
 ('d0000000-0000-4000-8000-000000000011','c0000000-0000-4000-8000-000000000001','Know your costs',1),
 ('d0000000-0000-4000-8000-000000000012','c0000000-0000-4000-8000-000000000001','Set the price',2),
 ('d0000000-0000-4000-8000-000000000021','c0000000-0000-4000-8000-000000000002','Get ready',1),
 ('d0000000-0000-4000-8000-000000000022','c0000000-0000-4000-8000-000000000002','Start selling',2),
 ('d0000000-0000-4000-8000-000000000031','c0000000-0000-4000-8000-000000000003','Cash',1),
 ('d0000000-0000-4000-8000-000000000041','c0000000-0000-4000-8000-000000000004','Plan',1);
insert into lessons(id,module_id,title,position,is_preview) values
 ('e0000000-0000-4000-8000-000000000111','d0000000-0000-4000-8000-000000000011','Costs that stay still',1,true),
 ('e0000000-0000-4000-8000-000000000112','d0000000-0000-4000-8000-000000000011','The point where you break even',2,false),
 ('e0000000-0000-4000-8000-000000000121','d0000000-0000-4000-8000-000000000012','Say the price out loud',1,false),
 ('e0000000-0000-4000-8000-000000000211','d0000000-0000-4000-8000-000000000021','A profile people trust',1,true),
 ('e0000000-0000-4000-8000-000000000221','d0000000-0000-4000-8000-000000000022','From hello to order',1,false),
 ('e0000000-0000-4000-8000-000000000311','d0000000-0000-4000-8000-000000000031','Where the cash went',1,false),
 ('e0000000-0000-4000-8000-000000000411','d0000000-0000-4000-8000-000000000041','One page, one job',1,false);
insert into content_blocks(lesson_id,type,position,content) values
 ('e0000000-0000-4000-8000-000000000111','learning_objectives',1,'{"title":"By the end you can","objectives":["Tell fixed costs from changing ones","Add up what you pay before you sell anything"]}'),
 ('e0000000-0000-4000-8000-000000000111','text',2,'{"html":"<h2>Rent doesn''t care how busy you are</h2><p>Some costs are the same whether you sell one chitenge or a hundred. Rent is one. So is your <strong>shop licence</strong>. These are <em>fixed costs</em>.</p><p>Other costs grow with every sale:</p><ul><li>the cloth itself</li><li>the bag you pack it in</li><li>the mobile money fee</li></ul>"}'),
 ('e0000000-0000-4000-8000-000000000111','callout',3,'{"variant":"tip","title":"Quick check","body":"If you closed for a week, which costs would still arrive? Those are fixed."}'),
 ('e0000000-0000-4000-8000-000000000111','comparison_table',4,'{"title":"One month at Grace''s shop","headers":["Cost","Fixed","Changes"],"rows":[{"label":"Rent, K1,500","values":[true,false]},{"label":"Cloth, K60 a piece","values":[false,true]},{"label":"Licence, K100","values":[true,false]}]}'),
 ('e0000000-0000-4000-8000-000000000111','checklist',5,'{"title":"Do this today","items":["Write down every cost from last month","Mark each one fixed or changing","Add up the fixed ones"]}'),
 ('e0000000-0000-4000-8000-000000000112','text',1,'{"html":"<h2>The quiet line in the middle</h2><p>Below it, each month costs you money. Above it, each sale is yours to keep.</p>"}'),
 ('e0000000-0000-4000-8000-000000000112','steps',2,'{"title":"Find your point","steps":[{"title":"Add your fixed costs","body":"Grace pays K1,600 a month."},{"title":"Work out what each sale leaves","body":"She sells for K100 and pays K60, so K40."},{"title":"Divide","body":"1,600 ÷ 40 = 40 sales."}]}'),
 ('e0000000-0000-4000-8000-000000000112','key_takeaway',3,'{"title":"Remember","points":["Break-even is a number of sales, not a feeling","A lower price moves the line further away"]}'),
 ('e0000000-0000-4000-8000-000000000121','text',1,'{"html":"<p>Say the number, then stop talking.</p>"}'),
 ('e0000000-0000-4000-8000-000000000121','case_study',2,'{"title":"Grace raises her price","body":"She went from K90 to K100 and lost two customers out of thirty.","outcome":"She earned more with less work."}'),
 ('e0000000-0000-4000-8000-000000000121','tutor_session',3,'{"scenarioId":"f0000000-0000-4000-8000-000000000001","title":"Practise with Dr Tembo","style":"scene","required":false}'),
 ('e0000000-0000-4000-8000-000000000211','text',1,'{"html":"<p>Your photo, your hours, and one line on what you sell.</p>"}'),
 ('e0000000-0000-4000-8000-000000000221','text',1,'{"html":"<p>Answer within the hour, and end every message with a question.</p>"}'),
 ('e0000000-0000-4000-8000-000000000311','text',1,'{"html":"<p>Draft.</p>"}'),('e0000000-0000-4000-8000-000000000411','text',1,'{"html":"<p>What should someone do on this page?</p>"}');
insert into quizzes(id,lesson_id,title,pass_threshold,max_attempts) values
 ('a0000000-0000-4000-8000-000000000001','e0000000-0000-4000-8000-000000000112','Break-even',70,3);
insert into quiz_questions(id,quiz_id,question,options,correct_indices,explanation,position) values
 ('b0000000-0000-4000-8000-000000000001','a0000000-0000-4000-8000-000000000001','Fixed costs are K2,000. Each sale leaves K50. How many sales to break even?','["20","40","100"]','{1}','2,000 ÷ 50 = 40.',1),
 ('b0000000-0000-4000-8000-000000000002','a0000000-0000-4000-8000-000000000001','Which of these are fixed?','["Rent","Packaging","Licence"]','{0,2}','Packaging grows with every sale.',2);
insert into payment_accounts(company_id,method,account_name,account_number,position) values
 ('org_kapiri','mtn','Kapiri Business School','096 555 0101',1),('org_kapiri','airtel','Mercy Phiri','097 555 0102',2);
insert into enrollments(user_id,course_id,company_id,source,status) values ('user_chipo','c0000000-0000-4000-8000-000000000001','org_kapiri','individual_purchase','active');
insert into classroom_groups(id,company_id,name) values ('91000000-0000-4000-8000-000000000001','org_kapiri','Evening group');
insert into classroom_group_members(group_id,profile_id) values ('91000000-0000-4000-8000-000000000001','user_chipo');
insert into class_schedules(id,company_id,title,topics_covered,starts_at,ends_at,is_recurring,day_of_week,start_time_only,end_time_only,group_id)
 select ('92000000-0000-4000-8000-00000000000'||d)::uuid,'org_kapiri','Business 101','Pricing and break-even',now(),now()+interval '1 hour',true,d,'18:00','19:00','91000000-0000-4000-8000-000000000001' from generate_series(1,7) d;
-- Starts in ten minutes, so it can be taught whenever the sample data is made.
insert into class_schedules(id,company_id,title,topics_covered,starts_at,ends_at,is_recurring,group_id,instructor_id) values
 ('92000000-0000-4000-8000-000000000010','org_kapiri','Pricing workshop','Find your price',date_trunc('minute',now())+interval '10 minutes',date_trunc('minute',now())+interval '70 minutes',false,null,'user_teacher');
-- Homework and files. The local stack holds a real file for each path below.
insert into classroom_assignments(id,company_id,cohort_id,author_id,title,description,due_date,max_points,submission_type,attachments,rubric,is_published) values
 ('93000000-0000-4000-8000-000000000001','org_kapiri','91000000-0000-4000-8000-000000000001','user_teacher','Price three things you sell','Pick three things from your shop. For each one, write what it costs you, what you charge, and what is left.

Use the worksheet if it helps.',now()+interval '2 days',20,'file_or_link','[{"name":"Pricing worksheet.pdf","url":"org_kapiri/assignments/pricing-worksheet.pdf","size":600,"type":"application/pdf"}]','[{"id":"c1","title":"All costs counted","points":10,"description":"Transport and packaging too."},{"id":"c2","title":"The sums are right","points":10,"description":""}]',true),
 ('93000000-0000-4000-8000-000000000002','org_kapiri',null,'user_teacher','Your costs last month','List every cost from last month and mark each one fixed or changing.',now()-interval '1 day',10,'file_or_link','[]','[]',true),
 ('93000000-0000-4000-8000-000000000003','org_kapiri',null,'user_teacher','Not ready yet','',now()+interval '9 days',10,'file','[]','[]',false),
 ('93000000-0000-4000-8000-000000000004','org_ndola',null,'user_other','Sketch your home page','',now()+interval '3 days',10,'file','[]','[]',true);
insert into classroom_assignment_submissions(id,assignment_id,student_id,company_id,submission_text,file_url,file_name,file_size_bytes,status,grade,feedback,graded_by,graded_at,submitted_at) values
 ('94000000-0000-4000-8000-000000000001','93000000-0000-4000-8000-000000000002','user_chipo','org_kapiri','Rent K1,500 and licence K100 are fixed. Cloth and bags change.',null,null,0,'graded',8,'Clear and complete. Next time add airtime, it is a cost too.','user_teacher',now()-interval '20 hours',now()-interval '2 days'),
 ('94000000-0000-4000-8000-000000000002','93000000-0000-4000-8000-000000000002','user_paul','org_kapiri','My list is in the photo.','org_kapiri/submissions/user_paul/costs.png','costs.png',68,'submitted',null,null,null,null,now()-interval '30 hours'),
 ('94000000-0000-4000-8000-000000000003','93000000-0000-4000-8000-000000000002','user_natasha','org_kapiri','Sorry this is late. Rent is fixed, stock changes.',null,null,0,'late',null,null,null,null,now()-interval '3 hours');
insert into classroom_folders(id,company_id,name) values ('95000000-0000-4000-8000-000000000001','org_kapiri','Worksheets');
insert into classroom_materials(id,company_id,cohort_id,folder_id,author_id,title,description,material_type,file_url,file_size_bytes,is_pinned,is_published,requires_acknowledgement,created_at) values
 ('96000000-0000-4000-8000-000000000001','org_kapiri',null,null,'user_owner','How our classes work','Read this before your first class.','pdf','org_kapiri/welcome.pdf',600,true,true,true,now()-interval '20 days'),
 ('96000000-0000-4000-8000-000000000002','org_kapiri',null,'95000000-0000-4000-8000-000000000001','user_teacher','Pricing worksheet',null,'worksheet','org_kapiri/assignments/pricing-worksheet.pdf',600,false,true,false,now()-interval '3 days'),
 ('96000000-0000-4000-8000-000000000003','org_kapiri',null,null,'user_teacher','Break-even calculator','Type in your own numbers.','link','https://example.com/break-even',0,false,true,false,now()-interval '5 days'),
 ('96000000-0000-4000-8000-000000000004','org_kapiri','91000000-0000-4000-8000-000000000001',null,'user_teacher','Notes from Monday',null,'document','org_kapiri/notes.txt',31,false,true,false,now()-interval '1 day'),
 ('96000000-0000-4000-8000-000000000005','org_kapiri',null,null,'user_teacher','Next term plan','Only staff can see this.','document','org_kapiri/plan.txt',12,false,false,false,now());
-- Messages. One room is only for the evening group.
insert into classroom_channels(id,company_id,cohort_id,name,display_name,description,is_default,created_at) values
 ('97000000-0000-4000-8000-000000000001','org_kapiri',null,'general','General Discussion','Questions and news for everyone.',true,now()-interval '30 days'),
 ('97000000-0000-4000-8000-000000000002','org_kapiri',null,'homework-help','Homework & Assignment Help','Stuck on something? Ask here.',true,now()-interval '30 days'),
 ('97000000-0000-4000-8000-000000000003','org_kapiri','91000000-0000-4000-8000-000000000001','evening','Evening group','Just for us.',false,now()-interval '9 days'),
 ('97000000-0000-4000-8000-000000000004','org_ndola',null,'general','General Discussion',null,true,now()-interval '9 days');
insert into classroom_messages(id,channel_id,company_id,user_id,content,attachments,reply_to_id,created_at) values
 ('98000000-0000-4000-8000-000000000001','97000000-0000-4000-8000-000000000001','org_kapiri','user_owner','Welcome, everyone. Classes start at 18:00 this month.','[]',null,now()-interval '3 days'),
 ('98000000-0000-4000-8000-000000000002','97000000-0000-4000-8000-000000000001','org_kapiri','user_paul','Will the notes be shared after class?','[]',null,now()-interval '26 hours'),
 ('98000000-0000-4000-8000-000000000003','97000000-0000-4000-8000-000000000001','org_kapiri','user_teacher','Yes, the same evening. This is last week''s.','[{"name":"Notes from Monday.txt","url":"org_kapiri/notes.txt","size":31}]','98000000-0000-4000-8000-000000000002',now()-interval '25 hours'),
 ('98000000-0000-4000-8000-000000000004','97000000-0000-4000-8000-000000000002','org_kapiri','user_kelvin','Is transport part of the cost if I walk to the market?','[]',null,now()-interval '2 hours'),
 ('98000000-0000-4000-8000-000000000005','97000000-0000-4000-8000-000000000003','org_kapiri','user_teacher','Bring one thing you sell tomorrow.','[]',null,now()-interval '1 hour');
-- Classes that were held, with their registers. The first came from an entry that is still in the table but over.
insert into class_schedules(id,company_id,title,starts_at,ends_at,is_recurring,instructor_id) values
 ('92000000-0000-4000-8000-000000000020','org_kapiri','Shop visit',now()-interval '6 days',now()-interval '6 days'+interval '2 hours',false,'user_teacher');
insert into classroom_sessions(id,company_id,schedule_id,cohort_id,room_name,started_at,ended_at) values
 ('99000000-0000-4000-8000-000000000001','org_kapiri','92000000-0000-4000-8000-000000000020',null,'shop-visit',now()-interval '6 days',now()-interval '6 days'+interval '2 hours'),
 ('99000000-0000-4000-8000-000000000002','org_kapiri','92000000-0000-4000-8000-000000000001','91000000-0000-4000-8000-000000000001','business-101',now()-interval '4 days',now()-interval '4 days'+interval '1 hour'),
 ('99000000-0000-4000-8000-000000000003','org_ndola',null,null,'ndola',now()-interval '3 days',now()-interval '3 days'+interval '1 hour');
insert into student_attendance(company_id,schedule_id,session_id,profile_id,status,date) values
 ('org_kapiri','92000000-0000-4000-8000-000000000020','99000000-0000-4000-8000-000000000001','user_chipo','present',(now()-interval '6 days')::date),
 ('org_kapiri','92000000-0000-4000-8000-000000000020','99000000-0000-4000-8000-000000000001','user_paul','absent',(now()-interval '6 days')::date),
 ('org_kapiri','92000000-0000-4000-8000-000000000020','99000000-0000-4000-8000-000000000001','user_kelvin','late',(now()-interval '6 days')::date),
 ('org_kapiri','92000000-0000-4000-8000-000000000001','99000000-0000-4000-8000-000000000002','user_chipo','late',(now()-interval '4 days')::date);
-- The academy's tutor, and one practice the pricing lesson offers.
insert into ai_personas(id,company_id,name,display_name,languages,personality_prompt) values
 ('f1000000-0000-4000-8000-000000000001','org_kapiri','Dr Tembo','Dr Tembo',array['en'],'A calm, plain-spoken business mentor.');
insert into practice_scenarios(id,company_id,course_id,lesson_id,skill_pack,persona_id,title,goal,beats,max_minutes,allowed_modes,visibility,status) values
 ('f0000000-0000-4000-8000-000000000001','org_kapiri','c0000000-0000-4000-8000-000000000001','e0000000-0000-4000-8000-000000000121','business-case','f1000000-0000-4000-8000-000000000001','Say your price','Tell a customer your price and keep to it.','[{"id":"b1","goal":"Say the price"}]',8,array['voice','text'],'tenant_library','published');
commit;
