#!/bin/bash
# ============================================================================
# 0-clear.sh - Clean gitignored files + ALL Docker resources for this project
# ============================================================================
# Usage:
#   ./scripts/0-clear.sh
#
# Part 1: Reads .gitignore and removes matching files/directories
# Part 2: Removes ALL Docker resources derived from the base image:
#         - containers built from v0plex-builder / v0plex-offline images
#         - any container in the v0plex compose project
#         - the images themselves + dangling build layers
#         - all networks and volumes associated with the project
# ============================================================================

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
GITIGNORE="$PROJECT_ROOT/.gitignore"

# Docker resource identifiers (match docker-compose.yml)
COMPOSE_PROJECT="v0plex"
BASE_IMAGE="v0plex-builder:latest"
OFFLINE_IMAGE="v0plex-offline:latest"
CONTAINER_NAME="v0plex-builder"

echo "[clear] Cleaning ignored files from $PROJECT_ROOT ..."

if [ ! -f "$GITIGNORE" ]; then
  echo "[clear] Error: .gitignore not found at $GITIGNORE"
  exit 1
fi

# Process each non-empty, non-comment line in .gitignore
while IFS= read -r line || [ -n "$line" ]; do
  # Skip empty lines and comments
  [[ -z "${line// }" ]] && continue
  [[ "$line" == \#* ]] && continue

  # Trim leading/trailing whitespace
  pattern="$(echo "$line" | sed 's/^[[:space:]]*//;s/[[:space:]]*$//')"

  # Git negations are not deletion targets. Local environment files are
  # configuration, never generated artifacts, so this cleaner preserves them.
  [[ "$pattern" == !* ]] && continue
  case "$pattern" in
    .env|.env.*) continue ;;
  esac

  # Expand the pattern relative to project root
  expanded="$PROJECT_ROOT/$pattern"

  # Handle wildcard patterns by using find
  if [[ "$pattern" == *\** ]]; then
    # Find matching files/directories
    while IFS= read -r -d '' item; do
      if [ -e "$item" ] || [ -L "$item" ]; then
        echo "  [clear] Removing: ${item#$PROJECT_ROOT/}"
        rm -rf "$item"
      fi
    done < <(find "$PROJECT_ROOT" -maxdepth 1 -name "$pattern" -print0 2>/dev/null)
    continue
  fi

  # Handle direct path
  if [ -e "$expanded" ] || [ -L "$expanded" ]; then
    echo "  [clear] Removing: ${pattern}"
    rm -rf "$expanded"
  fi
done < "$GITIGNORE"

# Also clean frontpage sub-project generated files
echo ""
echo "[clear] Cleaning frontpage sub-project..."
for item in node_modules .next dist; do
  target="$PROJECT_ROOT/frontpage/$item"
  if [ -e "$target" ] || [ -L "$target" ]; then
    echo "  [clear] Removing: frontpage/$item"
    rm -rf "$target"
  fi
done

echo "[clear] Done."

# ============================================================================
# Docker cleanup: remove ALL containers/images/networks/volumes for this project
# ============================================================================
echo ""
echo "[clear] Cleaning ALL Docker resources for project: $COMPOSE_PROJECT ..."

# Skip entirely if Docker is not available
if ! command -v docker >/dev/null 2>&1; then
  echo "  [clear] docker not found, skipping Docker cleanup."
  exit 0
fi

# Check Docker daemon is running
if ! docker info >/dev/null 2>&1; then
  echo "  [clear] Docker daemon not running, skipping Docker cleanup."
  exit 0
fi

# --- Collect target image IDs (base image + all derived/related images) ---
TARGET_IMAGES=()
for img in "$BASE_IMAGE" "$OFFLINE_IMAGE"; do
  iid="$(docker images -q "$img" 2>/dev/null || true)"
  [ -n "$iid" ] && TARGET_IMAGES+=("$iid")
done

# --- 1. docker compose down (handles compose-managed containers/volumes) ---
if [ -f "$PROJECT_ROOT/docker-compose.yml" ]; then
  echo "  [clear] docker compose down --rmi all --volumes --remove-orphans"
  docker compose -f "$PROJECT_ROOT/docker-compose.yml" \
    down --rmi all --volumes --remove-orphans 2>/dev/null || true
fi

# --- 2. Remove ALL containers derived from target images or matching project ---
echo "  [clear] Removing containers..."

# 2a. Explicit container_name from docker-compose.yml
docker rm -f "$CONTAINER_NAME" 2>/dev/null && echo "    removed container: $CONTAINER_NAME" || true

# 2b. Any container whose name includes "v0plex" (compose-spawned, orphans, offline)
for cid in $(docker ps -a --filter "name=v0plex" -q 2>/dev/null); do
  cname="$(docker inspect --format '{{.Name}}' "$cid" 2>/dev/null || echo "$cid")"
  docker rm -f "$cid" 2>/dev/null && echo "    removed container: $cname" || true
done

# 2c. Any container whose image is a target image (by image ID)
for iid in "${TARGET_IMAGES[@]:-}"; do
  [ -z "$iid" ] && continue
  for cid in $(docker ps -a --filter "ancestor=$iid" -q 2>/dev/null); do
    cname="$(docker inspect --format '{{.Name}}' "$cid" 2>/dev/null || echo "$cid")"
    docker rm -f "$cid" 2>/dev/null && echo "    removed container (by image): $cname" || true
  done
done

# 2d. Any container labeled with the compose project
for cid in $(docker ps -a --filter "label=com.docker.compose.project=$COMPOSE_PROJECT" -q 2>/dev/null); do
  cname="$(docker inspect --format '{{.Name}}' "$cid" 2>/dev/null || echo "$cid")"
  docker rm -f "$cid" 2>/dev/null && echo "    removed container (by project label): $cname" || true
done

# --- 3. Remove all target images + dangling build layers ---
echo "  [clear] Removing images..."
for img in "$BASE_IMAGE" "$OFFLINE_IMAGE"; do
  docker rmi -f "$img" 2>/dev/null && echo "    removed image: $img" || true
done
# Remove dangling images (intermediate build layers)
for iid in $(docker images --filter "dangling=true" -q 2>/dev/null); do
  docker rmi -f "$iid" 2>/dev/null && echo "    removed dangling image: ${iid:0:12}" || true
done

# --- 4. Remove ALL networks matching project name ---
echo "  [clear] Removing networks..."
for nid in $(docker network ls --filter "name=v0plex" -q 2>/dev/null); do
  nname="$(docker network inspect --format '{{.Name}}' "$nid" 2>/dev/null || echo "$nid")"
  docker network rm "$nid" 2>/dev/null && echo "    removed network: $nname" || true
done

# --- 5. Remove ALL volumes associated with the project ---
echo "  [clear] Removing volumes..."
# 5a. Volumes labeled with the compose project
for vid in $(docker volume ls --filter "label=com.docker.compose.project=$COMPOSE_PROJECT" -q 2>/dev/null); do
  docker volume rm "$vid" 2>/dev/null && echo "    removed volume: $vid" || true
done
# 5b. Volumes whose name starts with the compose project prefix
for vid in $(docker volume ls --filter "name=v0plex" -q 2>/dev/null); do
  docker volume rm "$vid" 2>/dev/null && echo "    removed volume: $vid" || true
done
# 5c. Dangling volumes (anonymous volumes no longer attached to any container)
for vid in $(docker volume ls --filter "dangling=true" -q 2>/dev/null); do
  docker volume rm "$vid" 2>/dev/null && echo "    removed dangling volume: $vid" || true
done

# --- 6. Prune build cache for this project ---
echo "  [clear] Pruning build cache..."
docker builder prune -f 2>/dev/null && echo "    build cache pruned" || true

echo "[clear] Docker cleanup done."
