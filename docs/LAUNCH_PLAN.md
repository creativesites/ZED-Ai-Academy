# CS Learn — Production Launch Plan

Status: **course outlines approved. Platform features §5.1–5.7 built** on branch `claude/creative-sites-learning-planning-ahfzg2`. Next: course seeds (§5.8).

### Deploy checklist for the platform features
Apply these migrations, in order, before or with the code:
1. `20261202000000_flagship_rename_creativesites.sql`: renames `zedai` → `creativesites` and re-points `platform_tenant_id()`
2. `20261202000100_courses_show_on_main_home.sql`
3. `20261202000200_testimonials.sql`
4. `20261202000300_teams.sql`

After deploying, check:
- `/academy/zedai` redirects to `/academy/creativesites`.
- If tenant subdomains are in use, add `creativesites.<root>` in DNS/Vercel (the old `zedai.<root>` redirects there).

---

## 1. Decisions (locked)

| Topic | Decision |
|---|---|
| Launch goal | 1) Sign up **academy owners**, 2) sign up **companies for team training**. Individual learners are third. |
| Pricing | **Everything free at launch.** No payment gateway yet. |
| Flagship academy | Rename `zedai` → **CreativeSites Academy**, slug → `creativesites` (old URLs redirect). Existing courses stay; the 8 new courses sit alongside them. |
| Audience for the 8 courses | Office workers who are new to AI: Zambian first, but examples stay general. No local languages. |
| Tools taught | Free **and** paid. Each lesson states what the free tier does, its limits, and what paid unlocks, then teaches the full workflow. |
| Course size | **No standard sizes.** Each course has as many modules as it needs, and each module as many lessons as it needs. Quality decides. |
| Course content | Written as **seed files in the repo** (reviewable, versioned). |
| Main-homepage courses | A studio (owner or teacher) ticks **"Show on CS Learn home"** and it applies immediately. **12 slots**, shared **round-robin** across studios; the flagship is guaranteed **≥2**. Every flagged course is listed on the new `/courses` page. |
| Sign-up | **No academy-less sign-up on the main domain.** Learners sign up into an academy. The only main-domain sign-ups are **"Launch your academy"** (instant academy) and **"Train your team"**. "Get started" opens an academy picker with the flagship pinned at the top. |
| Academy owners | Sign up → academy created instantly → works straight away (no approval). |
| Company training | **Teams inside an academy** (see §5.6). A private company workspace is phase 2. |
| Testimonials | Real-only. Remove all made-up testimonials and stats. Approval required: super admin approves main-site ones, academy owners approve their own. Academy testimonials appear on the main site only if super admin promotes them. |
| Homepage hero | Speaks to **academy owners and companies**. Featured courses act as proof of quality. |

---

## 2. The 8 courses (CreativeSites Academy)

Learning order. Beginner courses assume nothing. Intermediate courses assume course 1.

| # | Course | Level |
|---|---|---|
| 1 | AI at Work: Start Here | Beginner (entry point) |
| 2 | Office Essentials: Writing, Meetings & Admin with AI | Beginner |
| 3 | Spreadsheets Without Fear: Excel & Google Sheets with AI | Beginner |
| 4 | Presentations & Visuals with AI | Beginner |
| 5 | Research Smarter: Find & Check Information with AI | Beginner |
| 6 | AI Assistants & Automations: Custom GPTs, Zapier & n8n | Intermediate |
| 7 | Social Media Automation for Facebook & Instagram | Intermediate |
| 8 | Build & Publish an Android App from Your Phone with Claude | Intermediate (flagship) |

### Rules that apply to every course

