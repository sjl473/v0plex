#!/bin/bash
# ============================================================================
# clear.sh - Remove all files/directories that match .gitignore patterns
# ============================================================================
# Usage:
#   ./scripts/clear.sh
#
# This script reads .gitignore and removes matching files/directories
# from the project root. Use with caution.
# ============================================================================

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
GITIGNORE="$PROJECT_ROOT/.gitignore"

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
