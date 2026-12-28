# Progress

**Now:** Parts 1, 3 and 4 done. Part 2 waits for the owner. **Next action:** see the end of this page.

| Part | State |
|---|---|
| 1 Repository and safety net | Done, checked by the workflow |
| 2 Sign-in, rules, real-phone test | Test page published from `main`. Waiting for the owner's Part C and real-device results |
| 3 Data layer | Done: store, sync, versions, bin, undo, drafts, lock, migrations, technical list |
| 4 Design system and shell | Done: tokens, parts, charts, gallery (`#/gallery`, test builds only), navigation, keys, update bar, Settings |
| 5 to 11 | Not started |

## Open defects

None known.

## Next action

1. Read the owner's Part C results. If the installed iPhone app cannot sign in: stop and offer Safari without installing, or Firebase Hosting. Do not decide.
2. When rules are published: `node tools/rules-first.mjs --published`, commit.
3. Start Part 5 (day and habits). `src/app/screens.tsx` lists the pages; `src/areas/system/test-page.tsx` is the home page until Part 5 replaces it. Record addresses are fixed in `src/areas/shared/names.ts`.

`main` stays on the sign-in test page until Part 11.
