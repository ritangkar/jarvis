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

## Known rare case

If a phone sends a tap, loses the answer, and the same tap is undone on another device before the first phone tries again, the tap may return once. It can be removed by hand.
