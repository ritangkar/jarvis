# Test evidence

Words used: Implemented, Tested successfully, Tested with limitations, Not tested, Failed, Deferred. A simulated phone is not a real phone.

## Run on 28 December 2026 (cloud container, Chromium, Google's Firestore emulator 1.23.0)

| Test | Result | Requirement |
|---|---|---|
| Money, dates, habits, goals: 17 reference cases | Tested successfully | NFR-10 and the areas' sums |
| 600 random runs with two devices, lost answers, repeats and restarts | Tested successfully | NFR-09, FR-SYS-05 |
| Security rules: 80 cases, all 53 record types, owner, other account, signed out | Tested successfully | FR-SYS-02, NFR-03 |
| App store and sync against the emulator with the real rules: 3 cases | Tested successfully | FR-SYS-04, FR-SYS-05, FR-SYS-14 |
| Sign-in answer checks: state, nonce, age, replay | Tested successfully | FR-SYS-01 |
| Laptop lock: 2 hours, sleep, waiting entries | Tested with limitations: simulated clock | FR-SYS-03 |
| Sign-in, set-up, offline, two devices in a browser | Tested with limitations: Google itself is replaced by a stand-in | FR-SYS-01, 02, 04, 05 |
| Install file and opening offline | Tested with limitations: desktop Chromium | FR-SYS-13 |
| Contrast of all text colours in both themes | Tested successfully | NFR-07, FR-SYS-11 |
| Real Google sign-in on Android, iPhone and laptop | Not tested | FR-SYS-01, FR-SYS-13 |
| All jobs of the workflow, with Chromium and WebKit (Safari's engine) on Linux | Tested successfully for the published version `f044197` | NFR-01, NFR-03 |
| The published page has the new version and its content policy | Tested successfully by the workflow | FR-SYS-13 |
| Bin, restore, old versions, refused entries, settings in a browser | Tested with limitations: stand-in cloud | FR-SYS-05, 09, 11, 14, 18 |
| Shared parts at 320, 390, 768, 1024, 1366 and 1920 px in both themes: no sideways scroll, targets at least 44 px (habit dots 24 px wide), no serious axe finding at 390 and 1366 | Tested successfully | NFR-07, NFR-08, UI-01 to UI-11 |
| Keyboard use of sheets, choices, picker and charts | Tested successfully | NFR-07 |

A fault found and fixed: a new entry could show "Synced" for a split second before "Waiting" (NFR-12). A unit test now covers it.

## Live page against the real Google and Firebase settings, without an account (28 December 2026)

| Check | Result |
|---|---|
| Firebase key, approved domain, Google sign-in on, matching client ID | Tested successfully |
| The database exists and refuses someone who is not signed in | Tested successfully |
| Installed app: Google accepts the return address and opens its sign-in page | Tested with limitations: iPhone imitated in WebKit |
| Browser window: Google opens its sign-in page | Tested successfully. It failed until the owner added one address in Google Cloud |
| Return from Google in the installed app, right and wrong answers | Tested with limitations: Google is a stand-in. Found and fixed: the app opened on "Nothing here" |
| Signing in with a real account | Works on laptop and mobile, says the owner |

## Part 5, day and habits (28 December 2026, Chromium in the cloud container, stand-in cloud)

FR-DAY-01 to FR-DAY-15, FR-HAB-01 to FR-HAB-03, FR-SYS-12 and FR-SYS-17: **Tested with limitations** (each acceptance point has a browser or unit test; not on a real phone; speech is a stand-in). FR-DAY-01, 02, 13 and 15 are completed in later parts.

| Speed, one year of records, processor slowed four times | Result |
|---|---|
| Opening after the first visit | about 0.3 s, limit 2 s (NFR-06) |
| A glass of water shown | under 0.1 s, limit 0.2 s (NFR-05) |

Found in Safari's engine and fixed: with reduced motion switched on, some text kept the other theme's colour after a theme change (up to 91 elements, now none). `tests/e2e/theme.spec.ts` guards it.

## Part 6, money (28 December 2026, Chromium in the cloud container, stand-in cloud, invented figures)

FR-MON-01 to FR-MON-15: **Tested with limitations** (every acceptance point has a unit or browser test; not on a real phone).

| Check | Result |
|---|---|
| The PRD's example on screen: ₹2,000, after ₹500 spent ₹1,500 | Tested successfully |
| The document's explanation example: rent ₹500 dearer, ₹2,000 to ₹1,944 | Tested successfully |
| 400 random months: the listed amounts always add up to the figure used | Tested successfully |
| 2,000 random ledgers: net worth changes by income minus spending plus corrections | Tested successfully |
| "Mark paid" on two offline devices | One expense |
| No mic on any money screen | Tested successfully |

## Part 7, body (28 December 2026, Chromium in the cloud container, stand-in cloud, invented figures)

FR-BOD-01 to FR-BOD-18: **Tested with limitations** (each acceptance point has a unit or browser test; not on a real phone).

Counts from the owner's own list: 1,672 foods (165 Bengali, 847 marked as estimates), 60 exercises, 6 plans. Values were written by the owner's project; see `docs/food-data.md`.

A fault found and fixed: after typing, a press on a button near the bottom could be swallowed by the returning quick-log bar, so nothing was saved. `tests/e2e/gallery.spec.ts` guards it (it fails without the fix).

## Parts 8 and 9, mind, profile, work, handoff (28 December 2026, Chromium in the cloud container, stand-in cloud, invented records)

FR-MND-01 to 08, FR-PRF-01 to 04, FR-WRK-01 to 12, FR-HOF-01 to 08: **Tested with limitations** (each acceptance point has a unit or browser test; not on a real phone).

| Check | Result |
|---|---|
| Every review figure against a week worked out by hand | Tested successfully |
| 32 broken, unknown, oversized or hostile reports refused with a reason | Tested successfully |
| A report's text with a script in it is shown as text and does not run | Tested successfully |
| A report can't set "verified operational", change another record or be applied twice | Tested successfully |
| Undo of an import after a later edit shows both versions | Tested successfully |
| No text in the app gives advice or a judgement (NFR-14) | Tested successfully, by a list of words |

## Part 10, views and search (28 December 2026, Chromium in the cloud container, stand-in cloud, invented records)

FR-VIS-01 to 05, FR-SYS-15 and FR-SYS-16: **Tested with limitations** (each acceptance point has a unit or browser test; pinch zoom only by its buttons; not on a real phone).

| Check | Result |
|---|---|
| 312 weekly letters from random weeks: 60 to 120 words, every sentence is a template filled with logged values, never last week's wording | Tested successfully |
| A 1 MB or larger photo with a hidden place in it: saved copy at most 200 KB, the place is gone | Tested successfully |
| Board by keyboard, mouse and touch, and on a second device | Tested successfully |

Found by looking at the screens, not by a test: labels of the wheel and the goal map had no theme colour. Fixed; the screen tests now check every drawn label.

## Part 11, backup, restore, deleting (28 December 2026)

FR-SYS-06, 07, 08, 10 and NFR-04, NFR-13: **Tested with limitations** (stand-in for Google sign-in; the database rules are the real ones, in Google's emulator).

| Check | Result |
|---|---|
| Export, then restore into an empty account: identical records and versions, all 53 types | Tested successfully, also under the real rules |
| Restore broken off at every step, by lost connection, daily limit or a lost answer: nothing changes, and it can be continued | Tested successfully |
| Changed, cut, foreign, newer or invalid files | Refused with a reason |
| Go back to before the restore; the old set is removed after 7 days | Tested successfully |
| Delete everything, broken off again and again: nothing left in any set, and another device brings nothing back | Tested successfully, also under the real rules |
| Private words in web addresses, the technical list or requests | None found |
| A script typed into records | Shown as text, never run |
| An app update is offered, waits while a form is open, and loads when the user says so | Tested successfully, with a real service worker in Chromium |

Found by the privacy test and fixed: a sheet opened by an address stayed open over the next page. Sheets now close with their page, and ask first when something typed would be lost.

## Version 1.1.0, 28 December 2026

| Check | Result |
|---|---|
| Unit and data tests | 221 of 221 passed |
| Browser tests in Chromium, all screens in both themes | 147 of 147 passed |
| Focus taken away when a window closed; a number field one frame late (both found in the Safari engine) | Fixed. 11 of 135 repeated runs failed before, 0 of 135 after |
| Brain dump cards sorted before the accounts had arrived stayed without one (stopped the first release run) | Fixed. 4 of 60 repeated runs failed before, 0 of 80 after |
| ADD-01 to ADD-05 in `tests/e2e/additions.spec.ts` and `tests/unit/additions.test.ts` | Tested with limitations: invented data, no real bank file, no real phone |

## Version 2.0.0, 28 December 2026

| Check | Result |
|---|---|
| Unit and data tests | 224 of 224 passed |
| Movement with the processor slowed four times, in Chromium | 54 to 61 frames a second on average; the longest single frame took 80 ms |
| Browser tests, all screens in both themes | 157 of 157 passed in Chromium here; Chromium and WebKit passed on GitHub |
| Found by the release checks and fixed: the bottom bar stayed hidden after typing (Safari engine), a slowly opening page took the focus out of a field, a window opened over the next page | Each has its own test that fails on the old code (V2-09 to V2-11) |
| New behaviour (`tests/e2e/v2.spec.ts`) | Tested with limitations: not on a real phone |

## Version 4.0.0, 28 December 2026 (cloud container, Chromium)

| Test | Result | Part |
|---|---|---|
| Unit tests: 279, branches of the rules 95.6% | Tested successfully | all |
| Every page of the map opens and shows its place | Tested with limitations: Chromium and an invented set of records | V4-6 |
| Today: one task in one place, kept suggestions, one-press logging, attention, own order, the strip | Tested with limitations: the same | V4-7 |
| The + in six areas | Tested with limitations: the same | V4-10 |
| Text contrast in both themes | Tested successfully | V4-11 |
| axe and sideways scroll on every screen, light and dark, phone and laptop | Tested with limitations: automatic checks find only part of the problems | V4-11 |
| Tests of 1.0 to 3.0 | 18 were changed because Today or the tabs changed on purpose; none was removed | all |
| Real iPhone, real Android phone | Not tested | all |

## Version 4.1.0, 28 December 2026 (cloud container, Chromium)

| Test | Result | Part |
|---|---|---|
| Unit tests: 281 | Tested successfully | all |
| Goals in deposits and funds, corrections, deleting with and without entries, undo, the bin, value between investments | Tested with limitations: Chromium and invented records | V4.1 |
| Edit and Delete on things, projects, books, paths, documents, trips and contacts | Tested with limitations: the same | V4.1 |
| All 218 browser tests, both themes | Tested with limitations: a stand-in for Google, no real phone | all |

## Version 4.2.0, 28 December 2026 (cloud container and GitHub)

| Test | Result | Part |
|---|---|---|
| Unit tests: 287 | Tested successfully | all |
| 230 browser tests, in Chromium and in WebKit on GitHub | Tested with limitations: a stand-in for Google, no real phone | all |
| 128 screens at 320, 339, 390, 768, 1280 and 1440 px, both themes; text at twice the size on a phone | Tested with limitations: Chromium | V4.2 |
| Tests of 1.0 to 4.1 | Many were changed because labels and places changed on purpose; none was removed | all |
| Real phones, the owner's own records, the update of an installed app to 4.2.0 | Not tested | all |

## Version 5.0.0, 29 December 2026 (cloud container and GitHub)

| Test | Result | Part |
|---|---|---|
| Unit tests: 311, 24 of them new: scene and boat, sentence, usual meal, averages, weekly facts, bill line, carried-over order, pictures, contrast over every scene | Tested successfully | 5.0 |
| 14 new browser tests of home: first view on a phone, logging and undo, offline, evening, first day, own photo with backup and restore, six widths in both themes, keyboard | Tested with limitations: a stand-in for Google, invented records | 5.0 |
| All browser tests, in Chromium and in WebKit on GitHub | Tested with limitations: the same | all |
| A real phone, a real photo from a camera, the owner's own records, the update of an installed app | Not tested | all |

Earlier tests changed for 5.0, only where home changed on purpose; none was removed:

- `additions`: none. `backup`: the backup line is in the sheet (T-FR-DAY-15). `body`: water is a tile (T-FR-BOD-05), "Add a habit" stands under Habits (T-FR-BOD-14).
- `day`: first day (T-FR-DAY-01), water tile (T-FR-DAY-12), "Your list is done." (T-FR-DAY-05), priorities, steps and the timeline on the whole plan (T-FR-DAY-03, 08, 11), snooze in the sheet (T-FR-DAY-15).
- `mind`: journal reached under Mind (T-FR-MND-05), prompts in the sheet (T-FR-PRF-01). `money`: safe to spend in the sentence (T-FR-MON-06, 04), bills as one line (T-FR-DAY-15). `views`: the letter in the sheet (T-FR-VIS-05), search starts from the tiles (T-FR-SYS-16).
- `v2`: strip on the page of a day (V2-01), evening (V2-06), figure in the sentence (V2-08). `v3`: V3-4.2, V3-6.6, V3-7.5, V3-13.1. `v4`: V4-7 (five tests) and S5. `refresh`: M2, M1 on home, T7. `speed`: the water button.
- Unit: the wording "Your list is done." in `day.test.ts`; `dayLine` went away in `refresh.test.ts`.

Two test helpers were made steadier during the release, after WebKit on GitHub stopped it twice; the app was not changed for either: V4-7 (the attention lines were counted before all rules had run) and the `press` helper of `v3` (it looked in the sheet for a button that a slow page had not shown yet).

## Version 5.1.0, 29 December 2026

Four new unit tests (every page of the map has a picture, every file exists and is safe) and two new browser tests (each page shows one, all files arrive, no sideways scroll; none on a running workout or over results). One earlier test changed on purpose: "5.0 what moved" expected banners on three pages only. A real phone: not tested.

## Version 5.2.0, 29 December 2026

Two new unit tests and three new browser tests: tiles on Body and Money log and undo, every button behind + has its drawing, six widths, large text and axe in both themes. The owner's screenshot shows home of 5.x on a real phone; nothing else was tested on one.

## Version 5.3.0, 29 December 2026 (cloud container and GitHub)

| Test | Result |
|---|---|
| 29 new unit tests: the 12 tests of the supplied reader and every example of the request, half-typed text, choices that stay with their row, own words, muscle counts and their edges, the rest after a long lock, the plan with its line of now | Tested successfully |
| 17 new browser tests in `day53.spec.ts`: the nine points of the request, own words, speaking, the first evening | Tested with limitations: a stand-in for Google and for the speech service, invented records |
| A real phone, a real microphone, vibration, a real workout, the owner's own records | Not tested |

Earlier tests changed for 5.3, only where the request changes the behaviour; none was removed:

- `home`: "Next" is "Today's plan" with "2:00 pm"; the evening has the tiles instead of "Your day" (5.0 1, 2, 3, 4, and the order). `day`: the same name, all of the day's tasks show (T-FR-DAY-03), the hours are at `?v=hours` (T-FR-DAY-11), home has a microphone of its own (T-FR-SYS-12).
- `v2` V2-06 and `v3` V3-13.1: "See your whole day". `v3` V3-4.2: the name of the plan. `v4` V4-7 and S5: one more part in the order. `refresh` M1: the shortfall is said once, in the sentence; the order test: the name.
- `body` T-FR-BOD-07: every exercise is on one page, numbers are pressed to be typed, last time is in the menu.
- Unit: `home.test.ts`, the sentence is the same at every hour and in whole rupees. `mind.test.ts`, two patterns of the reader may contain "should" and "must".

## Version 5.4.0, 29 December 2026 (cloud container and GitHub)

| Test | Result |
|---|---|
| New unit tests in `look.test.ts` and `contrast.test.ts`: the look at 03:59, 04:00, 17:59 and 18:00 with each choice; places for 0, 1, 6, 10 and 14 habits; free gaps, overlaps, an empty day, the evening; the new colours in both looks and the words over the picture | Tested successfully |
| 15 new browser tests in `look54.spec.ts`: home by day and in the evening, a late bill, no habits, offline; the mic with a stand-in, not allowed, not supported, the first time, five ways of closing; an expense in words; a habit on two devices; the look at 18:00 | Tested with limitations: a stand-in for Google and for the speech service, invented records |
| A real phone, a real microphone, the owner's own records | Not tested |

Earlier tests changed for 5.4, only where the request changes the behaviour; none was removed:

- All tests: a test that names a theme is an owner who chose "Same as the device", because the colours follow the day now. On the phone's home the + is the mic, so the tests open Add or find with its keys there.
- `day53`: the box is tested on a laptop, where it stays. "Today's plan" is "Next" and "Today's schedule"; the six rows and the line of now are gone with it. The tile of the workout is a card.
- `home`: the four tiles are Water, Sleep, Food, Spent; the habits have new cards and flowers; the picture has two times instead of four and no boat; late bills stand in "Needs attention now"; the switch is called Habit picture.
- `day`, `body`, `v2`, `v3`, `v4`, `refresh`, `money`, `speed`: the same names and places, nothing else.
- Unit: `muscles.test.ts`, the three tests of the replaced plan became those of the schedule; `home.test.ts`, the parts of home and what an older order becomes.

## Version 5.4.1, 29 December 2026 (cloud container and GitHub)

| Test | Result |
|---|---|
| New unit tests in `dials.test.ts` and `contrast.test.ts`: the month with income, without, overspent and with refunds; the jug below, at and above the target; hours to the arc and back; the scenes and their pictures; the new preferences; the colours of every scene in both looks | Tested successfully |
| 19 new browser tests in `look541.spec.ts`: the month and Where it went, budgets, three quick glasses, the moon by pointer, touch events, keyboard and buttons, bed and wake times, steps and mood, a scene on two devices, every scene by day and in the evening at six widths and with large text, the laptop | Tested with limitations: a stand-in for Google, invented records, a simulated finger |
| A real phone, the owner's own records | Not tested |

Earlier tests changed for 5.4.1, only where the request changes the behaviour; none was removed:

- `home`: Money, Body and Goals have the scene instead of a banner; water on Body is the jug. `day53`: the laptop has the row of cards instead of the tiles; the hours of sleep stand under the moon.
- `money`: the sums of the month are read from the card "so far" instead of the table.
- `day` T-FR-DAY-11 and the helper for the +: they wait for the title and for a closed form (a slow WebKit machine, nothing in the app).

## Version 5.4.2, 29 December 2026 (cloud container and GitHub)

| Test | Result |
|---|---|
| 13 new unit tests in `tree.test.ts`: the four that came with the drawing; waterings with undo, a finished tree and the grove; two devices, also through the real merge; the check before saving | Tested successfully |
| 9 new browser tests in `look542.spec.ts`: a whole minute of breathing, stopping, leaving in the middle, from home; the tree with ticks and undo, full blossom, the grove; two devices offline at the same time; the undo of another choice; hidden on home, offline; six widths, large text | Tested with limitations: a stand-in for Google, invented records |
| Keeping a real screen awake, a real phone, the owner's own records | Not tested |

One earlier test changed: in `home` the page Calm has the scene instead of a banner.

## Version 5.4.3, 29 December 2026 (cloud container and GitHub)

| Test | Result |
|---|---|
| 9 new unit tests in `day-reader.test.ts`: every row of the request's table, with their edges. All earlier tests of the reader pass unchanged | Tested successfully |
| 2 new browser tests in `look54.spec.ts`: everyday sentences in the mic panel, with the bill and the payments unchanged; parts of home switched off quickly | Tested with limitations: a stand-in for Google, invented records |
| Real speech on a real phone | Not tested |
