# Apps architecture and build plan

Status: **agreed, and being built. 29 December 2026.** Stage 1 and most of stage 2 are in `mobile/` and `src/app/api/v1/`; `APPS.md` says how to run them and what is still open. Replaces the target in `ARCHITECTURE.md` and the phases in `ROADMAP.md`, which describe an earlier plan. Design references: `design/worlds/guided` (student) and `design/worlds/academy` (academy).

## In short

- One Flutter codebase makes two apps: **CS Learn** for students and **CS Learn Academy** for owners and teachers. Android, iOS, Windows and macOS.
- The backend stays where it is: this Next.js project on Vercel, with Supabase. It gains a proper API that all clients share. No second backend.
- The current website keeps running throughout. It is the authoring tool and the public site until the apps catch up. Its redesign comes last.
- The 3D worlds become a layer inside the student app, on top of a complete 2D app. They are never required.
- Build in thin slices that reach real students, starting with the four things most likely to break the plan.

## What exists today

| Fact | Why it matters |
| --- | --- |
| About 173,000 lines of TypeScript, 82 migrations, 100+ tables | There is a real backend to keep. A rewrite would throw away the tutor engine alone (about 38,000 lines, well tested) |
| 257 server actions, 45 API routes | **The main gap.** Server actions only work from the website. The apps can't call them |
| The tutor already has a JSON API (`TUTOR_API.md`) and a generated event contract | The hardest feature is the most ready for apps |
| Auth is Clerk and AI is Gemini | The old docs say Supabase Auth and Claude. The code is right |
| The server uses the service role, which skips row level security | Every permission check has to be right in our code. `authz/policy.ts` is a good base |
| `SECURITY_RLS.md` says the hardening migration was not applied to any database | Must be checked on the live database before apps ship with the public key |
| Live classes use Jitsi (JaaS) | Its Flutter SDK covers Android and iOS only |

## Decisions

### 1. Two apps from one codebase

One Dart workspace with shared packages, and two thin apps on top. A student never downloads the academy tools, an owner never downloads the 3D worlds, and each app gets its own store page. Almost everything is written once.

This replaces the earlier plan of Godot for students and Flutter for academies. That meant two languages, two UI systems and two copies of sign-in, offline storage, library and live class, for one person to maintain.

### 2. 3D worlds inside the app

The places are drawn by the three.js scenes of the approved design, run from the app's own files in a web view (`mobile/packages/worlds`). Nothing is loaded from the internet.

This replaces the first plan, `flutter_scene`. That would have meant rewriting every scene and the characters in Dart before anyone could see one, on an engine whose base Flutter still calls an early preview. The web view shows the design as it was approved, and could be checked without a phone.

- Every place has a complete ordinary screen. A place is never required.
- The app owns every button and word around the picture. The room only draws, and reports taps (`WorldView`, `WorldState`, `WorldEvent`), so another engine can take its place.
- Android and iOS (macOS should work too). On Windows and Linux the doors to the places don't show.
- Still to do: measure it on a cheap Android phone. If it is too slow there, offer it only where it runs well.

### 3. The backend stays in Next.js, with a real API

```
CS Learn (Flutter)      CS Learn Academy (Flutter)      Website (Next.js)
        \                        |                        /
         \______ /api/v1 ________|          server actions
                      \                      /
                 src/server/<area>   (the rules live here, once)
                      |          |           |
                 Supabase     Gemini     payments, call provider
```

- Move the logic of each server action into a plain function in `src/server/<area>/`. The website's action and the app's route both call it. Move an area when an app needs it, not all 257 at once.
- Describe requests and responses with zod, which we already use. Generate an OpenAPI file from it, and the Dart client from that. The build fails if they drift.
- Every write takes an idempotency key, so a retry on a bad network never enrols or pays twice.
- The academy is worked out from the thing being changed, never trusted from the app.
- `GET /api/v1/config` returns the oldest supported app version and feature switches. Installed apps can't be rolled back like a website.

**The apps read and write through the API only.** The one direct connection to Supabase is Realtime, on private channels.

### 4. Sign-in stays on Clerk

