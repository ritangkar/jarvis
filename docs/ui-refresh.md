# The interface refresh

Branch `ui-refresh`, from build ff71bfd (version 4.1.0). Presentation only: no change to the database format, the security rules, the sign-in, the sync or a calculation. The rules of the design are in [`DESIGN.md`](../DESIGN.md).

## What was found in the source first

1. **Cards and loans against Money.** Both figures were right. The balance of a card holds the whole EMI from the day of purchase; what is due leaves out the part that is not billed yet. The card now shows it: owed in all, less EMI not billed yet, due.
2. **Where money for a goal is kept.** Each line of a goal names its place, an account or an investment. The goal shows it: "Set aside: … in …".
3. **Unclear words.** Take copied a ready routine into the owner's (now Add). Move it, Spend it and Release are now in a menu with a line of explanation. Later on Today puts a line off. Changes is the edit history, Capabilities is what Jarvis can do, Handoff writes prompts for Claude and reads its reports.
4. **Mark paid can be undone whole**, so it needs no question first, except when the amount varies, a loan has interest to split or no account is known.
5. **Check-ins on Today and Body** write the same record of the day.
6. **Speech** uses the browser's own service. Its maker may receive the sound; Jarvis keeps only the text. The note now says so.
7. **The day strip** scrolled sideways on a phone. It now fits, has a mark for now and shows the bills due.
8. **Before:** twelve font sizes from .75 to 3.75 rem, about 28 different radii, spacing from 4 to 40 px. All in one place now.
- The stored order of Today: an order equal to the old default means nobody chose it, so the new one is shown. Any other stored order wins. Nothing is written until the owner moves something.

## Changes by number

| Group | State |
|---|---|
| G1 to G11 | Done. G11: own icons for the date; the time and choice fields keep the native picker and its icon |
| T1 to T13 | Done |
| C1 to C7 | Done |
| N1 to N8 | Done |
| L1 to L7 | Done |
| V1 to V6 | Done |
| M1 to M19 | Done. M12: the card and the billing detail stand on the page of the EMI |
| B1 to B17 | Done. B10: the row Movement opens the workouts, where "Start an empty workout" comes first |
| A1 to A9 | Done |
| S1 to S11 | Done |
| F1 to F4 | Done |

Not done: the side panel for a list with its details on a wide screen, which the document leaves open. A press opens the page of the record or its form, as before.

## Pages that were checked

Every page of `src/app/map.ts`, the pages of single records, Settings with its seven pages, Search, More and the tools of Jarvis, 83 addresses in all, at 320, 339, 390, 768, 1280 and 1440 px in both themes: nothing wider than the screen and no label cut off. At 320, 339, 390, 768 and 1280 px: no word and no amount broken across lines. At 200% text on a phone: nothing sticks out.
`tests/e2e/refresh.spec.ts` keeps the most important of these.
