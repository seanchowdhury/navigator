# Regions

## Sub-features

- Region menu (New York City, Seattle) flies the map and loads that graph
- Per-region timezone, non-tidal areas and route notes (Seattle locks)

## How to get to it (user POV)

Region menu at the top of the panel, or pan the map.

## Driving it with drive.mjs

`journeys/regions.mjs`. Proof: `seattle.bin` downloads and a route works in Elliott Bay.

## Gotchas

- After selecting, wait for the fly animation, then set `ui.view` to the region's center and zoom from `src/regions.ts`.
- Until the user edits date or time, the defaults are "now" on the active region's clock (the journey asserts this for Seattle). Once edited, the entered wall-clock values are kept and reread in the new zone.
- With a route placed, choosing another region moves the map but times stay in the route's zone.
- Lake routing, lock notes and the one-route-per-region notice have no journey yet.
