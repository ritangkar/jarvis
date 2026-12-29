# Jarvis design system

This file is the authority for how Jarvis looks and behaves. Where an older note in `docs/` says something else, this file wins.
The values live in `src/design/tokens.css`, the components in `src/design/ui.tsx`, the styles in `src/design/base.css`.

**Character:** quiet, structured, warm, exact. Mostly neutral. One accent, used only for action.

## Colour

Defined once, by role. No component names a colour of its own. The exceptions are print (black on white) and the app icon and preview picture, which are files.

| Role | Variable | Light | Dark |
|---|---|---|---|
| page | `--bg` | #F2F0EA | #171A1B |
| card | `--card` | #FFFEFC | #252A2B |
| stone: neutral buttons, the open tab | `--fill` | #E3E0D8 | #393E3E |
| track of a segment or bar | `--track` | #E3E0D8 | #1E2223 |
| field fill | `--sunk` | #F3F2EE | #1E2223 |
| lifted part of a segment | `--thumb` | #FFFEFC | #393E3E |
| accent, with its text | `--btn` `--btn-ink` | #A34E39, #FFFFFF | #D17A61, #171A1B |
| accent pressed | `--btn-press` | #8C3A25 | #E08D75 |
| text | `--ink` | #252827 | #F2F0EA |
| second text | `--sec` `--muted` | #5F615C | #B2B3AD |
| placeholder | `--ph` | #686A65 | #B2B3AD |
| line, decoration only | `--line` | #D3D0C8 | #393E3E |
| edge of a field or tick box | `--control` | #7A766D | #858C89 |
| data | `--accent` | #2B414C | #8FA9B5 |
| chosen, ticked, today, now | `--pick` `--now` | #252827 | #F2F0EA |
| danger | `--over` | #8A1D34 | #F08A95 |
| success | `--ok` | #3F6B4F | #8FBF9F |
| warning | `--warn` | #80570F | #DDB465 |

- **Brick is only for action.** Never for text on stone (4.30:1), never for data or danger.
- **Steel is only for data:** bars, charts, trend lines. Switches, ticks and today are graphite.
- Danger, success and warning always come with a word or an icon.
- The parts of a chart (`--c-*`) are steel and stone, told apart by lightness and by their names beside them.
- The only gradient is the page-colour fade behind the bottom bar.
- `tests/unit/contrast.test.ts` holds text to 4.5:1 and edges and marks to 3:1 in both themes.

The dark values are those of the approved table. None had to change after checking them on the screens.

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

## One signature for each area

Today: the river, with the boat that crosses it in a day. Money: the statement. Body: daily progress. Habits: the short tick. Mind: the wide, calm journal page. Work: progress per project. Everything else stays quiet.

## Home

Home answers "what now, and how has it been" and logs the everyday things without another page. Order: scene and sentence, the box, four tiles, Today's plan, the next seven days, bills and attention, then by day Habits, Eaten today, Last 7 days, Changed this week, and from 18:00 to 04:00 "See your whole day" under the tiles, Still open, Dinner, How was today?, Tomorrow, Last 7 days.

- **Scene:** 330 px, edge to edge below 440 px; from there a rounded picture of 240 px. Morning from 04:00, day from 11:00, evening from 17:00, night from 21:00. The boat goes from left to right between 06:00 and 22:00, placed once a minute at most. Nothing loops. The dark theme has only the evening and the night.
- Words on the sky are never lower than 136 px above the cards, so they stay clear of the boat; a long sentence makes the scene taller.
- **The box** ("What's on your mind?") overlaps the river. The boat lies just above it. Closed it is one line. Open it shows a row for each thing with chips: a dashed chip with a question mark is a guess, a solid one is settled. Its one dark button says how many things it adds. Nothing is saved before that, and "Added 5 things. Undo" stands in the box itself.
- **Today's plan:** the time at the right, always with minutes. The line of now, in brick, stands between what is past and what is to come: with the button for adding, it is the only brick on the page. Six rows; the rest is "3 more".
- **Figures** in tiles stay on one line and get smaller before they would wrap.
- **Tiles:** a press opens the page, the button logs. Water fills from below with its share of the target.
- **Cards of home** have their heading inside (`.hcard`, `.hhead`). Everywhere else the heading stands above the card.
- A bill that is not due yet is one line. A bill due today or late is a row that can be marked paid.
- **Last 7 days** may use one colour a row (`--w-*`), today in the strong one. A day without a log is a gap. This is the only place with a colour for each kind.
- The day strip stands on the page of a single day, Further ahead on Insights, the whole plan behind Today's plan.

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

CSS only, transform and opacity. 150 ms for an answer to a press, 240 ms for what enters, ease-out. With reduced motion the state changes without movement. No confetti, tilt, shimmer or counting numbers.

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
