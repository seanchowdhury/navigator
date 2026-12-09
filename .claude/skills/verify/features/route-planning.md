# Plan and clear a route

## Sub-features

- Click water to add numbered waypoints; each one after the first routes a leg
- Distance, duration, arrival, tide and wind effect
- Stall warning and red segments where speed plus current and wind along the heading is under 0.5 kn
- Clear Route

## How to get to it (user POV)

Open the page and click two points on the water.

## Driving it with drive.mjs

`journeys/route-planning.mjs`. Proof: numbered markers, a blue line on water, filled Route section, `nyc.bin` and `currents_predictions` in `network.txt`; after Clear Route the markers and section are gone.

## Gotchas

- The route line is canvas-drawn, so only the `cleared` screenshot shows that it was removed.
- Clicks on land are silently ignored.
- A failed leg drops its waypoint and any placed after it, and shows "Couldn't route there" in `ui.status` for 4s.
- The stall warning, 3+ waypoints and the off-region notice have no journey yet. Stalls depend on the tide.
