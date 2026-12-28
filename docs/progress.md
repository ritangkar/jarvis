# Progress

**Now:** Version 2.0.0 was released on 28 December 2026 (`main` at f0566be). Version 1.1.0 came before it (2adda8c). Version 1.0.0 came earlier that day (4343194). **Next action:** see the end of this page.

| Part | State |
|---|---|
| 1 Repository and safety net | Done, checked by the workflow |
| 2 Sign-in, rules, real-phone test | Done: rules published, sign-in works on the laptop and from the iPhone's icon, says the owner |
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

## Version 1.1.0 (released)

- Gaps closed: a measured clock check, notes on bills and loans, the letter on the weekly review, deleted links marked, categories changed inside the list, fuller welcome steps, Enter right after the last letter.
- Added by the owner: ADD-01 to ADD-05 (see B-35).
- The security rules did not change.

## Version 2.0.0 (released)

New design on every screen, the day strip, Add or find, evening card, opening, sheets that swipe, icon and preview image. Security rules and stored data did not change.

## Version 3.0.0 (on `build`, waiting for the owner)

Asked for on 28 December 2026. 59 parts, listed with their tests in `docs/v3/features.json` and `docs/completion-report.json`. The assessment made before building is `docs/v3/ASSESSMENT.md`.

| Part | State |
|---|---|
| Foundations: 14 record types, new fields, rules, shared parts | Done |
| Insights, focus, timeline, rules | Done |
| Money: calendar, runway, projections, comparison, tax papers, things of value, commitments, what if, currencies | Done |
| Health: medicines, papers, timeline, check-ups, trends, progress, recovery, symptoms, visit page | Done |
| Household and travel | Done |
| Learning, people, projects | Done |
| Vault, reviews, earlier years | Done |
| Search, quality, changes, own fields, several at once, backup in parts, system | Done |

## Version 4.0.0 (on `build`, goes live together with 3.0.0)

Redesign asked for on 28 December 2026. What was wrong: `docs/v4/AUDIT.md`. Rules: `docs/v4/DESIGN.md`.

| Part | State |
|---|---|
| Colours, tokens, required fields, dates, charts, reminders | Done |
| Seven areas, sections, All areas, the + by area | Done |
| Today | Done |
| Money, Body, Mind, Work, Life, Insights, Settings | Done |
| Phone 320 to 390 px, landscape, tablet, laptop, wide screen | Checked in a browser, not on a real phone |

## Next action

1. The owner publishes the new security rules (`firebase/firestore.rules.template` with their own user ID). They accept everything the old ones did, so version 2.0.0 keeps working.
2. `node tools/rules-first.mjs --published`, commit, push to `build`.
3. Merge to `main`, check the live version, `node tools/report.mjs --released <commit>`.
