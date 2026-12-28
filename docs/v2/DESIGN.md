# Jarvis v2 design rules (proposal, waiting for the owner)

**Point of view:** quiet, black and white, and one thing only Jarvis has: **the day strip**. It draws a day from 5 am to midnight from the owner's own records. Tall bars are plans, thinner and lower ones are spending, meals and water, grey is still to come, green is now. It appears on Today, in Month, on the evening card, in the icon and in the opening. `opening.html` plays the opening with invented data.

## Tokens

| Role | Light | Dark |
|---|---|---|
| Background | `#f4f6f5` | `#0b0e0c` |
| Card | `#ffffff` | `#171b19` |
| Fill | `#e6eae8` | `#262c29` |
| Text | `#0d1210` | `#eef2f0` |
| Second text | `#48514c` | `#b0b9b4` |
| Quiet text | `#626b66` | `#929b96` |
| Green: now, and nothing else | `#0a8050` | `#3fd691` |

Every grey has the same hue. All text reaches 4.5:1 on background and card. Green text never sits on Fill in light.

- **Type:** Instrument Sans from 20 px up, the phone's own font below. Tabular numbers. Headlines balanced.
- **Card:** one style, 20 px continuous corners, no border, no shadow. Only floating things have a shadow, tinted with the text colour.
- **Space:** 16 px at the sides, 24 px above and 8 px below every section title. No dividers.
- **Icons:** one set (lucide), one stroke.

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

## Not used, and why

- **One-time code autofill:** sign-in is by Google, there is no code to type.
- **Photos and blurred placeholders:** only where the owner adds pictures (vision board). No stock photos and no invented people.
- **Notifications and widgets:** the owner ruled out notifications, and a web app can't put widgets on an iPhone.

## References

unslop by Damir Sokolovsky (CC BY 4.0), apple-design-skill by dickwu, awesome-design-md by VoltAgent (MIT), Motion and Anime.js for ideas about movement. No code, artwork or branding from them is used.
