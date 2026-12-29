# Progress

**Now:** Version 5.4.3, everyday sentences, was released on 29 December 2026 (`main` at 0028f9c). Not yet tried on a real phone. Version 5.4.2, breathing and the tree, was released on 29 December 2026 (`main` at 322da33), and 5.4.1, scenes, Money and Body in pictures, before it (`main` at e60c740). Not yet tried on a real phone. Version 5.4.0, a new home for the phone with a mic and evening colours, was released on 29 December 2026 (`main` at f19908b). Not yet tried on a real phone. Version 5.3.0, type your day, muscle map and week list, was released on 29 December 2026 (`main` at 0188f21). Not yet tried on a real phone. Version 5.2.0, pictures on actions, was released on 29 December 2026 (`main` at b036598). Version 5.1.0, a picture on every page, was released on 29 December 2026 (`main` at cf743d9). Version 5.0.0, home with pictures, was released on 29 December 2026 (`main` at b73b4c4). The owner confirmed that it opens; which device was not said. Version 4.2.0, the interface refresh, was released on 28 December 2026 (`main` at d28590b). Version 4.1.0 came before it (a50ae7a). Version 4.0.0, with everything of 3.0.0, came before it (b92fe0f). Version 2.0.0 came before it (f0566be). Version 1.1.0 came before it (2adda8c). Version 1.0.0 came earlier that day (4343194). **Next action:** see the end of this page.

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

## Version 3.0.0 (released together with 4.0.0)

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

## Version 4.0.0 (released)

Redesign asked for on 28 December 2026. What was wrong: `docs/v4/AUDIT.md`. Rules: `docs/v4/DESIGN.md`.

| Part | State |
|---|---|
| Colours, tokens, required fields, dates, charts, reminders | Done |
| Seven areas, sections, All areas, the + by area | Done |
| Today | Done |
| Money, Body, Mind, Work, Life, Insights, Settings | Done |
| Phone 320 to 390 px, landscape, tablet, laptop, wide screen | Checked in a browser, not on a real phone |

## Version 4.1.0 (released)

Asked for by the owner after trying Money: edit and delete everywhere, savings goals in funds and deposits, value moved between investments (B-63 to B-67). The security rules and record types did not change.

## Version 4.2.0 (released)

The interface refresh asked for by the owner: see `DESIGN.md` and `docs/ui-refresh.md`. The security rules, record types and calculations did not change.

## Version 5.0.0 (released)

The new home screen with pictures, asked for and approved by the owner: `DESIGN.md` (Home, Pictures) and `docs/artwork.md`. The choice of a picture is kept in `settings.prefs.habitPics`, a photo in an `image` record. The security rules, record types and calculations did not change.

What moved: Calendar, Habits and Lists come first on More and stay in the sidebar; the whole plan stands behind Next; Further ahead is on Insights; the day strip is on the page of a single day; the bell gave way to lines; mood, energy and the journal line show from 6 pm and are under Body and Mind all day.

## Version 5.1.0 (released)

A picture on every page, asked for by the owner: `DESIGN.md` (Pictures) and `docs/artwork.md`. No record, rule or calculation changed.

## Version 5.2.0 (released)

Pictures on actions, asked for by the owner after trying 5.1.0 on a phone: `DESIGN.md` (Pictures). No record, rule or calculation changed. On Body the four lines of the day became four tiles; the bar of the food target is on the page Food.

## Version 5.3.0 (released)

Asked for and approved by the owner: a box on home that turns ordinary words into tasks, appointments and notes; Today's plan and the next seven days; the four picture tiles at every hour; workouts on one page with a muscle map and a rest timer; the week as a list on a laptop. `DESIGN.md` (Home, Workout, Week as a list) and `docs/decisions.md`. The security rules, record types and calculations did not change. New preferences: `settings.prefs.dayWords` and `restSeconds`.

## Version 5.4.0 (released)

Asked for and approved by the owner: a new home for the phone, a mic in the middle of the bar, and colours that follow the day (sections 2 to 4 of the request). 5.4.1 brings scenes, Money and Body, 5.4.2 breathing and the tree. The security rules, record types and calculations did not change. New on the device only: `lookSaid`.

## Version 5.4.1 (released)

Sections 5 to 7 and 9 of the request: four scenes, the month and the categories as rings, budgets as bars, the jug, the moon, steps and mood, and the laptop's rows. The security rules, record types and calculations did not change. New preferences: `settings.prefs.scene` and `stepGoal`.

## Version 5.4.2 (released)

Section 8 of the request: breathing and the tree, on their own page and on home. The security rules and record types did not change. New preference: `settings.prefs.tree`, with its own rule for two devices.

## Version 5.4.3 (released)

Nine corrections to the reader, from the second copy of the request (3.1), and a fix for hiding several parts of home quickly. Nothing else in that copy was new. The security rules and record types did not change.

## Next action

The owner tries 5.4.3 on the phone and the laptop: the mic, the moon by finger, and home in the evening. What works is written in `docs/owner-checks.json`; what does not is fixed first.
