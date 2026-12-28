# Progress

**Now:** Parts 1, 3, 4 and 5 done. Part 2 waits for the owner. The owner agreed on 28 December 2026 to go on with Part 5 before the iPhone result. **Next action:** see the end of this page.

| Part | State |
|---|---|
| 1 Repository and safety net | Done, checked by the workflow |
| 2 Sign-in, rules, real-phone test | Test page published from `main`. Waiting for the owner's Part C and real-device results |
| 3 Data layer | Done: store, sync, versions, bin, undo, drafts, lock, migrations, technical list |
| 4 Design system and shell | Done: tokens, parts, charts, gallery (`#/gallery`, test builds only), navigation, keys, update bar, Settings |
| 5 Day and habits | Done: home, headline, planning, tasks, repeats, steps, backlog, lists, calendar, timeline, brain dump, mic, prompts, habits. Money, food, goal and medicine cards say what is missing until their parts are built. The brain dump sorts money lines as notes until Part 6 |
| 6 to 11 | Not started |

## Open defects

- **Set-up, waits for the owner:** Google refuses the browser sign-in window with `redirect_uri_mismatch`, because the OAuth client has no `https://<project>.firebaseapp.com/__/auth/handler` address. The owner adds it in Google Cloud. `tools/check-live.mjs` (workflow job "Live page") turns green when it is there.

## Next action

1. Read the owner's Part C results. If the installed iPhone app cannot sign in: stop and offer Safari without installing, or Firebase Hosting. Do not decide.
2. When rules are published: `node tools/rules-first.mjs --published`, commit.
3. Part 6 (money). Add pages in `src/app/screens.tsx`, quick log "Expense" in `src/areas/day/quick.tsx`, money facts and card in `src/areas/day/home.tsx`, bills in `src/areas/day/prompts.tsx` and the calendar, expenses in `src/areas/day/dump.tsx`. Record addresses are fixed in `src/areas/shared/names.ts`.

`main` stays on the sign-in test page until Part 11.