- **Plain language.** Short sentences, and every technical word explained the first time it appears (glossary block).
- **Learn by doing.** Nearly every lesson ends with an `ai_prompt` or `practice_exercise` the learner does right away.
- **Blocks used where they teach best:** video (public YouTube), image (openly licensed: Unsplash, Pexels, Wikimedia, credited), text, steps, tool_spotlight, comparison_table, before_after, case_study, checklist, callout, expert_note, key_takeaway, glossary, learning_objectives, quiz, assignment, tutor_session, discussion_prompt, risk_assessment.
- **Every course has** learning objectives, module quizzes, ≥1 AI tutor session, and a final real-world assignment.
- **Free vs paid callout** wherever a limit matters.
- **Facts are checked at writing time.** Tool names, prices, limits and UI steps change fast, so verify each one when the seed is written and keep version-sensitive details in callouts that are easy to update.
- **Every YouTube video is checked** as embeddable, current, clear, and beginner-friendly.

Module and lesson counts below are deliberately uneven.

---

### Course 1 — AI at Work: Start Here (Beginner)

**Promise:** By the end, you'll have AI assistants set up on your phone and computer, know how to ask for exactly what you need, and know when not to trust the answer.

| Module | Lessons |
|---|---|
| 1. Meet AI | 1.1 What AI actually is, in plain words (text, glossary, video) · 1.2 What AI is great at, and what it gets wrong (comparison_table, key_takeaway) |
| 2. Your AI toolkit | 2.1 ChatGPT, Gemini, Claude, Copilot: which to use for what (comparison_table, tool_spotlight ×4) · 2.2 Set up on your phone and computer, free vs paid explained (steps, checklist, callout) |
| 3. Talking to AI | 3.1 The 4 ingredients of a good request: role, task, details, format (before_after, ai_prompt) · 3.2 Don't settle: follow-ups that improve answers (practice_exercise) · 3.3 Give AI your files: PDFs, photos, documents, voice (steps, ai_prompt) |
| 4. Trust but verify | 4.1 When AI makes things up, and how to check quickly (case_study, checklist) |
| 5. Safe AI at work | 5.1 What never to paste: client data, IDs, passwords, company secrets (risk_assessment, checklist) · 5.2 Deepfakes and AI scams at work (case_study, key_takeaway) |
| 6. Your first week with AI | 6.1 Five daily habits that save an hour a day (steps) · tutor_session: "Explain AI to a colleague" · **Assignment:** use AI for one real work task and submit before/after |

### Course 2 — Office Essentials: Writing, Meetings & Admin with AI (Beginner)

**Promise:** You'll write emails, reports and minutes in a fraction of the time, and they'll sound like you.

| Module | Lessons |
|---|---|
| 1. Emails that work | 1.1 Reply in seconds: drafts from bullet points (before_after) · 1.2 Fix the tone: firm, polite, friendly (practice_exercise) · 1.3 The difficult email: complaints, saying no, chasing payment (case_study, ai_prompt) |
| 2. Reports & documents | 2.1 From rough notes to a structured report (steps, ai_prompt) · 2.2 Summarise a 40-page document in 2 minutes (practice_exercise, callout on checking) |
| 3. Proposals & letters | 3.1 Proposals, memos and formal letters with templates (before_after, assignment draft) |
| 4. Meetings | 4.1 Before: agendas and briefing notes (ai_prompt) · 4.2 During: transcription tools such as Copilot in Teams, Gemini in Meet, Otter and Fireflies, and asking for consent (tool_spotlight, comparison_table, expert_note) · 4.3 After: minutes, decisions and action items (practice_exercise with a sample transcript) |
| 5. Admin & planning | 5.1 Plan your week and prioritise with AI (ai_prompt) · 5.2 Turn routine work into checklists and SOPs (steps, checklist) |
| 6. Make it reusable | 6.1 Your personal prompt library, custom instructions and Projects (steps, key_takeaway) · tutor_session: rewrite a difficult email with feedback · **Assignment:** a real report or minutes, before/after |

### Course 3 — Spreadsheets Without Fear: Excel & Google Sheets with AI (Beginner)

**Promise:** Even if formulas scare you, you'll clean data, build reports and charts, and get answers from your numbers.

