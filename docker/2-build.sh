#!/bin/bash
# ============================================================================
# 2-build.sh - Run pnpm run build inside a running container
# ============================================================================
# Host-side. Ensures node_modules symlinks exist, then runs the build.
#
# Usage:
#   sh docker/2-build.sh [container-name-or-id]
#
# Default container: v0plex-builder
# ============================================================================
set -euo pipefail

CONTAINER="${1:-v0plex-builder}"

# Ensure node_modules symlinks point to /opt/deps/ (idempotent, skips if done)
docker exec "$CONTAINER" sh /workspace/scripts/1-install-deps.sh

# Run the build
docker exec -e CI=true "$CONTAINER" sh -c 'cd /v0plex && pnpm run build'
