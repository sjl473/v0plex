#!/bin/bash
# ============================================================================
# deploy-local.sh - Local nginx dev server (single root, for local debugging)
# ============================================================================
# Usage:
#   ./scripts/deploy-local.sh
#
# This is a lightweight nginx config for local development only.
# It serves gh-page-output/ as a single root directory.
#
# For GitHub Pages deployment, just push gh-page-output/ contents.
# ============================================================================

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
BUILD_ROOT="$PROJECT_ROOT/gh-page-output"
NGINX_CONF_NAME="v0plex-local.conf"

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

info()  { echo -e "${GREEN}[INFO]${NC} $*"; }
warn()  { echo -e "${YELLOW}[WARN]${NC} $*"; }
error() { echo -e "${RED}[ERROR]${NC} $*"; }

# ------------------------------------------------------------------------
# Detect nginx config directory
# ------------------------------------------------------------------------
NGINX_CONF_DIR=""

if [ -d "/opt/homebrew/etc/nginx/servers" ]; then
    NGINX_CONF_DIR="/opt/homebrew/etc/nginx/servers"
elif [ -d "/usr/local/etc/nginx/servers" ]; then
    NGINX_CONF_DIR="/usr/local/etc/nginx/servers"
elif [ -d "$HOME/.local/etc/nginx/conf.d" ]; then
    NGINX_CONF_DIR="$HOME/.local/etc/nginx/conf.d"
elif [ -d "/etc/nginx/conf.d" ] && [ -w "/etc/nginx/conf.d" ]; then
    NGINX_CONF_DIR="/etc/nginx/conf.d"
fi

if [ -z "$NGINX_CONF_DIR" ]; then
    error "Could not find a writable nginx config directory."
    exit 1
fi

# ------------------------------------------------------------------------
# Generate minimal nginx config
# ------------------------------------------------------------------------
TEMP_CONF="/tmp/${NGINX_CONF_NAME}"

cat > "$TEMP_CONF" <<EOF
server {
    listen 8081;
    server_name localhost;

    root $BUILD_ROOT;
    index index.html;

    # Enable gzip for text assets
    gzip on;
    gzip_types text/plain text/css application/javascript application/json;

    # Try files as-is, fallback to index.html for SPA routing
    location / {
        try_files \$uri \$uri/ /index.html;
    }

    # Cache static assets
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}
EOF

# ------------------------------------------------------------------------
# Install & reload nginx
# ------------------------------------------------------------------------
info "Installing nginx config to $NGINX_CONF_DIR ..."
cp "$TEMP_CONF" "$NGINX_CONF_DIR/$NGINX_CONF_NAME"
rm -f "$TEMP_CONF"

info "Testing nginx config ..."
if ! nginx -t 2>/dev/null; then
    warn "nginx -t failed (may need sudo)"
fi

if pgrep nginx >/dev/null 2>&1; then
    info "Reloading nginx ..."
    if nginx -s reload 2>/dev/null; then
        info "Nginx reloaded."
    elif command -v sudo >/dev/null 2>&1 && sudo nginx -s reload 2>/dev/null; then
        info "Nginx reloaded with sudo."
    else
        warn "Could not reload nginx. Please run manually:"
        warn "  sudo nginx -s reload"
    fi
else
    info "Nginx not running. Starting ..."
    if nginx 2>/dev/null; then
        info "Nginx started."
    else
        warn "nginx start failed. Check ports: sudo lsof -i :8080"
    fi
fi

# ------------------------------------------------------------------------
# Done
# ------------------------------------------------------------------------
echo ""
echo "========================================"
info "Local deploy complete!"
echo ""
echo "Access URLs:"
echo "  http://localhost:8081/          ← frontpage"

# Dynamically list category directories from build output
for dir in "$BUILD_ROOT"/*/; do
  [ -d "$dir" ] || continue
  name=$(basename "$dir")
  # Skip frontpage asset directories, hidden dirs, and known non-category dirs
  [[ "$name" == _next* ]] && continue
  [[ "$name" == .* ]] && continue
  [[ "$name" == "404" ]] && continue
  [[ "$name" == "frontpage" ]] && continue
  echo "  http://localhost:8081/$name/    ← category: $name"
done

echo ""
echo "Nginx config: $NGINX_CONF_DIR/$NGINX_CONF_NAME"
echo "Build root:   $BUILD_ROOT"
echo "========================================"