| Module | Lessons |
|---|---|
| 1. Spreadsheets in 15 minutes | 1.1 Rows, columns, cells, and why spreadsheets matter at work (text, image, glossary) |
| 2. Let AI write your formulas | 2.1 Describe what you want, get the formula (before_after, ai_prompt) · 2.2 The 6 formulas you'll actually use: SUM, IF, COUNTIF, SUMIFS, XLOOKUP, TEXT (comparison_table, practice_exercise) · 2.3 Fixing errors like #N/A and #VALUE! with AI (steps) |
| 3. Clean messy data | 3.1 Remove duplicates, fix names and dates, split columns (practice_exercise with a sample file) · 3.2 Turn a messy export into a clean table (case_study) |
| 4. Ask your data questions | 4.1 Upload a sheet to ChatGPT or Claude and ask questions (steps, callout on private data) · 4.2 Copilot in Excel and Gemini in Sheets, paid (tool_spotlight, comparison_table) |
| 5. Charts & dashboards | 5.1 The right chart for the right question (comparison_table) · 5.2 A one-page dashboard (steps) |
| 6. Project | tutor_session: talk through what your data shows · **Assignment:** a monthly sales or expense report with one chart and a 5-line summary |

### Course 4 — Presentations & Visuals with AI (Beginner)

**Promise:** Professional slides, images, posters and flyers in minutes, without being a designer.

| Module | Lessons |
|---|---|
| 1. Story first | 1.1 Outline your presentation with AI before touching slides (steps, ai_prompt) |
| 2. AI slide makers | 2.1 Gamma (tool_spotlight, steps) · 2.2 Canva Magic Design (tool_spotlight, steps) · 2.3 Copilot in PowerPoint and Gemini in Slides, paid (comparison_table) |
| 3. Images with AI | 3.1 Create images from words: ChatGPT, Gemini, Canva, Adobe Firefly, Ideogram (comparison_table, ai_prompt) · 3.2 Edit photos: remove backgrounds, extend, fix lighting (before_after) · 3.3 Keep a consistent brand look (checklist) |
| 4. Posters, flyers & infographics | 4.1 Event flyers and announcements (practice_exercise) · 4.2 Turn data or a process into an infographic (steps) |
| 5. Present with confidence | 5.1 Speaker notes and rehearsal with AI (ai_prompt) · tutor_session: rehearse your opening |
| 6. Use images legally | 6.1 Copyright, free image libraries, AI image rules, credits (expert_note, checklist) · **Assignment:** a 6-slide deck plus one flyer |

### Course 5 — Research Smarter: Find & Check Information with AI (Beginner)

**Promise:** Get reliable answers fast, research using your own documents, and never get caught out by a made-up fact.

| Module | Lessons |
|---|---|
| 1. Search has changed | 1.1 Google search vs AI search vs AI chat (comparison_table, video) |
| 2. AI search tools | 2.1 Perplexity, ChatGPT search and Gemini, with sources (tool_spotlight, steps) · 2.2 Deep Research modes: a full report in minutes (case_study, free vs paid callout) |
| 3. Research your own documents | 3.1 NotebookLM: upload reports, ask questions, get cited answers (steps, practice_exercise) · 3.2 Audio overviews and study guides from your documents (tool_spotlight) |
| 4. Check before you trust | 4.1 Click the source: lateral reading in 60 seconds (steps, checklist) · 4.2 Spot fake quotes, fake statistics and fake images (case_study, before_after) |
| 5. From research to brief | tutor_session: defend your findings · **Assignment:** a one-page, sourced research brief on a work question |

### Course 6 — AI Assistants & Automations: Custom GPTs, Zapier & n8n (Intermediate)

**Promise:** Build your own AI assistants and automations that do repetitive work for you, with no coding.

