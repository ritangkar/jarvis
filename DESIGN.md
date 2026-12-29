# Jarvis design system

This file is the authority for how Jarvis looks and behaves. Where an older note in `docs/` says something else, this file wins.
The values live in `src/design/tokens.css`, the components in `src/design/ui.tsx`, the styles in `src/design/base.css`.

**Character:** quiet, structured, warm, exact. Mostly neutral. One accent, used only for action.

## Colour

Defined once, by role. No component names a colour of its own. The exceptions are print (black on white) and the app icon and preview picture, which are files.

| Role | Variable | Light | Evening |
|---|---|---|---|
| page | `--bg` | #F2F0EA | #141A2E |
| card | `--card` | #FFFEFC | #232B47 |
| stone: neutral buttons, the open tab | `--fill` | #E3E0D8 | #39425F |
| track of a segment or bar | `--track` | #E3E0D8 | #39425F |
| field fill | `--sunk` | #F3F2EE | #1B2239 |
| lifted part of a segment | `--thumb` | #FFFEFC | #59648C |
| accent, with its text | `--btn` `--btn-ink` | #A34E39, #FFFFFF | #E08A70, #141A2E |
| accent pressed | `--btn-press` | #8C3A25 | #EB9D86 |
| text | `--ink` | #252827 | #F6F3EC |
| second text | `--sec` `--muted` | #5F615C | #BDC1D4 |
| placeholder | `--ph` | #686A65 | #BDC1D4 |
| line, decoration only | `--line` | #D3D0C8 | #39425F |
| edge of a field or tick box | `--control` | #7A766D | #8E95B0 |
| data | `--accent` | #2B414C | #A3BCCB |
| chosen, ticked, today, now | `--pick` `--now` | #252827 | #F6F3EC |
| danger | `--over` | #8A1D34 | #F7A1AB |
| success | `--ok` | #3F6B4F | #93CDA6 |
| warning | `--warn` | #80570F | #EBC06B |

- **Brick is only for action.** Never for text on stone (4.30:1), never for data or danger.
- **Steel is for trend lines and plain bars.** Switches, ticks and today are graphite.
- Danger, success and warning always come with a word or an icon.
- **Categories may have colour (5.4.1).** `--c-*` in this order: orange, teal, amber, blue, green, rose, slate, violet. Light #C4553C #0A9488 #B9820A #4F60B8 #6A9A2F #B24A7E #2B8FC4 #7F4A99, evening #D86A53 #17A08F #BF8A18 #6C7DD6 #7AA83F #C96495 #45A9E0 #9660B4. Both orders were tested for colour blindness by the owner's design. A category keeps its colour in every month and scene, and on its budget bar. Parts have gaps, and their names and amounts are always written beside them.
- Gradients: the page-colour fade behind the bottom bar, the sky of a picture, and the sky behind Today's schedule.
- `tests/unit/contrast.test.ts` holds text to 4.5:1 and edges and marks to 3:1 in both themes.

**The day decides (5.4):** light until 18:00, evening colours until 04:00, unless the owner chose the device, light or dark (Settings, Look). `src/rules/look.ts` holds the rule. The look never changes under an open sheet or a field that is being typed in; it waits for the next page.

| New in 5.4 | Variable | Light | Evening |
|---|---|---|---|
| mic and + in the bar | `--mic` | #A34E39 | #A34E39 |
| ring of the habits, chosen half of the day | `--lead` | #D9791F | #FFB23E |
| a habit that is done, by its flower | `--h-0` to `--h-5` | #F8DFC0 #F6CFC6 #CBE3DC #F4E6B8 #F3D3DF #FAD9B8 | #5E4526 #633633 #25534E #584B20 #5A364A #5D4024 |
| sky behind the schedule | `--sky-a` `--sky-b` | #F6DDC8, #C5DDE4 | #4A3B66, #26325A |

## Scenes

One for the whole app, chosen in Settings, Look, saved in `settings.prefs.scene`, with a copy on the device for the first moment. River is the default.

| Scene | `--deep` | `--deep-2` | Page by day | `--glow` (ring) |
|---|---|---|---|---|
| River | #1D4644 | #2A5A57 | #F2F0EA | #A8DAD0 |
| Gulmohar | #5A2A28 | #713A35 | #F6EEE3 | #F3B79A |
| Lotus pond | #46304F | #5B4165 | #F5EEEC | #EFB3C2 |
| Monsoon | #1F3A4D | #2E4E63 | #EEF1EE | #A9CFE2 |

