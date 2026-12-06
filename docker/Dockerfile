# v0plex Docker toolchain image on Alpine edge.
#
# Works on both x86_64 and aarch64. Tools (pandoc, typst, chromium, CJK fonts)
# come from apk. STIX math/text fonts are fetched from Google Fonts.
# The full toolchain + oh-my-zsh are pre-installed at build time, so the image
# is ready to use immediately.
#
# The image only contains the toolchain + build/run scripts. The actual v0plex
# source is mounted as a volume at /v0plex at runtime (see docker-compose.yml).
#
# Usage (from v0plex project root):
#   sh docker/1-setup.sh       # build image + start container + install deps
#   sh docker/2-build.sh       # run pnpm run build inside the container
#   sh docker/3-run.sh         # serve static site (http://localhost:3000)
FROM alpine:edge

# Only copy the toolchain installer + build/run scripts into the image.
# The v0plex source itself is mounted at /v0plex via docker-compose volumes.
COPY docker/install.sh /workspace/docker/install.sh
COPY scripts/1-install-deps.sh /workspace/scripts/1-install-deps.sh
WORKDIR /workspace

# Pre-install the full toolchain + oh-my-zsh during build.
# node_modules are NOT baked here — 1-setup.sh installs them at runtime
# into /opt/deps/ (container writable layer, survives docker commit).
RUN sh docker/install.sh

# oh-my-zsh is the default shell.
ENTRYPOINT ["zsh"]
