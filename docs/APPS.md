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
cd mobile && flutter analyze && for p in packages/api packages/data packages/design packages/lessons; do (cd $p && flutter test) || break; done
```

`npm run test:api` needs a freshly started `dev:local`. Each app also has `integration_test/journey_test.dart`, which drives the real app against it.

## Payments

There is no payment company yet. A student sends the money, enters how, and the order waits as `pending`. The owner or an admin confirms it in Today, which opens the course, or says it can't be found. Both can be undone. Teachers never see payments. To add a company later, implement `Gateway` in `src/lib/payments/gateway.ts`.

## Before the live site can serve the apps

1. Apply `supabase/migrations/20261229000000_app_api_and_manual_payments.sql` first, then deploy. The website's own checkout needs it too.
2. Turn on Clerk's Native API, and email codes.
3. Set each academy's payment numbers, in the academy app under Academy.

## Not built yet

- Files, register, marking, Dr Tembo, the live class, the 3D worlds, course editing and iOS. Until then those parts open the website.
- Clerk sign-in is written but has only been compiled, because it needs a real key.
- Release builds are signed with the debug key. Make a real one before giving an Android file to anyone.
