#!/bin/bash
# Keep-alive monitor for arena/reorg-three-modes preview on 0.0.0.0:4173
# Re-checks the port every 30 seconds for 16 minutes (>15 min) so the
# sandbox stays awake for an outside reviewer opening it in a real browser
# at 1366x768 and 1920x1080.
END=$(( $(date +%s) + 960 ))
INTERVAL=30
CHECK=0
NOW=$(date -u +%T)
END_H=$(date -u -d @$END +%T 2>/dev/null || date -u +%T)
echo "[$NOW] keep-alive monitor started (UTC); will run until ~$END_H (>=15 min)"
while [ "$(date +%s)" -lt "$END" ]; do
  CHECK=$((CHECK+1))
  if ss -tlnp 2>/dev/null | grep -q ':4173 '; then
    CODE=$(curl -s -o /dev/null -w "%{http_code}" --max-time 5 http://127.0.0.1:4173/ 2>/dev/null || echo "000")
    echo "[$(date -u +%T)] check #$CHECK: port 4173 listening, HTTP $CODE"
  else
    echo "[$(date -u +%T)] check #$CHECK: port 4173 NOT listening"
  fi
  sleep "$INTERVAL"
done
echo "[$(date -u +%T)] keep-alive monitor finished after $CHECK checks"
