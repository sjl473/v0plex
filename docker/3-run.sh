#!/bin/bash
# ============================================================================
# 3-run.sh - Serve the v0plex static site inside a running container
# ============================================================================
# Host-side. Runs `npx serve` inside the container on port 3000.
# The container must already be running (started by docker/1-setup.sh).
#
# Usage:
#   sh docker/3-run.sh [container-name-or-id] [port]
#
# Defaults: container=v0plex-builder, port=3000
# ============================================================================
set -euo pipefail

CONTAINER="${1:-v0plex-builder}"
PORT="${2:-3000}"

echo "[run] Serving gh-page-output in $CONTAINER on port $PORT..."
docker exec -it -e PORT="$PORT" "$CONTAINER" sh -c '
  OUTPUT_DIR="/v0plex/gh-page-output"
  if [ ! -f "$OUTPUT_DIR/index.html" ]; then
    echo "ERROR: Build output not found. Run sh docker/2-build.sh first."
    exit 1
  fi
  echo "  index.html: $(ls -lh "$OUTPUT_DIR/index.html" | awk "{print \$5}")"
  echo "  categories: $(ls -d "$OUTPUT_DIR"/*/ 2>/dev/null | wc -l)"
  cd "$OUTPUT_DIR"
  npx serve . -l "$PORT"
'
