#!/bin/bash
# 1-install-deps.sh - Install node_modules into the container writable layer
#
# Installs to /opt/deps/ (NOT under any bind mount or volume), so that
# docker commit / save / load captures the full node_modules tree.
# Then creates symlinks so the build finds them at /v0plex/node_modules.
#
# Idempotent: if /opt/deps/node_modules already exists and is complete,
# only recreates symlinks.
set -euo pipefail

V0PLEX_ROOT="/v0plex"
DEPS_DIR="/opt/deps"

log() { printf '\n\033[1;34m[install-deps]\033[0m %s\n' "$*"; }

ensure_link() {
    local src="$1" dst="$2"
    if [ -L "$dst" ] && [ "$(readlink -f "$dst")" = "$src" ]; then
        return
    fi
    rm -rf "$dst" 2>/dev/null || true
    ln -sfn "$src" "$dst"
    echo "  linked: ${dst#$V0PLEX_ROOT/} -> $src"
}

# =====================================================================
# 1. Copy package manifests to /opt/deps/ (container writable layer)
#    Install node_modules there, NOT under the bind mount.
# =====================================================================
if [ -d "$DEPS_DIR/node_modules" ] && [ -d "$DEPS_DIR/frontpage/node_modules" ]; then
    log "node_modules already installed in /opt/deps/, skipping install"
else
    log "step 1/3: Installing node_modules to /opt/deps/ (container writable layer, captured by docker commit)"
    mkdir -p "$DEPS_DIR/frontpage"

    # v0plex root deps (pnpm)
    cp "$V0PLEX_ROOT/package.json" "$V0PLEX_ROOT/pnpm-lock.yaml" "$V0PLEX_ROOT/pnpm-workspace.yaml" "$DEPS_DIR/"
    cd "$DEPS_DIR"
    pnpm install --frozen-lockfile
    echo "  v0plex node_modules: $(ls node_modules | wc -l) packages"

    # frontpage deps (npm)
    cp "$V0PLEX_ROOT/frontpage/package.json" "$V0PLEX_ROOT/frontpage/package-lock.json" "$DEPS_DIR/frontpage/"
    cd "$DEPS_DIR/frontpage"
    npm ci
    echo "  frontpage node_modules: $(ls node_modules | wc -l) packages"
fi

# =====================================================================
# 2. Create symlinks: /v0plex/node_modules -> /opt/deps/node_modules
#    The symlink lives in the bind mount; the real data lives in the
#    container writable layer (survives commit).
# =====================================================================
log "step 2/3: Creating symlinks"
ensure_link "$DEPS_DIR/node_modules" "$V0PLEX_ROOT/node_modules"
ensure_link "$DEPS_DIR/frontpage/node_modules" "$V0PLEX_ROOT/frontpage/node_modules"

# Disable pnpm's pre-run deps verification — it sees the node_modules symlink,
# thinks deps are stale, and tries to purge+reinstall (fails without TTY).
# Two-pronged: env var for docker exec, .npmrc for direct pnpm calls.
export PNPM_CONFIG_VERIFY_DEPS_BEFORE_RUN=false
# Write .npmrc into /v0plex/ (bind mount, but gitignored so won't be committed).
# This persists across docker exec calls.
echo "verify-deps-before-run=false" > "$V0PLEX_ROOT/.npmrc"

# =====================================================================
# 3. Verify toolchain
# =====================================================================
log "step 3/3: Verifying toolchain"
echo "  node   : $(node --version)"
echo "  npm    : $(npm --version)"
echo "  pnpm   : $(pnpm --version)"
echo "  python : $(/workspace/.venv-pandoc/bin/python --version)  [container venv]"
echo "  pandoc : $(pandoc --version | head -1)  [system apk]"
echo "  typst  : $(typst --version)  [system apk]"
echo "  chrome : $(command -v chromium)  [system apk]"
echo "  fonts  : $(fc-list | wc -l) installed"

/workspace/.venv-pandoc/bin/python -c 'import docx; print("  python-docx: OK  [container venv]")'

log "Dependencies ready, container staying alive"
