# Progress

**Now:** Parts 1 and 3 to 10 done. Part 2 waits for the owner. The owner agreed on 28 December 2026 to go on with all remaining parts before the iPhone result; stop before the release. **Next action:** see the end of this page.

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
| 11 Backup, full check, release | In work |

## Open defects

- **Set-up, waits for the owner:** Google refuses the browser sign-in window with `redirect_uri_mismatch`, because the OAuth client has no `https://<project>.firebaseapp.com/__/auth/handler` address. The owner adds it in Google Cloud. `tools/check-live.mjs` (workflow job "Live page") turns green when it is there.

## Next action

1. Read the owner's Part C results. If the installed iPhone app cannot sign in: stop and offer Safari without installing, or Firebase Hosting. Do not decide.
2. When rules are published: `node tools/rules-first.mjs --published`, commit.
3. Part 10 (views and search): `src/areas/views`, `src/search`. Then Part 11 (backup, restore, delete everything, full check). Stop before merging to `main`.

`main` stays on the sign-in test page until Part 11.
