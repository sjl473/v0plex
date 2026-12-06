#!/usr/bin/env bash
# install.sh - Provision the v0plex rendering toolchain on Alpine edge.
#
# Everything comes from apk (pandoc, typst, chromium, CJK fonts, runtime libs),
# so there is no GitHub download / .deb / ar / Chrome-for-Testing fallback.
# Only STIX math/text fonts (not packaged) + the python venv packages
# (pypandoc certifi python-docx) come from outside apk.
#
# Works on both x86_64 and aarch64 — verified against Alpine edge APKINDEX.
#
# Mirrors v0plex's scripts/4-setup-pandoc-env.ts (ensurePandocEnv):
#   - .venv-pandoc/         python venv
#   - pip install pypandoc certifi python-docx   (the EXACT 3 v0plex packages)
#   - pandoc on system PATH  (pypandoc auto-discovers it)
#   - typst on system PATH
#   - chromium + runtime libs (headless --print-to-pdf)
#   - fonts (CJK + math)
set -euo pipefail

log() { printf '\n\033[1;34m[install]\033[0m %s\n' "$*"; }
have() { command -v "$1" >/dev/null 2>&1; }

ARCH="$(uname -m)"
ROOT="/workspace"
VENV="$ROOT/.venv-pandoc"
VENV_PY="$VENV/bin/python"
log "arch=$ARCH  root=$ROOT  venv=$VENV"

# =====================================================================
# 0. system packages via apk (pandoc, typst, chromium, CJK fonts, runtime)
#    + zsh + git (for oh-my-zsh)
# =====================================================================
install_system() {
    log "step 0/5: apk system packages"
    # apk resolves chromium's runtime deps (nss, freetype, harfbuzz, mesa,
    # pango, gtk+3.0, etc.) automatically — no manual lib list needed.
    # Note: pandoc binary is in the `pandoc-cli` package on Alpine.
    apk add --no-cache \
        ca-certificates curl findutils which unzip zip \
        python3 py3-pip py3-virtualenv \
        pandoc-cli typst \
        chromium \
        font-noto-cjk font-dejavu fontconfig \
        zsh git \
        nodejs npm
}

# =====================================================================
# 1. .venv-pandoc + pypandoc certifi python-docx  (v0plex ensureVenv)
# =====================================================================
ensure_venv() {
    log "step 1/5: venv + pypandoc certifi python-docx"
    if [ ! -x "$VENV_PY" ]; then
        log "creating venv at $VENV"
        python3 -m venv "$VENV"
    fi
    [ -x "$VENV_PY" ] || { echo "[install] venv python not created"; exit 1; }

    if "$VENV_PY" -c 'import pypandoc, certifi, docx' 2>/dev/null; then
        log "venv packages already installed"; return
    fi

    local pip="$VENV/bin/pip"
    log "ONLINE: installing pip packages from PyPI"
    "$pip" install --upgrade pypandoc certifi python-docx
    "$VENV_PY" -c 'import pypandoc, certifi, docx; print("[install] venv packages OK")'
}

# =====================================================================
# 2. pandoc  (provided by apk in step 0, package name: pandoc-cli)
# =====================================================================
verify_pandoc() {
    log "step 2/5: pandoc"
    have pandoc || { echo "[install] pandoc missing"; exit 1; }
    log "pandoc: $(pandoc --version | head -1)"
}

# =====================================================================
# 3. typst  (provided by apk in step 0)
# =====================================================================
verify_typst() {
    log "step 3/5: typst"
    have typst || { echo "[install] typst missing"; exit 1; }
    log "typst: $(typst --version)"
}

# =====================================================================
# 4. chromium  (provided by apk in step 0)
# =====================================================================
verify_chromium() {
    log "step 4/5: chromium"
    local bin=""
    for c in chromium chromium-browser; do
        if have "$c"; then bin="$(command -v "$c")"; break; fi
    done
    [ -n "$bin" ] || { echo "[install] chromium missing"; exit 1; }
    # Ensure a stable `chromium` name exists for the themed PDF pipeline (8-convert-md-pdf-theme.py).
    if [ "$(command -v chromium 2>/dev/null || true)" != "$bin" ]; then
        ln -sf "$bin" /usr/local/bin/chromium
    fi
    log "chromium: $bin"
    export CHROME_BIN="$bin"
}

# =====================================================================
# 5. fonts (CJK + math)
#    CJK  -> font-noto-cjk (apk, step 0)
#    STIX -> not packaged on Alpine, download from Google Fonts git repo
# =====================================================================
install_fonts() {
    log "step 5/5: fonts (CJK + math)"
    mkdir -p /usr/share/fonts/stix

    # STIXTwoMath-Regular.ttf  (static, non-variable)
    if ! fc-list 2>/dev/null | grep -qi 'STIXTwoMath'; then
        log "downloading STIXTwoMath-Regular.ttf"
        curl -fsSL -o /usr/share/fonts/stix/STIXTwoMath-Regular.ttf \
            "https://raw.githubusercontent.com/google/fonts/main/ofl/stixtwomath/STIXTwoMath-Regular.ttf"
    fi

    # STIXTwoText  (variable font [wght])
    if ! fc-list 2>/dev/null | grep -qi 'STIXTwoText'; then
        log "downloading STIXTwoText"
        curl -fsSL -o /usr/share/fonts/stix/STIXTwoText.ttf \
            "https://raw.githubusercontent.com/google/fonts/main/ofl/stixtwotext/STIXTwoText%5Bwght%5D.ttf"
    fi

    fc-cache -f
    log "fonts: $(fc-list | wc -l) installed"
}

# =====================================================================
# 6. pnpm  (v0plex uses pnpm-lock.yaml)
# =====================================================================
install_pnpm() {
    log "bonus: pnpm"
    if command -v pnpm >/dev/null 2>&1; then
        log "pnpm already installed: $(pnpm --version)"; return
    fi
    npm install -g pnpm
    log "pnpm: $(pnpm --version)"
}

# =====================================================================
# 7. oh-my-zsh  (makes the container shell usable)
# =====================================================================
install_omz() {
    log "bonus: oh-my-zsh"
    if [ -d /root/.oh-my-zsh ]; then
        log "oh-my-zsh already installed"; return
    fi
    sh -c "$(curl -fsSL https://raw.githubusercontent.com/ohmyzsh/ohmyzsh/master/tools/install.sh)" "" --unattended
    # Set zsh as default shell for root (Alpine uses /bin/sh or /bin/ash).
    sed -i 's#^\(root:.*:\)/bin/\(sh\|ash\)$#\1/bin/zsh#' /etc/passwd
    log "oh-my-zsh installed, default shell -> zsh"
}

# =====================================================================
# Run all stages
# =====================================================================
install_system
ensure_venv
verify_pandoc
verify_typst
verify_chromium
install_fonts
install_pnpm
install_omz

# --- sanity checks ----------------------------------------------------------
log "verification"
echo "  arch     : $ARCH"
echo "  venv     : $VENV_PY"
"$VENV_PY" -c 'import pypandoc, certifi, docx; print("  venv pkgs : pypandoc + certifi + python-docx OK")'
echo "  pandoc   : $(pandoc --version | head -1)"
echo "  typst    : $(typst --version)"
echo "  chromium : $(command -v chromium)"
echo "  pnpm     : $(pnpm --version)"
echo "  fonts    : $(fc-list | wc -l) installed"
echo "  shell    : $(getent passwd root | cut -d: -f7)"

log "done."