| Module | Lessons |
|---|---|
| 1. From chat to automation | 1.1 Assistants vs automations vs agents, in plain words (comparison_table, glossary, video) |
| 2. Build your own assistants | 2.1 Custom GPTs (steps) · 2.2 Gemini Gems and Claude Projects (tool_spotlight, comparison_table) · 2.3 Give your assistant knowledge files and share it with your team (practice_exercise) |
| 3. Automation thinking | 3.1 Triggers, actions, data: map a process before you automate it (steps, practice_exercise) |
| 4. Zapier | 4.1 Your first Zap: form → spreadsheet → email (steps) · 4.2 Add an AI step: classify, summarise, draft (ai_prompt, steps) · 4.3 Multi-step Zaps, filters and paths (case_study) |
| 5. n8n Cloud | 5.1 Tour of n8n and when to choose it over Zapier (comparison_table) · 5.2 Your first workflow (steps) · 5.3 AI nodes and the AI Agent node (steps, ai_prompt) · 5.4 Connecting any app: HTTP requests, APIs, keys and webhooks, explained gently (glossary, steps, risk_assessment on keys) |
| 6. Real automations | 6.1 Inbox triage: label, summarise, draft replies (steps) · 6.2 Lead capture: form → AI qualifies → sheet → notify (steps) · 6.3 The weekly report that writes itself (assignment draft) |
| 7. Run automations safely | 7.1 Errors, costs, monitoring and human approval steps (checklist, expert_note) |
| 8. Bonus: self-host n8n | 8.1 Self-hosting n8n on a low-cost server: when it's worth it (steps, comparison_table) |
| — | tutor_session: design an automation for your job · **Assignment:** a working automation plus a screen recording or screenshots |

### Course 7 — Social Media Automation for Facebook & Instagram (Intermediate)

Prerequisite: course 6 (Zapier/n8n basics). TikTok is out of scope. This course also teaches *which tool is for what*, with a focus on tools that have APIs and can be automated.

**Promise:** Build a content machine that plans, creates, posts and replies on Facebook and Instagram, then offer it as a service.

| Module | Lessons |
|---|---|
| 1. The content machine | 1.1 Idea → create → schedule → publish → reply → measure: the whole pipeline (steps, image diagram) |
| 2. Accounts set up right | 2.1 Facebook Page, Instagram professional account, linking them in Meta Business Suite (steps, checklist) · 2.2 Access, roles and keeping accounts safe (risk_assessment) |
| 3. Plan with AI | 3.1 Content pillars and a brand voice guide (ai_prompt) · 3.2 A 30-day content calendar in a spreadsheet (practice_exercise) |
| 4. Create posts | 4.1 Captions and hooks with ChatGPT or Claude (before_after) · 4.2 Images and carousels: Canva and AI image tools (tool_spotlight, steps) · 4.3 Brand templates in Canva (steps) |
| 5. Video & voice | 5.1 Voiceovers with ElevenLabs (tool_spotlight, steps) · 5.2 AI video generators: avatar video (HeyGen, Synthesia) vs text-to-video (Veo, Runway, Kling) vs editors (CapCut, Canva) (comparison_table) · 5.3 Short-form video: script → voice → video → captions (steps) |
| 6. Schedule without code | 6.1 Meta Business Suite planner, Buffer and Metricool (comparison_table, steps) |
| 7. Full automation | 7.1 Upload-Post: one API to publish to Facebook and Instagram (tool_spotlight, steps) · 7.2 n8n pipeline: sheet row → AI caption → image → approval → publish (steps) · 7.3 Video pipeline: script → ElevenLabs → video API → publish (steps) · 7.4 Same pipeline in Zapier (comparison_table, steps) |
| 8. Customers & replies | 8.1 AI replies to comments and DMs, with Meta inbox automations and ManyChat (tool_spotlight, steps) · 8.2 An FAQ assistant for your business and when to hand over to a human (checklist) |
| 9. Measure & improve | 9.1 Read Meta Insights, and let AI suggest next month's plan (practice_exercise) |
| 10. Turn it into income | 10.1 Packaging social media automation as a service for local businesses: what to offer, pricing models, a client onboarding checklist (case_study, checklist) |
| — | tutor_session: pitch your service · **Assignment:** a working pipeline that publishes a week of posts for a real or sample business |

