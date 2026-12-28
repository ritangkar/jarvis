# Jarvis v2 design rules

**Point of view:** quiet, one dark colour on steel, and one thing only Jarvis has: **the day strip**. It draws a day from 5 am to midnight from the owner's own records. Tall bars are plans, thinner and lower ones are spending, meals and water, grey is still to come, brick is now. It is on Today, in Month, on the evening card, in the icon and in the opening. Only what has a time is drawn; nothing is guessed.

## Tokens (`src/design/tokens.css`)

Colour 16, steel and brick, chosen by the owner on 28 December 2026.

| Role | Light | Dark |
|---|---|---|
| Background | `#D6E0E3` | `#0E1518` |
| Card | `#F8FBFB` | `#1A2327` |
| Sunk (fields) | `#E5EDEE` | `#263136` |
| Text, bars, buttons | `#152A32` | `#E9F0F1` |
| Quiet text | `#475359` | `#A1ADB0` |
| Brick: now, and nothing else | `#983625` | `#F3947E` |

Every grey has the same hue. All text reaches 4.5:1 (`tests/unit/contrast.test.ts`).

- **Type:** Instrument Sans from 20 px up, the phone's own font below. Tabular numbers. Headlines balanced.
- **Card:** one style, continuous corners, no border, no shadow. Only floating things have a shadow, in the text colour.
- **Space:** 16 px at the sides, 24 px above and 8 px below every section title. No lines between rows.
- **Icons:** one set (Lucide), one stroke.
- **Motion:** one curve, three speeds (160, 240, 420 ms). It explains a change or it is not there. Only transform and opacity move. A closed sheet or message leaves as a picture that can't be pressed, so nothing waits for it.

## Screens

- One job and one large figure on each page, with a sentence that says what it means.
- Labels of one or two words. Long names wrap. Nothing scrolls sideways.
- Dates and times as people say them: "Friday", "in 2 days", "2:30 pm".
- Urgency in words ("₹150 over"), never by colour alone.
- Empty, error and finished states are designed, not left over.
- Navigation: Today, Money, Body, More, and one + for adding or finding. On a laptop a sidebar with key hints and Cmd or Ctrl K.
- Settings in short groups.

## Behaviour

- **Opening:** once a day, under a second, a tap skips it. The app is ready behind it. Off with Reduce Motion.
- A change shows at once and syncs later; Undo in a toast. Each change has its own ID, so a repeat is never saved twice (exists).
- What is on the device shows first, then it refreshes. The next pages load ahead (exists).
- Sheets follow the finger and can be swiped away. Asks first when something typed would be lost.
- Page changes use view transitions where the browser has them. Every animation can be interrupted, and moves only transform and opacity.
- Controls sit above the keyboard. Pages use `svh`, so they don't jump. Safe areas on every edge.
- Every control has a pressed state, a visible focus ring and at least 44 px to hit. Button text never wraps.
- Fades use eased steps to the same colour at `/ 0`, never behind text. Overlapping things fade as one group.
- Meta tags and a preview image. Status bar in the page colour.

## Where each movement is used

Number rolls: safe to spend and the four figures. Text and icon swaps: buttons, + turning into ×. Tick: draws itself. Bars burst: a day with every task done. Tilt: the evening card, with a mouse. Pile of cards: reminders beyond the first. Shake: a field with an error. Dissolve: clearing the add box. Shimmer: loading shapes and "syncing" only. Morph: the More menu. Like: favourite foods. Arrow nudge: links. Word by word: the opening.

## Added in version 3

The rules above did not change. New screens use the same tokens, cards, sheets and forms.

- **Life** holds household, travel, people and the timeline; **Learning** and **Insights** stand beside the areas. On the phone they are under More; the dock keeps its four places.
- Today got one new line, "What should I focus on?". Its parts can be hidden in Settings.
- `Facts` (a name and its value) replaces long sentences on detail pages. Board and timeline of a project use the bars of the day strip; brick still means "now".
- "Choose several" is one sheet for every list that has it.

## Not used, and why

- **Avatars that spread on hover:** Jarvis has one person and no faces.

- **One-time code autofill:** sign-in is by Google, there is no code to type.
- **Photos and blurred placeholders:** only where the owner adds pictures (vision board). No stock photos and no invented people.
- **Notifications and widgets:** the owner ruled out notifications, and a web app can't put widgets on an iPhone.

## References

unslop by Damir Sokolovsky (CC BY 4.0), apple-design-skill by dickwu, awesome-design-md by VoltAgent (MIT), Astryx by Meta (MIT) for token names, motion speeds and how palettes, messages and sheets behave (it needs React, Jarvis is built on Preact), Motion and Anime.js for ideas about movement. No code, artwork or branding from them is used.
