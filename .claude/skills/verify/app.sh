#!/usr/bin/env bash
# Start, check and stop a Vite dev server used only for verification.
#   app.sh start | doctor | stop      (PORT=5273 by default)
set -euo pipefail
SKILL="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$SKILL/../../.." && pwd)"
PORT="${PORT:-5273}"
RUN="$SKILL/.run/$PORT"
URL="http://localhost:$PORT"

listener() { lsof -nP -tiTCP:"$PORT" -sTCP:LISTEN 2>/dev/null | head -1; }

start() {
  if [ -n "$(listener)" ]; then
    echo "port $PORT is already in use (pid $(listener)); pick another with PORT=" >&2; exit 1
  fi
  [ -d "$ROOT/node_modules" ] || (cd "$ROOT" && npm ci)
  [ -d "$SKILL/node_modules" ] || (cd "$SKILL" && npm ci)
  mkdir -p "$RUN"
  cd "$ROOT"
  nohup node node_modules/vite/bin/vite.js --port "$PORT" --strictPort >"$RUN/vite.log" 2>&1 &
  echo $! >"$RUN/pid"
  for _ in $(seq 1 60); do
    curl -sf "$URL" >/dev/null && { echo "ready: $URL (pid $(cat "$RUN/pid"))"; return; }
    sleep 0.5
  done
  echo "server did not come up:" >&2; cat "$RUN/vite.log" >&2; stop; exit 1
}

doctor() {
  fail=0
  ok() { echo "ok   $1"; }
  bad() { echo "FAIL $1"; fail=1; }
  pid="$(cat "$RUN/pid" 2>/dev/null || true)"
  [ -n "$pid" ] && [ "$(listener)" = "$pid" ] && ok "port $PORT is owned by our pid $pid" || bad "port $PORT is not owned by a server this script started"
  curl -sf "$URL/src/main.tsx" >/dev/null && ok "serving source" || bad "$URL/src/main.tsx not served"
  for g in nyc seattle; do
    curl -sf -o /dev/null "$URL/src/assets/graphs/$g.bin.gz" && ok "$g graph served" || bad "$g graph missing"
  done
  # Only uncommitted Rust edits can be judged by mtime; checkout order scrambles the rest.
  stale="$(cd "$ROOT" && git ls-files -m -o --exclude-standard -- 'navigator_core/src' 'navigator_common/src' |
    while read -r f; do [ "$f" -nt navigator_core/pkg/navigator_core_bg.wasm ] && echo "$f"; done || true)"
  [ -z "$stale" ] && ok "no Rust edits newer than the wasm" || bad "rebuild the wasm, edited since: $stale"
  curl -sf -o /dev/null --max-time 15 "https://api.tidesandcurrents.noaa.gov/mdapi/prod/webapi/stations.json?type=currentpredictions" && ok "NOAA reachable" || bad "NOAA unreachable"
  curl -sf -o /dev/null --max-time 15 -A navigator-verify "https://api.weather.gov/points/40.7292,-74.0117" && ok "NWS reachable" || bad "NWS unreachable"
  curl -sf -o /dev/null --max-time 15 "https://tiles.openfreemap.org/styles/liberty" && ok "map style reachable" || bad "map tiles unreachable (map clicks will do nothing)"
  git -C "$ROOT" log -1 --format='     HEAD %h %s'
  return $fail
}

stop() {
  if [ -f "$RUN/pid" ]; then
    pid="$(cat "$RUN/pid")"
    # Only kill if the pid still runs vite on our port (pids get reused).
    ps -p "$pid" -o command= 2>/dev/null | grep -q -- "vite.js --port $PORT" && kill "$pid" && echo "stopped pid $pid"
    rm -rf "$RUN"
  else
    echo "nothing to stop for port $PORT"
  fi
}

case "${1:-}" in start) start ;; doctor) doctor ;; stop) stop ;; *) echo "usage: $0 start|doctor|stop" >&2; exit 2 ;; esac
