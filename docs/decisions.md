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
| B-45 | Version 3 (owner, 28 December 2026): asked for in "Jarvis 3.0", numbered V3-4.1 to V3-14.8 in `docs/v3/features.json` | Kept apart from the 121 requirements, reported beside them |
| B-46 | 14 new record types and new optional fields; nothing is migrated and the format number stays 1 | Version 2 can still read everything, so going back stays possible |
| B-47 | Chores are repeating tasks, packing lists are lists, tax, medical and travel papers are documents, home projects are projects | One place for each thing; nothing is counted or stored twice |
| B-48 | Attachments are copies of up to 200 KB in the database; larger files stay in Drive as links | Cloud Storage is ruled out by the owner's cost rule |
| B-49 | Rules are 30 fixed calculations with numbers the owner can change. There is no free rule builder | Asked for only if it can be reliable and understandable. Nothing stored is ever run as code |
| B-50 | What a rule notices is saved once, with the same ID on every device | Its history stays, and two devices never list it twice |
| B-51 | Assignments of chores are names only | One person uses Jarvis. Sharing would need another privacy model |
| B-52 | Things of value have the owner's own estimate and are not part of net worth | An estimate must not look like money. An investment is the way to count one |
| B-53 | A bill shows on Today 7 days before instead of 3 | Asked for in V3-4.5. The number can be changed under Insights, Rules |
| B-54 | A backup of single areas can only be added, never put in place of everything | It would otherwise delete the areas that are not in it |
| B-55 | Revision follows the published SM-2 idea with three factors the owner can change | Fixed and explainable |
| B-56 | Exchange rates are typed by the owner | No paid or outside service, and the rate that was really paid |
| B-57 | Version 4 (owner, 28 December 2026): full UI and UX redesign on top of 3.0. Rules in `docs/v4/DESIGN.md`, findings in `docs/v4/AUDIT.md` | Asked for. No record type, field, address or calculation of money changed, so the security rules are those of 3.0 |
| B-58 | Warm stone, charcoal and brick replace the steel background; steel stays for what is chosen or measured | Asked for in 4.0; one hue for all greys, as asked before |
| B-59 | Seven areas with sections instead of 14 places and rows of 15 tabs. All addresses stay | Nothing has to be remembered |
| B-60 | A task is shown once on Today: in Focus or in the plan | Two boxes for one task look like two tasks |
| B-61 | A repeating task that is due again today counts as today's | Ticking it closed the missed day instead |
| B-62 | The order of Today is kept in the settings record, inside the field 3.0 already added | No new security rules |
| B-63 | Every row that opens a form has a pencil, every record page has Edit and Delete (owner, 28 December 2026) | Editing was possible by pressing a row, but nothing said so |
| B-64 | Deleting a goal, loan, EMI, bill or investment asks once whether its money entries stay. Undo and the bin bring all of it back together | Balances must not change by surprise |
| B-65 | Money for a savings goal can stand in a fund, FD, RD or other asset. It is marked, not moved, and never more than the free value | Asked for. An investment that was there already is saved money, but not new saving of this period, so safe to spend does not rise |
| B-66 | Moving value between two investments is two linked entries that touch no account | Net worth stays, and both sides are changed or deleted together |
| B-67 | Cards can't be chosen for setting aside or investing | What is owed can't be saved |
| B-68 | Dark theme is steel again, light stays stone; All areas shows cells with a live fact (owner, 28 December 2026, with a picture of the old page) | Warm grey near black looked muddy, and loose words did not look like links |

## Known rare case

If a phone sends a tap, loses the answer, and the same tap is undone on another device before the first phone tries again, the tap may return once. It can be removed by hand.

## The interface refresh (branch `ui-refresh`)

`DESIGN.md` is the authority for the interface from here on. Older design notes in this file and under `docs/v2` to `docs/v4` stay as history. What changed and why is in `docs/ui-refresh.md`.

## Home with pictures (version 5.0.0)

- The scene is a file for each time of day, made from the template, and the boat a file of its own. So the content policy stays as strict as it was and nothing is drawn by script.
- After midnight the boat lies at the right bank until 04:00: the page still belongs to the evening.
- Meals are offered at the times the app already used to guess a meal: 04:00, 11:30, 16:00, 19:00.
- A workout number for the week comes from a habit about training. A goal that counts workouts counts to a total, not a week, so it gives none.
- An old choice about Today is read under the new names: Needs attention, Plan (now Next), Check-in (now Habits, and How was today?), At a glance (now the tiles and the top goal). It is written that way only when the owner changes something.

## Type your day, muscles, week list (version 5.3.0)

