#!/bin/sh
set -eu

cd "$(dirname "$0")"

if docker compose version >/dev/null 2>&1; then
  compose() { docker compose "$@"; }
elif command -v docker-compose >/dev/null 2>&1; then
  compose() { docker-compose "$@"; }
else
  echo "Docker Compose is not available. Install Docker Desktop for Mac and try again." >&2
  exit 1
fi

echo "Stopping IES Tool..."
compose down
echo "Stopped. The stored_files Docker volume was kept."
