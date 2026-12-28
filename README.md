# Jarvis

A private planner for one person: day, habits, money, body, mind and work in one web app. It works offline, syncs between devices, and is free to run.

**App:** https://ritangkar.github.io/jarvis/ · **Status:** being built, see [docs/progress.md](docs/progress.md)

The code is public. The records are not: they live in the owner's own Firebase database, and [security rules](firebase/firestore.rules.template) let in one Google account only. There is no AI, tracking, email or notification in the app.

## Run it

Needs Node 22.12 or newer (24 for the rules tests) and Java 25 for the rules tests only.

```bash
npm ci
npm run dev          # http://127.0.0.1:5173/jarvis/
```

| Check | Command |
|---|---|
| Source: no AI, no secrets, structure, generated files | `npm run check` |
| Types | `npm run typecheck` |
| Unit and sync tests | `npm test` |
| Security rules in Google's emulator | `npm run test:rules` |
| Browser tests | `npm run build:test && npm run test:e2e -- --trace off` |
| Build and its checks | `npm run build && npm run check:build` |

A copy without the settings in `.env.example` opens but can't sign in. The published app takes them from repository secrets.

## Where things are

| Folder | Holds |
|---|---|
| `schema.json` | Every record type. `npm run generate` makes the types, checks and security rules from it |
| `src/rules` | Sums and dates. No screens, storage or clock |
| `src/data` | Local store, waiting list, sync, old versions |
| `src/auth` | Google sign-in and the laptop lock |
| `src/design` | Colours, type and shared parts |
| `src/areas` | The screens, one folder per area |
| `firebase` | Security rules. The owner publishes them by hand; the user ID is filled in on the device |
| `docs` | Progress, decisions, test evidence |

`main` publishes automatically after all checks pass. Work happens on `build`.

Licences of included parts: Instrument Sans and Instrument Serif (OFL), Lucide icons (ISC).
