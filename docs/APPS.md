# The apps, and how to run them

Two Flutter apps in `mobile/`, and one API in `src/app/api/v1/` that both use. The plan is in `APPS_ARCHITECTURE.md`.

| | Where |
| --- | --- |
| CS Learn, for students | `mobile/apps/student` |
| CS Learn Academy, for owners and teachers | `mobile/apps/academy` |
| Shared parts | `mobile/packages/` |
| What the API accepts and answers | `src/server/contract.ts` |
| The rules, shared with the website | `src/server/<area>/` |

## Run everything on your computer, with no keys

You need Node 22, PostgreSQL 16 with pgvector, [PostgREST](https://github.com/PostgREST/postgrest/releases) and Flutter 3.50.

```bash
npm run dev:local
```

This rebuilds a sample database from the migrations and starts stand-ins for Supabase and Clerk, then the website and API on `localhost:3100`. It uses `PGHOST`, `PGPORT` and `PGUSER`, only works with a local database, and empties `cs_local` each time.

```bash
cd mobile/apps/student && flutter run --dart-define=CS_LOCAL=http://127.0.0.1:5500 --dart-define=CS_API=http://localhost:3100/api/v1 --dart-define=CS_CHANNEL=direct
```

On an Android emulator, use `10.0.2.2` in place of both addresses. Sign in with any code. `chipo@example.com` is a student, `owner@example.com` runs the academy, `teacher@example.com` teaches in it, and any other name is a new person.

## Settings

Given with `--dart-define`:

| Name | What it is |
| --- | --- |
| `CS_API` | The API's address. The default is the live site |
| `CS_CLERK_KEY` | Clerk's publishable key. Needed unless `CS_LOCAL` is set |
| `CS_CHANNEL` | `direct` for downloads from our own site, which may sell. Leave it out for store versions, which sell nothing |
| `CS_LOCAL` | The local stand-in. Refused in a release build |
| `CS_SAMPLE` | `true` puts a made-up academy inside the app. See below |

## The sample version

For trying the apps on a phone with no server and no account. It opens signed in, others in a class are played for you, and it starts afresh each time. There is no sound or picture in its classes. It installs next to the real app.

```bash
cd mobile/apps/student && CS_SAMPLE=true flutter build apk --release --target-platform android-arm,android-arm64 --dart-define=CS_SAMPLE=true --dart-define=CS_CHANNEL=direct
```

The same works in `apps/academy`. Don't run other `flutter` commands during a build: they rewrite a file it needs. The academy lives in `mobile/packages/sample`; when the API gains something, add it there too.

## Changing the API

Edit `src/server/contract.ts`, then:

```bash
npm run contract
```

That rewrites `contracts/openapi.json` and the Dart client. The build fails if they are out of step. Never remove or rename a field that a released app reads.

## Checks

```bash
npm run test:api
```

```bash
cd mobile && flutter analyze && for p in packages/api packages/data packages/design packages/frame packages/lessons packages/live packages/sample apps/student; do (cd $p && flutter test) || break; done
```

`npm run test:api` needs a freshly started `dev:local`. Each app also has `integration_test/journey_test.dart`, `work_test.dart` (homework and files), `talk_test.dart` (messages), `remind_test.dart` and `class_test.dart` (a whole live class), which drive the real app against it, and `sample_test.dart`, which needs no server. The class tests need a local LiveKit too, and each needs a fresh `dev:local`.

## Live classes

The class itself (plan, votes, questions, hands, register, recap) is in `src/server/classes/` and works without a call. Sound and pictures come from [LiveKit](https://docs.livekit.io), either their cloud or a server of our own. Set these for the website, never in the apps:

| Name | What it is |
| --- | --- |
| `LIVEKIT_URL` | Starts with `wss://` |
| `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET` | From LiveKit. The secret stays on the server |

On your computer, run `livekit-server --dev`, then start `dev:local` with `LIVEKIT_URL=ws://127.0.0.1:7880`, `LIVEKIT_API_KEY=devkey` and `LIVEKIT_API_SECRET=secret`. The sample academy has a "Pricing workshop" that starts ten minutes after `dev:local` does: plan and teach it as `teacher@example.com`, and join it as `chipo@example.com`, `natasha@example.com` or `kelvin@example.com`.

In the apps it is all in `mobile/packages/live`: `Classroom` follows one class, `Call` is the only place that knows about LiveKit, and `LiveScope` keeps a class going while its person looks at something else.

## Homework and files

- They use the website's tables: `classroom_assignments`, `classroom_assignment_submissions`, `classroom_materials`. Code is in `src/server/work/`.
- A file goes straight from the device to storage. The app asks `POST /uploads` for an address, PUTs the bytes there, then sends the `path` with whatever the file belongs to. The server checks that the path is in that person's own folder, for that use, and that the file arrived.
- `classroom-materials` is a private bucket. Every `url` in an answer stops working after a few hours; `key` stays the same, and the copy on the device is kept by it (`packages/data/lib/src/files.dart`).
- Several photos of one answer are joined into one PDF on the phone.
- What a student writes is kept on the device until it is sent. Sending needs a connection.

## Messages

- Rooms are the website's `classroom_channels`, messages its `classroom_messages`. A room is for the whole academy or for one group, and teachers can always read it. Code is in `src/server/rooms/`.
- `classroom_channel_reads` remembers how far each person has read. It is new, from `20261231000000_messages.sql`. That migration also stops students reading and writing in the rooms of groups they aren't in, which the older rules allowed.
- An open room asks for a small `stamp` every 5 seconds and fetches messages only when it changed.
- Words written with no connection are kept and sent later, once. Files need a connection.

## Timetable and registers

PostgREST sees two links between `class_schedules` and `companies`, so write `companies!company_id(...)`. The group column is `group_id`, not `cohort_id`.

- The academy's side is `src/server/classes/entries.ts` (the website's `class_schedules`) and `registers.ts` (`classroom_sessions` and `student_attendance`). Times are Zambian clock times.
- One class of a weekly entry can be called off. That is a `live_classes` row with the status `off`. The apps and the website's reminders respect it; the website's own timetable page still shows the class.
- When an entry moves, plans made for its next classes move with it. Students are told when a class is new, moved, off or stopped.
- `20270101000000_timetable_and_registers.sql` keeps registers and recaps when an entry is deleted. Before it, deleting a class on the website deleted every register that came from it.

## Reminders, and a class on a locked phone

- `packages/frame/lib/src/reminders.dart` decides what to say and when: half an hour before a class, and at six the evening before homework is due (three hours before, if that has passed). `phone.dart` is the only place that knows about notifications.
- The phone makes them itself from what the app has saved, up to 40 at a time, and sets them again whenever that changes. So they work with no connection. A change made since the app was last open is not known, and someone who doesn't open the app for a while stops getting them. Notifications sent by the server fix that later.
- The app asks once, in the timetable or on Today, and there is a switch under You or Academy. The phone's own permission is asked for only after "Remind me". Signing out removes them all.
- They may come a few minutes late. Exact times need a permission stores keep for clocks and calendars.
- With nobody named as a class's teacher, it counts as yours only when you are the only teacher.
- In a live class Android shows a note for as long as it is on, which keeps the sound going. It asks for the microphone only once the person speaks, and only with the app open: Android closes an app that does it from the background. Someone let in to speak while their phone is locked is heard once they open it.
- An iPhone needs none of this: its `audio` background mode does it.
- Google asks why an app has the two foreground service permissions, media playback and microphone, when it is sent to the store.

## The 3D places

- `mobile/packages/worlds` has the one widget, `WorldView`, and the web page it shows. `apps/student/lib/src/world.dart` is the screen around it and `worldData`, which decides what is written in the rooms.
- The scene code is in `assets/web`. `kit.js`, `people.js`, `people.rig.js`, `worlds.js` and `mark.js` are links to `design/worlds`, so build on a system where git keeps links (on Windows, turn on `core.symlinks`). `places.js`, `book.js`, `data.js` and `host.js` belong to the app.
- `three.min.js` is three.js 0.160 (MIT), and the font is Inter (OFL). Both are in the app, so a room needs no connection.
- In the library, a tap takes a book off its shelf and opens it at the course's contents; a second tap opens the course. The app says which book through `WorldState.held`.
- To look at a room without a phone, open `assets/web/index.html` in a browser and call `cs.show({place:'library', stop:'shelf', data:…})`. `apps/student/test/world_test.dart` writes real `data` from the sample academy when `WORLD_JSON` names a file.
- `integration_test/world_test.dart` walks the screens with a stand-in for the picture.
- The people in the rooms are scenery with no names. Nobody else is there yet.

## Payments

There is no payment company yet. A student sends the money, enters how, and the order waits as `pending`. The owner or an admin confirms it in Today, which opens the course, or says it can't be found. Both can be undone. Teachers never see payments. To add a company later, implement `Gateway` in `src/lib/payments/gateway.ts`.

## Before the live site can serve the apps

1. Apply `supabase/migrations/20261229000000_app_api_and_manual_payments.sql`, `20261230000000_live_classes.sql`, `20261231000000_messages.sql`, `20270101000000_timetable_and_registers.sql` and `20270102000000_reporting_blocking_and_deletion.sql` first, then deploy. The website's own checkout needs the first one too.
2. Turn on Clerk's Native API, and email codes.
3. Set each academy's payment numbers, in the academy app under Academy.
4. Set the three `LIVEKIT_` values. Without them classes run with no sound or pictures.

## The tutor

Students practise by typing or speaking; the teacher's words, board and questions are drawn by the app, and the voice is played line by line. Sessions go through `/api/v1/tutor`, which runs the website tutor's own code, so limits, reports and mastery are shared. A recording is a 16 kHz WAV of at most 45 seconds. The live, full-duplex voice stays on the website.

The local stack points Google's SDK at a stand-in model, so none of this needs a key. To build the Linux apps you also need `libgstreamer1.0-dev` and `libgstreamer-plugins-base1.0-dev`.

## Making courses

The academy app starts courses, arranges chapters and lessons, sets the price, publishes, and writes lessons: text, YouTube video, steps, checklist, key points, a note, a session with the tutor, and a quiz. Other parts (images, tables, files and so on) are shown as they look and can be moved or removed, but their words are changed on the website. So is text holding links, tables or pictures, so nothing is lost by opening it on a phone.

The server refuses a save made against an old copy, and won't delete a lesson that students have started.

## Reporting, blocking and deleting an account

Stores require all three. Anyone can report another person's message; staff are told once, and remove it or leave it under Academy, Reported messages. Blocking hides what a person writes from the one who blocked them, on the server. "Delete my account" records a request in `account_deletion_requests`. **Nothing is deleted by itself: the platform owner has to act on each request within the 30 days the app promises.**

The stores also want a privacy policy, terms that ban abuse, and a web address for asking to delete an account. Drafts are at `/privacy`, `/terms` and `/account-deletion`. They show on previews only, until `effective` in `src/lib/legal.ts` is given a date; have them checked first.

## Signing Android releases

A store, and any update to an app already on someone's phone, needs the same key every time. Make it once, on your own computer, and keep it and its password somewhere safe. Never commit either.

```bash
keytool -genkeypair -v -keystore cs-learn.jks -keyalg RSA -keysize 4096 -validity 10000 -alias cs-learn
```

Then put `mobile/apps/student/android/key.properties` (and the same in `academy`) next to it. Git ignores the file.

```
storeFile=/full/path/to/cs-learn.jks
storePassword=...
keyAlias=cs-learn
keyPassword=...
```

## Not built yet

- iOS, and editing the lesson parts listed under "Making courses". Those open the website. The tutor has not been tried against the real model from an app, or with a real microphone. The 3D places have not been tried on a real phone. `BUILD_PLAN.md` has the order.
- Live classes have been tested on a computer and against a browser, not yet on a real phone or with many people at once.
- Reminders and the class note have been built for Android but not seen on a phone. The iOS, macOS and Windows apps haven't been built since they were added.
- Clerk sign-in has been tried against the development instance up to the code: a new address gets one. No account has been created from an app, and no phone has done it. Clerk ends a session after 7 days unless its settings say otherwise; the app then asks for a new code and keeps what is on the device.
- Release builds are signed with the debug key until you make your own (below).