- The picture (`src/areas/shared/scenery.tsx`, drawn by `node tools/scenes.mjs`) stands behind the top of Money, Body and Mind and fades into the page. Home keeps its habit picture. Lists, forms, records and medical pages stay plain.
- Each scene has a day and an evening. The river also has a morning (04:00 to 11:00) and a sunset (17:00 to 18:00), and its boat, which goes to the right during the day.
- Words never stand on the picture without a plate, except the name of the page on the sky.
- **Deep cards** (`.deep`): heading #F0CF8E, text #FFFEFC, the ring in `--glow` on `--deep-2`. At most two on one screen. The sidebar of the laptop is deep too. Brick stays for the one main action.

## Type

- Instrument Sans for page titles, section headings and large figures. The system font for everything else. No other font is loaded.
- Instrument Sans has tabular figures (measured: every digit the same width), so sums and large figures use them.
- One scale: page title 28 to 32 px, large figure 40, section heading 18, body 16, label 15, small 14. The bottom bar, key hints, month marks and, below 360 px, the words under a five-step scale are 12.
- Sentence case. Natural dates: "Tue 29 Dec". Indian grouping: ₹3,00,000. An amount never wraps.
- Large figures are whole rupees: what is left is rounded down, what is missing is rounded up. In a column, if one amount has paise, all show two decimals (`rupeeColumn`).

## Space, shape, size

- 4 px base. Page edge 16 on a phone. Card padding 16. 32 between sections, 12 from a heading to its card.
- One card style. No card inside a card. Radii: card 20, control 12, small 10. A part inside another takes the outer radius less the padding.
- Everything that can be pressed is at least 44 by 44 px.
- Icons: Lucide, one stroke, plain graphite, one meaning each.

## Components

| Component | Rule |
|---|---|
| `Headline` | Optional back link, title, one summary line, up to two actions |
| `NavRow` | Icon, title, status, arrow. For places |
| `RecordRow`, `Item` | Optional check, name, one line of detail, amount at the right. Pressing the row opens it |
| `BillRow`, `BillGroups` | The one way a bill is shown: Today, the sheet of what needs attention, Calendar, Money and Household share it and its source, `duesUntil` |
| `Group`, `ShowMore` | Heading, total, rows, "Show N more" as the last row |
| `Segmented`, `SegNav` | Two to four choices. Labels that do not fit go to two columns, then to one. Never a break inside a word |
| `Period` | Arrow, period, arrow. The only way to change a period |
| `Button` | Primary, neutral, quiet, danger |
| `Field` family | Label above, "optional" where it applies, error below. Nothing says "needed" |
| `Menu` | What is used now and then, with a line of explanation where the word alone is not enough |
| `Sheet` | Title, close, scrolling body, fixed action |
| `Feel` | Mood and energy: five equal buttons, Low and High at the ends |
| `Empty` | One line and at most one action |
| `ProgressBar` | Visible track, steel, the value in text beside it |
| `AddHere` | What a page adds: first in the sheet behind Add, and on the page itself only while the page is empty |

**One accent on a screen.** It is the round + on a phone and Add in the sidebar. What a page offers is neutral. A sheet has its own accent action, and so does the full-width button that saves a form on a page (check-in, journal, brain dump, review).

## The way around

- `src/app/map.ts` is the one list of pages. The bar, the sidebar, More, the back links and the search all come from it.
- Money, Body, Work and Life use their overview as an index. Their pages have a back link, a title and one segment of up to three views. There is no "More" tab.
- Tools of a page (Categories, Import, Targets) sit in the menu of its header. Jarvis's own pages (Settings, Backup, Bin, Edit history, Data quality, System, What Jarvis can do, Export for Claude) stand under Jarvis on More.
- Below 1024 px: bottom bar, content up to 720 px. From 1024: sidebar of 240 px, content up to 1120 px. This follows the width of the window, never the "This device is a" setting.

- **The bottom bar:** Today, Money, one round brick button, Body, More. On home the button is the mic, on every other page the +. It never moves. Search and Settings stand at the top of home.

## The mic panel

