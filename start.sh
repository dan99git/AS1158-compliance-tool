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

if ! docker info >/dev/null 2>&1; then
  echo "Docker is not running. Start Docker Desktop and try again." >&2
  exit 1
fi

if [ ! -f .env ]; then
  cp .env.example .env
  echo "Created .env from .env.example."
  echo "Edit .env and set APP_AUTH_PASSWORD before starting the app." >&2
  exit 1
fi

if grep -Eq '^APP_AUTH_PASSWORD=($|change-me-to-a-strong-password$)' .env; then
  echo "APP_AUTH_PASSWORD is missing or still set to the placeholder in .env." >&2
  exit 1
fi

echo "Building Docker image..."
compose build

echo "Starting IES Tool..."
compose up -d

echo "Waiting for health check..."
attempt=1
while [ "$attempt" -le 30 ]; do
  status="$(docker inspect --format='{{.State.Health.Status}}' ies-tool 2>/dev/null || true)"
  if [ "$status" = "healthy" ]; then
    echo "IES Tool is running at http://localhost:8090"
    compose ps
    exit 0
  fi
  sleep 1
  attempt=$((attempt + 1))
done

echo "Container started, but health check did not report healthy within 30 seconds." >&2
compose ps
exit 1
