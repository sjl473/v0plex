#!/bin/bash
# ============================================================================
# install.sh - Install all dependencies for the project
# ============================================================================
# Usage:
#   ./scripts/install.sh
#
# This installs:
#   1. Root project Node.js dependencies (pnpm)
#   2. Frontpage sub-project Node.js dependencies (pnpm)
#   3. Python virtual environment + jieba (for search index)
# ============================================================================

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"

echo "========================================"
echo "[install] Installing all dependencies..."
echo "========================================"

# ------------------------------------------------------------------------
# 1. Root project dependencies
# ------------------------------------------------------------------------
echo ""
echo "[install] Root project dependencies..."
cd "$PROJECT_ROOT"
if [ ! -d "node_modules" ]; then
  pnpm install
else
  echo "  Root node_modules/ already exists, skipping."
  echo "  Run './scripts/clear.sh' first if you want a fresh install."
fi

# ------------------------------------------------------------------------
# 2. Frontpage sub-project dependencies
# ------------------------------------------------------------------------
echo ""
echo "[install] Frontpage dependencies..."
cd "$PROJECT_ROOT/frontpage"
if [ ! -d "node_modules" ]; then
  pnpm install
else
  echo "  Frontpage node_modules/ already exists, skipping."
fi

# ------------------------------------------------------------------------
# 3. Python virtual environment + jieba
# ------------------------------------------------------------------------
echo ""
echo "[install] Python virtual environment..."
cd "$PROJECT_ROOT"

if [ -n "${VIRTUAL_ENV:-}" ]; then
  echo "  Warning: already inside a Python venv ($VIRTUAL_ENV)."
  echo "  Please deactivate first if you want a fresh setup."
else
  if [ ! -d ".venv" ]; then
    python3 -m venv .venv
    echo "  Created .venv/"
  else
    echo "  .venv/ already exists."
  fi

  source .venv/bin/activate
  python -c "import jieba" >/dev/null 2>&1 || python -m pip install jieba
  deactivate
  echo "  jieba ready."
fi

# ------------------------------------------------------------------------
# Done
# ------------------------------------------------------------------------
echo ""
echo "========================================"
echo "[install] All dependencies installed!"
echo "========================================"
