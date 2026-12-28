# Jarvis 3.0: assessment before building

Written on 28 December 2026, from the code on `build` (7b80352), version 2.0.0 live. Baseline: 224 unit tests, 157 browser tests, rules tests in Google's emulator, all passing.

1. **Architecture.** A static app: TypeScript, Preact and signals, Vite, installable (Workbox). Records live on the device (Dexie, `jarvis-v1`) and sync to Firestore through an outbox. `src/rules` holds pure calculations, `src/data` storage and sync, `src/areas` the screens. First load 77.5 KB of 180 allowed.
2. **Modules.** Day, habits, money, body, mind, work, views, profile, search, handoff, backup, settings.
3. **Database.** One collection, `owners/{uid}/sets/{set}/records`, with 53 record types described once in `schema.json`; types and security rules are generated from it. Old versions beside it. Every record belongs to one owner.
4. **Design system.** `docs/v2/DESIGN.md`, tokens in `src/design/tokens.css`, parts in `src/design/ui.tsx`, one form for simple records (`crud.tsx`). New screens use only these.
5. **Firebase.** Spark plan, Google sign-in, Firestore in Mumbai. No Functions, no Storage. Rules refuse every field and type they do not list.
6. **Tests.** Vitest, Playwright in Chromium and WebKit with a stand-in for Google, the real rules in the emulator, contrast and accessibility checks.
7. **Deployment.** GitHub Actions: `build` is checked, `main` is checked and published. A release stops while the owner has not published changed rules.
8. **Overlap.** See `features.json`: what existed, what is extended, what is new. Chores are repeating tasks, packing lists are lists, tax and medical papers are documents, home projects are projects, trip spending is ordinary spending with a link. Nothing is stored twice.
9. **Risks.** (a) New fields need new security rules, which only the owner can publish. The new rules accept everything the old ones did, so they can go first and version 2 keeps working. (b) No record is migrated: every change is a new optional field or a new type, so going back to 2.0.0 stays possible. (c) Attachments: the owner ruled out Cloud Storage and anything that needs a payment method, so small copies (up to 200 KB) are kept in Firestore and larger files stay in Drive as links. (d) Firestore allows 1,000 rule steps for one write: checked in the emulator for every type.
10. **Order.** Foundations and rules, insights, money, health, household and travel, learning, people and projects, documents and reviews, reliability, full check.
