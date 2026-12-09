# Round trips and stops

## Sub-features

- Round trip checkbox
- Itinerary stop minutes per waypoint, out and back
- Stop badge on map markers

## How to get to it (user POV)

Route section, after a route exists.

## Driving it with drive.mjs

`journeys/round-trip-stops.mjs`. Proof: distance doubles, "incl. 15m stopped" appears, marker 2 shows 15m.

## Gotchas

- A stop delays later legs into a different current, so total duration need not grow by exactly the stop.
- Clear Route leaves Round trip checked.
- Stop inputs commit after 400ms, on Enter or on blur.
- Return-leg stops need 3 waypoints and have no journey yet.
