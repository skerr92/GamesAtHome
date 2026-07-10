#!/usr/bin/env sh
set -eu

ROOT_DIR=$(CDPATH= cd "$(dirname "$0")/.." && pwd)
LOG_FILE=${LOG_FILE:-"$ROOT_DIR/logs/games-at-home.log"}
PID_FILE=${PID_FILE:-"$ROOT_DIR/logs/games-at-home.pid"}

mkdir -p "$(dirname "$LOG_FILE")" "$(dirname "$PID_FILE")"

if [ -f "$PID_FILE" ]; then
  EXISTING_PID=$(cat "$PID_FILE")
  if [ -n "$EXISTING_PID" ] && kill -0 "$EXISTING_PID" 2>/dev/null; then
    echo "GamesAtHome is already running with PID $EXISTING_PID."
    echo "Log file: $LOG_FILE"
    exit 0
  fi
fi

cd "$ROOT_DIR"
echo "Starting GamesAtHome in the background..."
echo "Log file: $LOG_FILE"

nohup node src/server.js >> "$LOG_FILE" 2>&1 &
PID=$!
printf '%s\n' "$PID" > "$PID_FILE"

sleep 1

if ! kill -0 "$PID" 2>/dev/null; then
  echo "GamesAtHome failed to stay running. Check the log file:"
  echo "$LOG_FILE"
  exit 1
fi

echo "GamesAtHome started with PID $PID."
echo "PID file: $PID_FILE"