- **D-104 changes for the box on home only:** an hour without am or pm is guessed there and shown with a question mark and a dashed edge. One press switches it. The brain dump page still always asks.
- Money and health are not logged from the box. Such words stay a note, exactly as written.
- A choice on a row belongs to its words. When the text changes, rows with the same words keep their choices wherever they stand, and the one being typed keeps its own as long as it is recognisably the same.
- What was left out can be brought back while the box is open.
- Today's plan shows six rows. Late, chosen and just ticked ones are never left out, so with more than six of those it shows more.
- The boat was moved up a little for the box. The picture of the request hides it behind the box; its place shows the time of day, so it stays in view.
- "Best" stands beside an exercise when the record is more than the last set of last time, otherwise "Last".
- The sentence under the map names the four muscles with the most sets; the label of the drawing names all. Forearms are not named under "None logged", as in the approved picture.
- Only an own exercise can be without muscles, so only those are counted in "no muscles chosen".
- The rest is kept as its end time in the draft of the running workout. When it ended more than 3 seconds before the page was seen again there is no vibration.
- In the week list a day opens the present day view, with "Back to the week". `?v=hours` is the former week with its hours.

## Home, mic and evening colours (version 5.4.0)

- The sentence at the top follows the same rules as before (money first, then tasks). The pictures of the request show "Three habits to go"; that number stands in the bar just below.
- The order of the fixed parts of home can't be changed, they can be hidden. The saved order keeps the parts below them. Someone who had hidden the plan has Priorities and Today's schedule hidden.
- Medicines stand by themselves below, because the habits above have a fixed place now.
- "Bills and attention" is split: what can't wait stands above the habits as "Needs attention now", the rest below.
- The places in the picture go by the order in which habits were made, archived ones included. So a habit never changes its flower.
- In the evening the schedule leaves out appointments that are over and tasks that are done. A timed task that is still open stays.
- The switch Day and Evening changes the colours of the page too, as in the pictures, until home is left.
- With a look that was chosen as Light, home still shows lamps in the evening: the picture follows the clock, the colours follow the choice.
- On the phone's home the + is gone, as asked. Everything behind it is reached through Search, More, or the + of the next page.
- A cloud service that refuses the microphone shows one line. If speaking does not work at all, the button is left out on this device.

## Scenes, Money and Body in pictures (version 5.4.1)

- The mockups show no line under the name of the page. The line of Money ("₹2,000 due before 1 March") stands on a plate where the mockups have the squares for trying out scenes.
- On Body, Food and Movement keep their tiles above the jug, so a meal can be logged at once. Water and Sleep have the jug and the moon instead of tiles.
- The jug, the moon and the big ring are on Body; the tiles of home open it.
- With the river at home the boat is gone, as asked. It crosses on Money, Body and Mind, a little to the right so the plate does not hide it.
- Spending without a category was left out of the ring before. It is a part of its own now.
- The words of mood changed from "Very low" and "Very good" to "Awful" and "Great". The saved numbers are the same.
- The order for a category without a colour of its own is now orange, teal, amber, blue, green, rose, slate, violet, as in the request. A category that has a colour keeps its name for it; the shade is the new one.
- The jug and the steps never say what would be right. The line of the goal is the owner's number.

## Breathe and the tree (version 5.4.2)

- Both stand on one page, Calm, under Mind, and as two cards on home.
- **How two devices agree:** the settings are one field, where the later device wins. The tree is the exception (`src/data/merge.ts`, `mergeTree`): the earlier first day, the higher number of used waterings, the longer grove. Nothing else about syncing changed. The number of waterings is never saved; it is counted from the habit records.
- **Undo of a choice** in the settings puts back only that choice now. Before, it put back all choices of that moment, and could have taken growth away.
- A watering has its own Undo, as every save has. Undoing a habit never takes growth away.
- A habit that was used for a watering, undone and ticked again gives nothing new.
- What is left over when a tree is full waits for the next one.
- The first day is saved quietly when the tree is first shown, only after the settings of this account are on the device.

## Corrections to the reader (version 5.4.3)

- The nine sentences of the request (3.1) are tests in `day-reader.test.ts`. The reader still works with rules on the device only.
- Night uses the part "evening", because a task has only morning, afternoon and evening.
- "In the morning" said when the morning is over means tomorrow. "At 9 in the evening" leaves nothing to guess.
- A part counts only as a time: after a day, or in "in the evening", "this evening", "at night". "Morning walk" stays a name.
- "Paid ..." ticks only a task that is about paying, never one that shares a word ("paid Sam" does not tick "Call Sam"). With an amount it stays a note. No payment is recorded and no bill is marked.
- A joining word at an end goes, except the "on" of "turn the lights on".
- Hiding several parts of home quickly could lose one of them. Each change now starts from what is saved, not from what was on the screen.
