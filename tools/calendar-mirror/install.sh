#!/bin/bash
# Build the calendar mirror and run it every 15 minutes (launchd).
#   ./install.sh            build + install + start
#   ./install.sh uninstall  stop and remove the background job
# The feed URL lives in ~/.config/rol-calendar-mirror/feed-url (not in git).
set -euo pipefail
cd "$(dirname "$0")"
PLIST="$HOME/Library/LaunchAgents/church.rol.calendar-mirror.plist"
if [ "${1:-}" = "uninstall" ]; then
  launchctl bootout "gui/$(id -u)" "$PLIST" 2>/dev/null || true
  rm -f "$PLIST"
  echo "Calendar mirror stopped and removed."
  exit 0
fi
test -s "$HOME/.config/rol-calendar-mirror/feed-url" || { echo "Missing ~/.config/rol-calendar-mirror/feed-url"; exit 1; }
mkdir -p "$HOME/.local/bin" "$HOME/Library/LaunchAgents" "$HOME/Library/Logs"
swiftc -O -o "$HOME/.local/bin/rol-calendar-mirror" main.swift
sed "s|__HOME__|$HOME|g" church.rol.calendar-mirror.plist > "$PLIST"
launchctl bootout "gui/$(id -u)" "$PLIST" 2>/dev/null || true
launchctl bootstrap "gui/$(id -u)" "$PLIST"
echo "Calendar mirror installed; log: ~/Library/Logs/rol-calendar-mirror.log"