Grows out of the button as a circle (460 ms) while the page behind darkens, and closes the same way. It listens as soon as it is open, shows words while they are spoken, and stops at typing, closing, another page or the background. The button stands in the same place and becomes Stop, with two soft rings. Nothing is saved before Add; the text stays as a draft. On a laptop the one-line box stays.

## One signature for each area

Today: the river, with a flower or a lamp for each habit. Money: the statement, then the ring of the month. Body: the jug and the moon. Habits: the short tick. Mind: the wide, calm journal page. Work: progress per project. Everything else stays quiet.

## Home

Home answers "what now, and how has it been" and logs the everyday things without another page. Fixed order: habit picture and sentence, the bar over its edge, four tiles, a workout when there is something to say, what can't wait (late bills, sync problems, a shortfall), Habits, Priorities or Next, Today's schedule. Below these, in the owner's own order: Bills and attention, Medicines and supplements, Eaten today or Dinner, How was today?, Tomorrow, Next 7 days, Last 7 days, Changed this week.

- **Habit picture:** 330 px, drawn in the page (`src/areas/day/picture.tsx`) so each habit can open by itself. Every habit has one place, by the order in which they were made; after ten they share by turn. By day a bud that opens, from 18:00 to 04:00 a lamp that lights. Nothing loops. On a laptop it goes across the top.
- **The bar** says "3 of 6 in bloom" or "5 of 6 lamps lit". Its switch is for looking only: the clock decides again when the page is left.
- **Four tiles:** Water, Sleep, Food, Spent. The name opens the page, the round button logs. A glass fills with the share, Food and Spent have a ring.
- **Habit cards:** two columns, a round tick, the streak with a flame, the name, one word of state, the flower or lamp. Done has its colour. A press ticks, holding or the small menu opens. An own photo or chosen picture stands instead of the flower.
- **Priorities:** up to five, the next one dark, done ones struck through. Without any the next open tasks stand there as "Next".
- **Today's schedule:** what has a time. Dashed is free, from 30 minutes; a press adds something then. In the evening what is over leaves, and the first thing of tomorrow comes.
- **The small bar at the top** comes when the picture has gone, on the phone only.
- **The box** ("What's on your mind?") stands on the laptop. Open it shows a row for each thing with chips: a dashed chip with a question mark is a guess, a solid one is settled. Its one dark button says how many things it adds.
- **Figures** in tiles stay on one line and get smaller before they would wrap.
- **Cards of home** have their heading inside (`.hcard`, `.hhead`). Everywhere else the heading stands above the card.
- A bill that is not due yet is one line. A bill due today or late is a row that can be marked paid.
- **Last 7 days** may use one colour a row (`--w-*`), today in the strong one. A day without a log is a gap. This is the only place with a colour for each kind.
- The day strip stands on the page of a single day, Further ahead on Insights, the whole plan behind Whole plan.

**On a laptop** the picture goes across the top, then the box, a row with the schedule, water, sleep and steps, a row with the month and Where it went, then two columns: what needs attention, priorities and the owner's parts at the left, habits and the days at the right.

## Money and Body in pictures

- **The month:** a ring of what is left of its income. More spent than came in: the ring is empty and words say how much. No income: only what was spent, no ring.
- **Where it went:** the first press on a part shows its amount in the middle, the second opens the list with it. "No category" is a part of its own, so the ring and the month always agree.
- **The jug** holds the owner's target, or 2.5 L. "Pour a glass" adds one at once; the glass tips, the stream falls, the level rises, 1.7 s. A press during it counts too. Above the target it stays full and the figure goes on. No word about what is healthy.
- **The moon** goes on an arc from 0 to 12 hours in quarters. Only the moon itself takes the finger, so the page scrolls everywhere else. It saves when let go, with Undo. Not logged: it stands pale at the usual hours. Times of bed and waking are shown, and asked about before hours replace them. A night without a log is a dashed line.
- **Steps:** a ring and a dashed line only with a goal of the owner's own.
- **Mood:** five faces, each with its word: Awful, Low, Okay, Good, Great.

## Breathe and the tree