### Course 8 — Build & Publish an Android App from Your Phone with Claude (Intermediate, flagship)

Based on the founder's own process, done entirely on a phone. Stack: **Kotlin** (native Android, small APKs).

**Promise:** Go from an idea to a real app in the Google Play Store using only your phone and AI.

| Module | Lessons |
|---|---|
| 1. What you'll build & what you need | 1.1 How apps get made in the AI era: your role is product owner, AI is the developer (text, video) · 1.2 Toolkit and costs: ChatGPT, Google AI Studio, GitHub, Claude Pro (Claude Code), Play Console ($25 one-time) (comparison_table, checklist) |
| 2. Plan with ChatGPT | 2.1 Idea → one-page app plan: screens, features, data (ai_prompt, steps) · 2.2 Have ChatGPT write your prompts for AI Studio and Claude (ai_prompt, before_after) |
| 3. First version in Google AI Studio | 3.1 Generate a Kotlin Android app from your prompt (steps) · 3.2 Improve it: see it, change it, repeat; why demo data is fine for now (practice_exercise) · 3.3 Free-tier limits and exporting the project as a zip (callout, steps) |
| 4. GitHub on your phone | 4.1 Create an account and an empty repo in Chrome (steps, glossary) |
| 5. Claude Code on your phone | 5.1 Start a Claude Code session on your repo (steps) · 5.2 Upload the zip and have Claude set up the project (steps, ai_prompt) · 5.3 Keep building: small clear instructions, replacing demo data with real features (before_after, practice_exercise) |
| 6. Test on your phone | 6.1 Ask Claude for a debug APK, install it, test (steps, checklist) · 6.2 Big builds: download via a GitHub Release link; fallback: Claude splits the file with checksums, recombine it in Termux (steps, expert_note) · 6.3 The feedback loop: reporting bugs Claude can fix (ai_prompt) |
| 7. Store assets | 7.1 Create a Play Console developer account (steps) · 7.2 App icon with ChatGPT (ai_prompt) · 7.3 Screenshots and feature graphic: capture, beautify with AI, resize to the exact sizes (steps, checklist) · 7.4 Privacy policy and data safety form (steps, expert_note) |
| 8. Release build & signing | 8.1 Signed release AAB, upload key and Play App Signing (glossary, steps) · 8.2 SHA-1 and other fingerprints, with Claude guiding (steps) |
| 9. Closed testing | 9.1 One reusable tester group: add emails, share the opt-in link (steps) · 9.2 The new-account testing requirement and getting your testers (checklist, callout) |
| 10. Go live & keep improving | 10.1 Production release and store listing review (steps) · 10.2 Shipping updates: version codes and release notes (steps) |
| — | tutor_session: present your app plan · **Assignment:** your app published to closed testing (link + screenshots) |

To verify while writing: AI Studio's current Android/Kotlin export flow, Claude Code on mobile, whether GitHub Release upload works from a Claude Code session, and Play's current closed-testing requirement for new personal accounts.

---

## 3. Homepage (main domain) — new structure

Remove: the made-up testimonials, "4.9 (50+ learners)", the blockchain certificate claim, fake "Active Students" counters, and course names that don't exist.

1. **Hero**: aimed at academy owners and companies. *"Launch your own AI-powered academy, or train your whole team."* Primary CTA **Launch your academy (free)**, secondary **Train your team**, tertiary link **Browse courses**.
2. **Featured courses**: the 12 fair-share slots (§5.2), with a link to `/courses`.
3. **For academy owners**: Course Studio, AI tutor, practice studio, certificates, live classes, your own branded academy.
4. **For companies**: teams, invite links, assigned courses, progress dashboard.
5. **How it works**: three steps for each audience.
6. **Academies on CS Learn**: the existing AcademiesSection, with the flagship first.
7. **Testimonials**: only approved ones. Hidden if there are none.
8. **FAQ**: rewritten for owners, companies and learners, including "free during launch".
9. **Final CTA**.

