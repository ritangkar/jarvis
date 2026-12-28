# Progress

**Now:** All parts are built. Part 2 (real sign-in) and the release wait for the owner. Parts 1 and 3 to 10 done. Part 2 waits for the owner. The owner agreed on 28 December 2026 to go on with all remaining parts before the iPhone result; stop before the release. **Next action:** see the end of this page.

| Part | State |
|---|---|
| 1 Repository and safety net | Done, checked by the workflow |
| 2 Sign-in, rules, real-phone test | Test page published from `main`. Waiting for the owner's Part C and real-device results |
| 3 Data layer | Done: store, sync, versions, bin, undo, drafts, lock, migrations, technical list |
| 4 Design system and shell | Done: tokens, parts, charts, gallery (`#/gallery`, test builds only), navigation, keys, update bar, Settings |
| 5 Day and habits | Done: home, headline, planning, tasks, repeats, steps, backlog, lists, calendar, timeline, brain dump, mic, prompts, habits. Home cards for later areas joined in Parts 6 to 8 |
| 6 Money | Done: accounts, one-line expense, income periods, transfers, refunds, categories, safe to spend with its sum, bills, budgets, savings goals, cards, loans, EMIs, net worth, weekly check, prompts, calendar |
| 7 Body | Done: foods (1,672), meals, own foods, recipes, targets, water, routines, sessions, records, measurements, check-in, trends, medicines, allergies, visits, results, readings |
| 8 Mind and profile | Done: goals, progress from logs, top goal, notes, journal, reviews, dates, contacts, documents, emergency |
| 9 Work and handoff | Done: targets, achievements, projects, summaries, skills, feedback, meetings, career plan, starting data, capability list, prompts, report import |
| 10 Views and search | Done: vision board with picture copies, year in dots, goal map, balance wheel, weekly letter, search, request box |
| 11 Backup, full check, release | Built: export, restore, go back, delete everything, monthly card, documents, completion report. **Not released:** waits for the owner's Part C, real-device tests and sign-off |

## Open defects

- **Set-up, waits for the owner:** Google refuses the browser sign-in window with `redirect_uri_mismatch`, because the OAuth client has no `https://<project>.firebaseapp.com/__/auth/handler` address. The owner adds it in Google Cloud. `tools/check-live.mjs` (workflow job "Live page") turns green when it is there.

## Next action

1. Owner: add the browser return address in Google Cloud and publish the security rules (`docs/setup-checklist.md`).
2. Owner: try sign-in on Android, iPhone (installed) and laptop. If the installed iPhone app can't sign in: stop and offer Safari without installing, or Firebase Hosting. Do not decide.
3. Write what the owner confirmed into `docs/owner-checks.json`, run `node tools/rules-first.mjs --published` and `node tools/report.mjs`.
4. After the owner's sign-off: look at the free limits once more, merge `build` into `main`, wait for the workflow, then `node tools/report.mjs --released <commit>`.

`main` stays on the sign-in test page until then.
