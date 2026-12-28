# Progress

**Now:** Version 1.0.0 was released on 28 December 2026 (`main` at 4343194). Parts 1 and 3 to 10 done. Part 2 waits for the owner. The owner agreed on 28 December 2026 to go on with all remaining parts before the iPhone result; stop before the release. **Next action:** see the end of this page.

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
| 11 Backup, full check, release | Built: export, restore, go back, delete everything, monthly card, documents, completion report. Released on 28 December 2026 |

## Open defects

None known.

## Next action

1. The owner uses the full app on laptop, iPhone and Android and says what works. Write it into `docs/owner-checks.json`, then `node tools/report.mjs --released <commit on main>`.
2. Fix what the owner finds on `build`; ask before the next merge to `main`.