User ids from Clerk are in almost every table, so changing it would be expensive. The Flutter SDK is still beta (0.0.18) and its ready-made screens don't list Windows. The lower-level package does. We build our own sign-in screens on that, behind an `Auth` interface, and test Windows early. Supabase's connection to Clerk also needs moving from the old JWT template, now deprecated, to the native integration.

### 5. Live class: LiveKit for the call, our own channel for the class

| | Jitsi Flutter SDK | LiveKit |
| --- | --- | --- |
| Android, iOS | Yes | Yes |
| Windows, macOS | No | Yes |
| Screen | The Jitsi app's own interface | Raw video and sound we lay out ourselves |

Both live class designs depend on placing each video ourselves, so I recommend LiveKit. It can be hosted for us or self-hosted. Keep Jitsi on the website until the new class replaces it.

Class state is separate from the call. "Next" is an API request that saves the new step and broadcasts it. Votes and hands go up through the API. A phone that drops out fetches one snapshot and is back in step. If the video dies, slides, polls and tasks keep working.

To keep data use low, students receive one speaker and the slides. Slides are sent as content, not as screen video. Cameras are off by default.

### 6. Offline first for students

A local database (`drift`) holds courses, files, notes and progress. Screens read from it, and the network updates it. Actions taken offline wait in a queue and are sent in order. Lesson text, images, files and quizzes can be downloaded. YouTube lessons can't, so lessons that must work offline need our own compressed video or audio. AI tutoring and live classes need a connection.

### 7. Payments follow each store's rules

| Where | What it means for selling courses |
| --- | --- |
| Website, Windows download, Android file from our site | Mobile money and cards, no store rules |
| Google Play | Digital goods need Google's billing, and the app may not send people to another way of paying, outside countries with a special programme. I found no programme for Zambia |
| App Store | Course sales to individuals need in-app purchase. Live classes for more than one student do too. One-to-one tutoring doesn't. Content sold directly to an organisation for its students can simply be opened |

**Recommendation:** the store versions sell nothing at launch. Students sign in and find what they or their academy already bought on the web. The "Unlock" steps in the library design then appear only in the direct downloads. Android and desktop come first. iOS follows, probably with in-app purchase for individual sales, because Apple's rule for apps used on several platforms expects the same items to be sold in the app too.

**There is no payment company yet.** The student sends the money themselves, says how, and the academy confirms it arrived. Confirming opens the course. When a company is chosen, it goes behind the `Gateway` interface in `src/lib/payments/gateway.ts`, and confirms the same orders without anyone checking by hand. The PayChangu code was removed.

### 8. AI keys stay on the server

The apps use the tutor API that exists. For spoken sessions the server gives the phone a short-lived, single-use token. The tutor event contract is generated for Dart as well as TypeScript, so both sides always agree.

## Code layout

```
/ (this repo)
  src/                 website and backend, stays at the root so deployment doesn't change
    server/<area>/     shared rules, one folder per area
    app/api/v1/        thin routes
  supabase/            migrations
  contracts/           openapi.json, tutor events, design tokens   (generated or shared)
  mobile/
    apps/student/      CS Learn
    apps/academy/      CS Learn Academy
    packages/
      design/          colours, type, components, academy tinting
      api/             generated client, auth, retry queue
      data/            local database and sync
      frame/           what both apps share: starting, sign-in, loading and offline
      lessons/         shows every lesson block type
      live/            call and class state
      tutor/           Dr Tembo sessions
      worlds/          3D rooms (student only)
```

Screens watch the local database directly, so no state library was needed. Navigation uses go_router. The design tokens are in `packages/design`; sharing them with the website waits for the new website.

## Build order

**The current order is in `BUILD_PLAN.md`.** The gates below still hold.

Each stage ends with something a real person uses. Don't start the next until its gate is passed.

### Stage 0: prove the risky parts

Four small throwaway tests, in any order.

| Test | Passes when |
| --- | --- |
| 3D | The library room, with one animated character, holds 30 frames a second on a cheap Android phone for ten minutes without overheating, and opens on Windows |
| Sign-in | Clerk works on Android and Windows, and our API accepts the token |
| Call | Android and Windows are in one LiveKit room with our own layout, over a weak connection. Data use and cost for a 25-person hour are written down |
| Payment | Later, when a payment company is chosen: one real payment in Zambian kwacha, by MTN and by Airtel, reaches our webhook |

### Stage 1: foundations

