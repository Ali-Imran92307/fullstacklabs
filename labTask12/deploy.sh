#!/usr/bin/env bash
set -euo pipefail
cd "$HOME/atelier"
export IMAGE_PREFIX="$1" TAG="$2"
[[ -s .env && "$TAG" =~ ^[0-9a-f]{40}$ ]]
candidate="compose-$TAG.yaml"
export DOCKER_CONFIG
DOCKER_CONFIG=$(mktemp -d)
trap 'rm -rf "$DOCKER_CONFIG"' EXIT
docker login ghcr.io -u "$3" --password-stdin
docker compose -f "$candidate" pull
start() {
  TAG="$1" docker compose -f "compose-$1.yaml" up -d --no-build --wait --wait-timeout 150
}
if start "$TAG"; then
  echo "$TAG" > current.tmp
  mv current.tmp current
else
  if [[ -s current ]]; then
    echo "Health check failed. Restoring previous application images."
    start "$(cat current)"
  fi
  exit 1
fi
