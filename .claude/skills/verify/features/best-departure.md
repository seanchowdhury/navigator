# Best departure time

## Sub-features

- Window inputs ("Earliest departure", "Latest departure"), default 06:00-20:00; an end not after the start shows an error
- Duration chart with best and stalled bands, hover tooltip, click to pick
- "Use <time>" button

## How to get to it (user POV)

Plan a route, then press Find best time.

## Driving it with drive.mjs

`journeys/best-departure.mjs`. Proof: the chart's aria-label names the fastest time, and "Use" copies it into the Time input.

## Gotchas

- Button is disabled until there is a route.
- If every departure stalls there is no Use button; the journey fails and the screenshot shows why.
- Custom windows, hover and chart clicks have no journey yet.