- Check which migrations are live, then apply and test the security hardening.
- `/api/v1` with sign-in, errors, idempotency and version check. The generated Dart client.
- Flutter workspace, design package, both apps opening with an academy's colours.
- Automatic builds for Android and Windows, crash reporting, a staging database.

**Gate:** both apps install from a link and sign in. A student from one academy can't read anything from another.

### Stage 2: one course, all the way through

- Student: my courses, open a book, read a lesson, answer a quiz, offline, then sync.
- Academy: Today with one decision, confirming a payment. The book opens on the student's phone.
- Start with the lesson blocks that real courses use most. Any other type shows an "open on the web" card.

**Gate:** ten real students from one academy finish a lesson on their own phones.

### Stage 3: everyday use

- Student: full library, files, timetable, certificates, notifications.
- Academy: classes, files, register, timetable, people, marking.
- Courses are still written on the website.

**Gate:** one academy runs a full week without opening the website, except to write courses. Release to Google Play and as a Windows download.

### Stage 4: Dr Tembo

Text and voice first, then spoken live sessions. The lesson with the board and hands-on parts, from the design. Limits on use per academy, visible to the owner.

**Gate:** the cost of a session is known and covered by the price.

### Stage 5: live class

Plan, teach and finish for the teacher. Class, poll, groups and recap for the student. Both sides ship together.

**Gate:** five real classes with 20 or more students, including someone on a weak connection who drops out and returns.

### Stage 6: the worlds

Brought forward, ahead of Dr Tembo: the campus and its places are in the student app, filled with the student's own courses, files, classes and messages. The figures in them are scenery. Meeting other students comes last, because it needs moderation and reporting.

### Stage 7: course making in the app, iOS, and the new website

The course studio with the 3D book. iOS release. Then the website is redesigned to match and the old screens are removed.

## Why this order

- **Students before academies in stage 2**, because the website already lets academies write courses. Nothing lets a student learn offline on a phone.
- **Worlds late**, because they make a good app loved but can't rescue one that loses a student's progress.
- **Live class after the tutor**, because it needs two finished apps at the same moment, and the tutor's API already exists.
- **iOS late**, because it needs a Mac build service, Apple's review and in-app purchase, and Android and Windows come first in the target market.

## Watch out for

- **Lesson blocks are the biggest hidden job.** 23 block types exist, and each needs a Flutter version.
- **Scheduled jobs.** Class reminders run once a day, at 06:00 UTC, because of the current Vercel plan. The payment check isn't scheduled in `vercel.json` at all. Both need a proper schedule before launch: a paid Vercel plan, or Supabase's own scheduler.
- **Notifications on Windows** only arrive while the app is open, unless we add Microsoft's push service.
- **Under 18s.** If schools join, chat, the worlds and AI need age rules and consent before stage 6.

## Needs the founder

1. Confirm that the store versions sell nothing at launch. They are built that way for now.
2. Choose a payment company when ready. Nothing waits for it.
3. Choose where LiveKit runs: their hosting, or our own server.
4. Get one cheap Android phone for testing, and open Google Play and Apple developer accounts.
5. Choose the first academy to work with.

## Sources

Checked on 29 December 2026: [flutter_scene](https://pub.dev/packages/flutter_scene), [Flutter GPU](https://github.com/flutter/flutter/blob/master/docs/engine/impeller/Flutter-GPU.md), [clerk_flutter](https://pub.dev/packages/clerk_flutter), [clerk_auth](https://pub.dev/packages/clerk_auth), [Jitsi Flutter SDK](https://jitsi.github.io/handbook/docs/dev-guide/dev-guide-flutter-sdk), [livekit_client](https://pub.dev/packages/livekit_client), [Supabase with Clerk](https://supabase.com/docs/guides/auth/third-party/clerk), [Supabase Realtime authorization](https://supabase.com/docs/guides/realtime/authorization), [Google Play payments policy](https://support.google.com/googleplay/android-developer/answer/9858738), [App Store guidelines 3.1](https://developer.apple.com/app-store/review/guidelines/), [PayChangu operators](https://developer.paychangu.com/reference/supported-momo-operators), [Flutterwave Zambia](https://developer.flutterwave.com/v3.0/docs/zambia-mobile-money).