---

## 4. Sign-up & routing rules

| Entry point | Result |
|---|---|
| Course card on the main home or `/courses` | Course page in its academy → sign-up with `redirect_url=/academy/{slug}/…` → auto-joined to that academy (existing `after-sign-in` logic) |
| "Get started" / "Browse academies" | `/academies` picker, flagship pinned first |
| "Launch your academy" | Sign-up with `intent=launch-academy` → onboarding creates the academy instantly → owner dashboard |
| "Train your team" | `/academies` picker (flagship default) → sign-up with `intent=team&academy={slug}` → create team → invite link |
| Plain `/sign-up` with no academy or intent | Redirected to `/academies` |
| `/sign-in` | Allowed anywhere, as today |

---

## 5. Build work (in order)

### 5.1 Rename flagship
- Migration: `companies.slug 'zedai' → 'creativesites'`, `name → 'CreativeSites Academy'`.
- Redirect `/academy/zedai/*` → `/academy/creativesites/*` in `src/proxy.ts`.
- Update the ~28 hard-coded `zedai` references in `src/` (e.g. `courses/page.tsx`, Banner, Footer, `brand.ts`). `ZEDAI_TENANT_ID` stays (it's the Clerk org id).

### 5.2 "Show on CS Learn home" + fair share
- Migration: `courses.show_on_main_home boolean default false`, `main_home_flagged_at timestamptz`.
- Toggle in Course Studio settings, for owners and teachers of the academy. Only published courses in active academies qualify.
- Selection (server, cached):
  1. Candidates = flagged, published, from active academies, grouped by academy and ordered by `main_home_flagged_at` desc.
  2. Flagship takes min(2, its candidates).
  3. Round-robin across academies (flagship included) one course per round until 12 are filled. Ties within a round go by most recently flagged.
- Nothing is ever unflagged automatically. Courses that don't fit still appear on `/courses`.

### 5.3 `/courses` page
- Replace the redirect with a catalogue of all flagged courses, with filters for level, academy and category. Each card links into its academy.

### 5.4 Sign-up lockdown + `/academies` picker
- New `/academies` page (flagship first).
- `/sign-up` guard per §4. Carry the `intent` parameter through Clerk to `after-sign-in` / onboarding.

### 5.5 Testimonials
- Table `testimonials`: `id, scope ('platform'|'academy'), company_id (null for platform), author_profile_id, author_role ('owner'|'teacher'|'student'|'company'), rating 1–5, quote, author_title, photo_url, status ('pending'|'approved'|'rejected'), promoted_to_platform bool, reviewed_by, reviewed_at, created_at`.
- RLS: authors insert and read their own; academy owners moderate `scope='academy'` for their academy; super admin moderates platform ones and promotes; public reads approved only.
- UI: a "Share your experience" form (dashboard and academy), a moderation queue in the academy admin and in super admin, and display on the main home and academy landing pages.

### 5.6 Teams (company training)
- Tables: `teams (id, company_id, name, org_name, size, manager_profile_id, invite_code, created_at)`, `team_members (team_id, profile_id, role 'manager'|'member', joined_at)`, `team_course_assignments (team_id, course_id, due_date)`.
- Flow: create team → invite link `/academy/{slug}/join/team/{code}` (reuses the existing `join` route) → sign-up → auto-join the academy and team.
- Manager dashboard: members, enrolments, progress, quiz scores, certificates, CSV export. Course assignment auto-enrols members.
- Later: seat limits once payments exist. Phase 2: a private company workspace tenant.

### 5.7 Homepage rewrite (§3)

### 5.8 Course seeds
- `supabase/seed/courses/creativesites/*.json` (one file per course: modules → lessons → blocks), plus an idempotent seed script that upserts by course slug into CreativeSites Academy.
- Write and review one course at a time, starting with **Course 1**, then **Course 8** (flagship).
