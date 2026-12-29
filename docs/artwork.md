# Artwork

Everything under `public/art/` was drawn for Jarvis. Nothing was taken from another app, a photo or a picture library.

- **Supplied with the design of home (29 December 2026):** the river and its four palettes, three tiles, three banners, the habits any, journal, meditate, read, sleep, stretch, vitamin and walk, and the plates curd-fruit, curry, poha and rice-dal-fish.
- **Drawn afterwards in the same style:** the habits call-family, clean, cook, gym, music, no-phone, study and water, and the plates bread, egg, fast-food, plain, salad, sweet and tea.
- **The banners of the pages (version 5.1.0):** 108, drawn by `node tools/banners.mjs` from its own list of things. The three supplied ones are kept in `tools/art/` and only carried on to both sides.
- **The things (version 5.2.0):** the objects of the banners on their own, in `public/art/things/`, by the same tool. `tools/art/boxes.json` holds the measured square around each.
- **The body of the muscle map (version 5.3.0):** supplied with the request, original work for Jarvis, in `src/areas/body/muscle-map.tsx`.
- **The habit picture of home (version 5.4.0):** the day and evening pictures supplied with the request, original work for Jarvis, drawn in `src/areas/day/picture.tsx` so that each flower and lamp can change. The land was carried on to both sides, and four more places were added.
- **The scenes (version 5.4.1):** River, Gulmohar, Lotus pond and Monsoon, supplied with the request, original work for Jarvis, in `tools/art/scenes/`. `node tools/scenes.mjs` makes the evening versions, the river's morning and sunset, and its boat. The jug and the glass came with the request too (`src/areas/body/play.tsx`).
- **The tree and the flower of Breathe (version 5.4.2):** supplied with the request, original work for Jarvis. The tree is drawn by `src/rules/blossom.ts`.
- **Made from the template:** `river/`, by `node tools/art.mjs`. Change the template or the palettes, then run it again.

The icons are Lucide (ISC licence), the typeface is Instrument Sans (SIL Open Font Licence).
