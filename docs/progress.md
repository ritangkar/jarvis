# Progress

**Now:** Parts 1 and 3 to 6 done. Part 2 waits for the owner. The owner agreed on 28 December 2026 to go on with Parts 5 and 6 before the iPhone result. **Next action:** see the end of this page.

| Part | State |
|---|---|
| 1 Repository and safety net | Done, checked by the workflow |
| 2 Sign-in, rules, real-phone test | Test page published from `main`. Waiting for the owner's Part C and real-device results |
| 3 Data layer | Done: store, sync, versions, bin, undo, drafts, lock, migrations, technical list |
| 4 Design system and shell | Done: tokens, parts, charts, gallery (`#/gallery`, test builds only), navigation, keys, update bar, Settings |
| 5 Day and habits | Done: home, headline, planning, tasks, repeats, steps, backlog, lists, calendar, timeline, brain dump, mic, prompts, habits. Food, goal and medicine cards say what is missing until their parts are built |
| 6 Money | Done: accounts, one-line expense, income periods, transfers, refunds, categories, safe to spend with its sum, bills, budgets, savings goals, cards, loans, EMIs, net worth, weekly check, prompts, calendar |
| 7 to 11 | Not started |

## Open defects

- **Set-up, waits for the owner:** Google refuses the browser sign-in window with `redirect_uri_mismatch`, because the OAuth client has no `https://<project>.firebaseapp.com/__/auth/handler` address. The owner adds it in Google Cloud. `tools/check-live.mjs` (workflow job "Live page") turns green when it is there.

## Next action

1. Read the owner's Part C results. If the installed iPhone app cannot sign in: stop and offer Safari without installing, or Firebase Hosting. Do not decide.
2. When rules are published: `node tools/rules-first.mjs --published`, commit.
3. Part 7 (body). Add `body` in `src/app/screens.tsx`, quick log "Meal" in `src/areas/day/quick.tsx`, the food and water card in `src/areas/day/home.tsx`, prompts in `src/areas/day/prompts.tsx`. Foods come from the owner's `health-tracker` repository. Money sums live only in `src/rules/book.ts` and `src/rules/money.ts`.

`main` stays on the sign-in test page until Part 11.
