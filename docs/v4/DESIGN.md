# Jarvis 4 design rules

Replaces the colours, the navigation and the Today screen of `docs/v2/DESIGN.md`. **Everything else in that document still holds**, because it is what the owner asked for: one card style, one hue for all greys, one icon set, few lines, short labels, one large figure, motion that explains, 44 px to press, no Iron Man look, no character.

## Colour (`src/design/tokens.css`)

| Role | Light | Dark | Used for |
|---|---|---|---|
| Page `--bg` | `#ECE9E3` | `#161412` | warm stone |
| Card `--card` | `#FBFAF7` | `#201E1B` | one style, no border, no shadow |
| Sunk `--sunk` | `#F1EEE8` | `#2B2824` | fields and quiet buttons in a card |
| Text `--ink`, `--sec`, `--muted` | `#25221E` `#47433D` `#5D5850` | `#F0EDE8` `#CBC6BE` `#ADA79D` | charcoal, all of the same warm hue |
| Brick `--btn`, `--now` | `#8C3A25` | `#E08B70`, `#EE967C` | the one thing to press, and now. Nothing else |
| Steel `--accent`, `--pick` | `#2B424C` | `#C9D8DD` | what was chosen, ticked or measured |
| `--ok` `--warn` `--over` | `#1F5A40` `#6E460E` `#8A1C33` | `#8FD3AE` `#E9BE80` `#F4A3AE` | always with words |

Every text pair reaches 4.5:1 and every control 3:1 (`tests/unit/contrast.test.ts`).

## The way around (`src/app/map.ts`)

One list feeds the sidebar, the tabs, the page names, "All areas", the keys and "Add or find". Seven areas, each with up to seven sections, each with its pages.

- **Laptop:** the sidebar opens the area you are in. Pages of a section stand above the content.
- **Phone:** the dock (Today, Money, Body, More) and the +. Sections in a row, the rest under More, nothing moves sideways.
- A page has its own name, the area above it, and one sentence that says what matters now.

## Today

In this order, which the owner can change in Settings: focus, at a glance, daily check-in, attention, plan, further ahead.

- A task is in one place. What is in Focus is not repeated in the plan.
- A suggestion says so. It changes nothing until it is kept or ticked. A ticked one stays where it is.
- Attention shows two things; the rest are the pile under them, and the bell opens all.
- One large figure: safe to spend. A value that is not known is "–", never 0.

## New and changed parts

| Part | Where | What |
|---|---|---|
| `AreaPage`, `AreaNav` | `src/app/nav.tsx` | head and tabs of every page, from the map (replaces nine copies) |
| `Headline` | `ui.tsx` | name, area above it, sentence |
| `DayStrip` | `strip.tsx` | opens records, hours every three, starts near now on a phone; appointments are outlined |
| `PromptRow` | `ui.tsx` | a reminder in a list: one action, "Later" with its choices |
| `Field need` | `ui.tsx` | "Needed" beside the label, `aria-required` for screen readers |
| `DateField` | `ui.tsx` | common days and the date side by side |
| `LineChart expectedFrom` | `charts.tsx` | dotted line and the words "Expected, not logged" |
| `PlanRow say, extra` | `plan-view.tsx` | the same task row in Focus and in the plan |
| Quick actions by area | `command.tsx` | four that fit the area and the everyday four |

## Where two of the owner's rules met

- *Greeting:* the 4.0 request asks for one; Unslop advises against. The request is newer, so there is a short greeting by the clock, without a name.
- *Nothing scrolls sideways* and *a strip that scrolls on a phone:* the page never moves sideways; only the strip does, as asked in 4.0.
- *One dark colour for buttons* (2.0) and *brick as the main accent* (4.0): the newer one holds.
