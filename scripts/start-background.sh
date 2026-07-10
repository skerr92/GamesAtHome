#!/usr/bin/env sh
set -eu

ROOT_DIR=$(CDPATH= cd "$(dirname "$0")/.." && pwd)
LOG_FILE=${LOG_FILE:-"$ROOT_DIR/logs/games-at-home.log"}
PID_FILE=${PID_FILE:-"$ROOT_DIR/logs/games-at-home.pid"}
APP_PORT=${PORT:-$(node -e "const fs=require('fs'); const s=JSON.parse(fs.readFileSync(process.argv[1], 'utf8')); console.log(s.PORT || 5177);" "$ROOT_DIR/secrets.local.json")}
STATUS_URL="http://localhost:$APP_PORT/api/status"

mkdir -p "$(dirname "$LOG_FILE")" "$(dirname "$PID_FILE")"

if [ -f "$PID_FILE" ]; then
  EXISTING_PID=$(cat "$PID_FILE")
  if [ -n "$EXISTING_PID" ] && kill -0 "$EXISTING_PID" 2>/dev/null; then
    if node -e "fetch(process.argv[1]).then((r) => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))" "$STATUS_URL"; then
      echo "GamesAtHome is already running with PID $EXISTING_PID."
      echo "URL: http://localhost:$APP_PORT"
      echo "Log file: $LOG_FILE"
      exit 0
    fi

    echo "PID file exists for PID $EXISTING_PID, but GamesAtHome did not answer at $STATUS_URL."
    echo "Stop that process or remove the stale PID file, then try again:"
    echo "$PID_FILE"
    exit 1
  fi
fi

cd "$ROOT_DIR"
echo "Starting GamesAtHome in the background..."
echo "Log file: $LOG_FILE"
echo "URL: http://localhost:$APP_PORT"

if [ ! -f "$ROOT_DIR/node_modules/three/build/three.module.js" ] || [ ! -f "$ROOT_DIR/node_modules/three/build/three.core.js" ]; then
  echo "Installing missing npm dependencies..."
  if ! npm install >> "$LOG_FILE" 2>&1; then
    echo "npm install failed. Check the log file:"
    echo "$LOG_FILE"
    exit 1
  fi
fi

nohup node src/server.js >> "$LOG_FILE" 2>&1 &
PID=$!
printf '%s\n' "$PID" > "$PID_FILE"

for _ in 1 2 3 4 5 6 7 8 9 10; do
  if ! kill -0 "$PID" 2>/dev/null; then
    break
  fi

  if node -e "fetch(process.argv[1]).then((r) => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))" "$STATUS_URL"; then
    echo "GamesAtHome started with PID $PID."
    echo "PID file: $PID_FILE"
    exit 0
  fi

  sleep 1
done

if ! kill -0 "$PID" 2>/dev/null; then
  echo "GamesAtHome failed to stay running. Check the log file:"
  echo "$LOG_FILE"
  exit 1
fi

echo "GamesAtHome is running with PID $PID, but did not answer at $STATUS_URL."
echo "Check the log file:"
echo "$LOG_FILE"
exit 1
