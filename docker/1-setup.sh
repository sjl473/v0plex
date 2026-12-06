#!/bin/bash
# ============================================================================
# 1-setup.sh - Build image, start container, sync content, link dependencies
# ============================================================================
# Host-side. Container stays running after completion.
#
# Reads .env to determine content source mode:
#   USE_LOCAL_GIT=false (default) -> verify git is available in container for clone
#   USE_LOCAL_GIT=true  -> bind mount local repo (no git pull needed)
#
# Usage:
#   sh docker/1-setup.sh
# ============================================================================
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
cd "$PROJECT_ROOT"

CONTAINER_NAME="v0plex-builder"
IMAGE_NAME="v0plex-builder:latest"

# Load .env
if [ ! -f "$PROJECT_ROOT/.env" ]; then
  echo "[setup] ERROR: .env not found. Copy .env.example to .env and edit it locally."
  exit 1
fi
set -a
. "$PROJECT_ROOT/.env"
set +a

USE_LOCAL_GIT="${USE_LOCAL_GIT:-false}"

# 1. Build Docker image (shows progress, takes several minutes)
echo "[setup] 1/5  Building Docker image..."
docker compose build

# 2. Start container detached (stays running via sleep infinity)
echo "[setup] 2/5  Starting container..."
docker compose up -d --no-build

# 3. Wait for container to be running
echo "[setup] 3/5  Waiting for container to be ready..."
until docker compose exec -T v0plex true 2>/dev/null; do
  sleep 1
done

# 4. Verify content source availability
if [ "$USE_LOCAL_GIT" = "false" ]; then
  echo "[setup] 4/5  Remote git mode — verifying git + repo URL in container..."
  docker compose exec -T v0plex sh -c '
    if ! command -v git >/dev/null 2>&1; then
      echo "[setup] ERROR: git not found in container"; exit 1
    fi
    if [ -z "$GIT_REPO_URL" ]; then
      echo "[setup] ERROR: GIT_REPO_URL is empty (set in .env)"; exit 1
    fi
    echo "  git: $(git --version)"
    echo "  repo: $GIT_REPO_URL (branch: ${GIT_BRANCH:-main})"
    echo "  content will be cloned into dev/ during build"
  '
else
  LOCAL_PATH="${LOCAL_GIT_PATH:-}"
  if [ -z "$LOCAL_PATH" ] || [ ! -d "$LOCAL_PATH" ]; then
    echo "[setup] 4/5  WARNING: LOCAL_GIT_PATH='$LOCAL_PATH' does not exist on host."
    echo "         Build will fail if the path is invalid."
  else
    echo "[setup] 4/5  Local git mode — content mounted at: $LOCAL_PATH"
    # Update the local repo before build (git pull if it's a git repo)
    if [ -d "$LOCAL_PATH/.git" ]; then
      echo "         Pulling latest changes..."
      git -C "$LOCAL_PATH" pull --ff-only 2>/dev/null && echo "         up to date." || \
        echo "         pull failed (may have conflicts), using current state."
    fi
  fi
fi

# 5. Link node_modules into the mounted source tree
echo "[setup] 5/5  Linking dependencies..."
docker compose exec -T v0plex sh /v0plex/scripts/1-install-deps.sh

CONTAINER_ID="$(docker compose ps -q v0plex)"

echo ""
echo "========================================"
echo " Setup complete"
echo "========================================"
echo " Image:          $IMAGE_NAME"
echo " Container Name: $CONTAINER_NAME"
echo " Container ID:   $CONTAINER_ID"
echo " Content mode:   $([ "$USE_LOCAL_GIT" = "true" ] && echo 'local git' || echo "remote git ($GIT_REPO_URL)")"
echo ""
echo " Next: run build"
echo "   sh docker/2-build.sh"
echo "========================================"
