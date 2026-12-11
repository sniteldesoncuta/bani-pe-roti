#!/bin/sh
PROJECT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$PROJECT_DIR" || exit 1
PORT=8766

if ! curl -fsS "http://127.0.0.1:$PORT/" >/dev/null 2>&1; then
  python3 -m http.server "$PORT" --bind 127.0.0.1 >/tmp/bani-pe-roti-server.log 2>&1 &
  SERVER_PID=$!
  READY=0
  for _ in 1 2 3 4 5 6 7 8 9 10; do
    if curl -fsS "http://127.0.0.1:$PORT/" >/dev/null 2>&1; then READY=1; break; fi
    sleep 1
  done
  if [ "$READY" -ne 1 ]; then
    echo "Site-ul nu a pornit. Verifică dacă Python 3 este instalat."
    exit 1
  fi
fi

open "http://127.0.0.1:$PORT/"
if [ -n "${SERVER_PID:-}" ]; then wait "$SERVER_PID"; fi
