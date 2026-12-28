# Decisions made while building

Handoff `JRV-A1-20261228-001`, package `JRV-A2-20261228-001`. Decisions from the package are not repeated here.

| No. | Decision | Why |
|---|---|---|
| B-01 | Work on `build`; `main` gets only the sign-in test page and the release | Asked for; `main` publishes |
| B-02 | No `@preact/preset-vite` | Its dependencies had known weaknesses, and Vite can do the same job |
| B-03 | `glob` and `minimatch` are replaced by newer versions (`overrides`) | Same reason. `npm audit` reports nothing |
| B-04 | Plain CSS with short class names, not CSS modules | One small shared style file, 6.5 KB |
| B-05 | All records of an opened type stay in memory, not only recent ones | One person's records are few. Simpler, and totals are always complete |
| B-06 | Whole-paise checks also on bill amounts, savings targets and loan amounts | Stricter than the package's rules file; same result for correct data |
| B-07 | Old versions can't be deleted within a year, also by the owner | Follows from the rules file. "Delete everything" is the exception |
| B-08 | ₹ is drawn in the device's own font | Instrument Sans has no ₹ |
| B-09 | Charts never rely on colour | The category colours are not all distinguishable for colour-blind people (teal and slate look grey, some neighbours are close). So every part has a label and a gap, and every chart has a table |
| B-10 | Undo takes back only its own change | A second glass of water added in between is kept |
| B-11 | After sign-out or a lock, the page starts again | Nothing private stays in memory |
| B-12 | One screen covers "finish set-up" and "belongs to someone else" | The database refuses both in the same way, so the app can't tell them apart |
| B-13 | A repeating task may hold 4,000 marks (done, moved), other lists 200 | A daily task would otherwise stop working after 200 days |
| B-14 | "Later" on one repeat makes an undated copy and skips that one | A single occurrence can't live in the backlog |
| B-15 | Morning planning waits for the first sync and never opens over something being typed | The day may already be planned on another device |
| B-16 | Default categories have fixed IDs and become records only when changed | Two new devices can't create them twice, and a new device can't overwrite a renamed one |
| B-17 | "Mark paid" always gives the same bill and day the same ID | Two devices make one expense. The package suggested a "possible duplicate" prompt, which is no longer needed for this case. A rent typed by hand as well is still a second expense |
| B-18 | An entry dated before an account's opening day does not move that account | It is already inside the opening balance |
| B-19 | Paying a bill that was not kept back (due after income, or on a card) counts as today's spending | Follows the tested rule; the form says so |
| B-20 | "Not needed this time" passes over an old due date | Otherwise an unneeded bill would stay overdue for ever |
| B-21 | Deleting a category with more than 100 entries saves them one by one, not as one group | The cloud takes at most 100 at once. On the device it is still all or nothing |
| B-22 | A workout in progress stays on its device until it is finished | It changes with every tap; the finished session syncs once |
| B-23 | A food value that is partly unknown in a recipe is logged as unknown | "At least" can't be added up honestly |
| B-24 | A year of trends is drawn as weekly averages | 365 bars are not readable on a phone |
| B-25 | A note's link to a goal, project, person or visit is an ordinary https link to this app | The note format has no other link field, and exports stay readable |
| B-26 | Capability statuses in the app come from tests that name the requirement; "deployed" is written only by the publishing build | No status is typed by hand |
| B-27 | Career months from the portfolio become the first and last day of the month | The portfolio gives no days; the preview says so. Achievements need a day from the user |
| B-28 | The request box carries its text to the prompt form in memory | Words typed there never appear in an address |
| B-29 | The weekly letter is written on the first look after Monday and saved at once | "Never changes later" needs a fixed moment. A week without any entry gets no letter |
| B-30 | One vision board a year | Its address stays the same on all devices |
| B-31 | In the balance wheel today counts for a habit only once it is ticked | Otherwise every morning would lower the figure |
| B-32 | Sets of records are numbered (`main`, `s1`, `s2`) | A restore or "Delete everything" finds every set without a list, also after a break |
| B-33 | A device that has synced before never begins a new store when the cloud is empty | It would otherwise bring back what was deleted on another device. It shows the last copy and asks |
| B-34 | Deleting everything needs a Google sign-in from the same run of the app, not older than 10 minutes | Someone holding an unlocked phone can't do it |
| B-35 | Added by the owner on 28 December 2026 after 1.0.0: ADD-01 meal again, ADD-02 one-press expenses, ADD-03 lent and borrowed, ADD-04 forecast, ADD-05 statement file | Outside the 121 requirements, so they have their own IDs and are listed separately in the report |
| B-36 | Lent money is an asset of kind `lent`, borrowed money a debt of kind `borrowed` | The published security rules accept both, and neither counts as spending or income |
| B-37 | An imported line has an ID made from account, day, amount and text | Importing the same file twice, or on two devices, adds nothing twice |
| B-38 | Account numbers, references and UPI addresses are cut from imported text; the file is not kept | Jarvis does not need them |
| B-39 | The forecast counts bills, loans and card dues; usual spending only when chosen | A guess must not look like a fact |
| B-40 | Version 2: new look and structure, colour 16, no character, no Iron Man look (owner, 28 December 2026) | Rules in `docs/v2/DESIGN.md` replace the package's design document |
| B-41 | The four quick-log buttons moved into one + ("Add or find"). Water keeps one press on Today | Fewer choices on every screen |
| B-42 | A glass of water keeps its minute inside its own key (`w0790t…`) | The strip can place it without a new field, so the security rules stay as published |
| B-43 | Times are shown as "2:30 pm"; they are stored as before | The owner asked for dates and times as people say them |
| B-44 | One reminder shows, the rest wait in a pile under it | Fewer choices on every screen |

## Known rare case

If a phone sends a tap, loses the answer, and the same tap is undone on another device before the first phone tries again, the tap may return once. It can be removed by hand.