- **Breathe** (Mind, Calm, and a card on home): in for 4 seconds, out for 6, for 1, 3, 5 or 10 minutes. The flower opens to 1.28 and closes to 0.74. With reduced motion it only fades, and the words lead. The time comes from the clock. The screen stays on where the browser allows it. Nothing is saved. No claims about health.
- **The tree** (`src/rules/blossom.ts`): the same tree every time, only its growth changes. One finished habit is one watering. 60 are full blossom, then it goes to the grove. It never wilts, shrinks or complains, and it is not a score: no points, no streaks, no levels.
- Petals fall only from a tree in full blossom, only while it is in sight, and not with reduced motion.

## Pictures

On home, for habits, for meals, and one banner under the heading of every page (asked for by the owner, version 5.1.0). Rows, forms and sheets stay plain.

- **Banners:** 132 px on the first page of an area, 104 px on the pages below it. What stands on the shelf belongs to that page. `src/app/pictures.ts` says which page has which; a record has the one of its list. `node tools/banners.mjs` draws them, and each goes on to both sides, so a wide screen shows more of the room and never a cut picture.
- **Picture tiles** (`PicTile`, `Doors`): the tiles of home also stand on Body (the day), Money (its sections) and Life (its places). A press opens, the button logs. **Small drawings** (`Thing`, 40 px on `--thing`) stand on the buttons behind +, on More, and beside routines; plates stand beside the meals of a day. The words are always there too. Settings, forms and rows of records keep line icons.
- **No banner** on a running workout, on Erase, over search results and in print. A trip with its own cover shows that instead.

- Flat shapes, no outlines, no people or faces, no text, three or four main shapes, the colours of the supplied files, one plain surface at the bottom. Never photos, characters or artwork of other apps.
- They are files under `public/art/`, never part of the scripts, with fixed sizes so nothing jumps. The river is made by `node tools/art.mjs`, the banners by `node tools/banners.mjs`.
- They are decoration: empty `alt`, except the scene, which says what it shows. What they mean is always also said in words: a habit that is done has a tick, its words and its pressed state.
- Not done is grey and faded, done is in full colour. In the dark theme pictures stand at 85% brightness.
- A habit takes the picture that fits its name, another one the owner chose, or a small copy of their own photo.

## Workout

- One page, one card for each exercise, one row for each set: number, weight between − and +, repetitions, tick. A press on a number opens it for typing. What is rare is in the menu of the exercise.
- **Muscle map:** `--m-0` for none and three shades, light to strong in the light theme, dark to bright in the dark one. The key and one sentence always stand under it. The sentence counts. It never says what a muscle needs.
- **Rest:** a dark bar above the bottom bar. It has its own place at the end of the page, so nothing stays hidden behind it.

## Week as a list

From 1024 px. Seven columns, today tinted (`--today`), cards with tick, words and time. Below 62rem of width the words stand under the tick. The menu of a card shows on hover and with the keyboard, and does what dragging does.

## Motion

CSS only, transform and opacity. 150 ms for an answer to a press, 240 ms for what enters, 460 ms for the mic panel (`clip-path`), 700 ms for a flower that opens or a tree that grows, 1.7 s for a glass that is poured, 4 and 6 s for breathing, ease-out. With reduced motion the state changes without movement. No confetti, tilt, shimmer or counting numbers.

## Words

- Plain and calm. Verb and noun on buttons: "Add task", "Sort into tasks".
- Each fact once on a screen.
- "Not logged" for tracking, "Nothing planned" for time, "Nothing recorded" for money. None of them is 0, and none is "paid".
- "Paid" is said only of a recorded payment.
- A shortfall is labelled "Short before 1 March". The words "Safe to spend" stand only over zero or more.
- Forecasts and monthly needs say that they are estimates.
- Safety, privacy and estimate notices keep their full meaning, beside what they are about.

## Deliberate exceptions

- Rows of Today's plan have a small menu that the picture of home does not show, so a task can be moved or opened without another page.
- Between 1024 and 1279 px the four tiles stand across both columns; in one column they would be too narrow for their buttons.
- Every row that can be pressed ends with an arrow, also when it opens a form. The approved text names the arrow for navigation rows only; without it, people did not find that entries can be edited.
- The short opening picture, once a day, stays. It can be switched off with the system's reduced motion.
- A press on "Mark paid" records the payment at once and offers Undo. It asks first when the amount varies, when a loan has interest to split, or when no account is known.
- On the narrow agenda of the week the amount of a bill stands under its name, so that long names are not broken.
