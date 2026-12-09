# Departure, vessel and speed

## Sub-features

- Date, time, vessel select, speed slider (1-6 kn, step 0.5)
- Weather block for the departure hour

## How to get to it (user POV)

Departure section of the Float Plan panel; the Weather section is below it.

## Driving it with drive.mjs

`journeys/trip-inputs.mjs`. Proof: duration and arrival change with speed, arrival follows the departure time, neither refetches NOAA predictions, a date change does, and the Weather block is filled.

## Gotchas

- Vessel only changes wind drag, so on a short calm leg the rounded numbers may not move. The journey checks the selection, not an effect.
- The browser timezone is pinned to America/New_York; the app shows times in the region's zone.
- If the weather fetch fails, the block stays on "Loading weather...".
- NWS forecasts reach about a week; later dates use the nearest forecast hour.
