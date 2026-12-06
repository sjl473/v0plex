# v0plex

A documentation site generator built on Next.js + React + TypeScript + Carbon Design System.

## Quick Start

```bash
sh docker/1-setup.sh   # build image + start container + install deps (stays running)
sh docker/2-build.sh   # run pnpm run build inside the container
sh docker/3-run.sh     # serve static site (http://localhost:3000)
```

> Copy `.env.example` to `.env` and edit the local content source before first run. `.env` is gitignored.

A successful build removes compiler/VMD/frontpage intermediates and keeps only `gh-page-output/` for deployment. After previewing or publishing it, run `pnpm clean:generated` to remove that output as well. Cleanup removes only the disposable `dev/` synchronization copy; it never deletes `.env` or the configured external content repository.

## Local Dev Setup (VSCode IntelliSense)

Pack both `node_modules/` (root + frontpage) into a single tarball, transfer to
another machine, and restore — no network or package manager needed.

```bash
./scripts/fake-vscode-offline-nm.sh pack      # source machine: pack both node_modules -> fake-vscode-offline-nm.tar.gz
./scripts/fake-vscode-offline-nm.sh restore   # target machine: extract -> both node_modules
```

- `pack`: bundles `node_modules/` + `frontpage/node_modules/` into `fake-vscode-offline-nm.tar.gz`
  (pnpm symlinks preserved, hardlinks become standalone copies).
- `restore`: cleans both `node_modules/`, extracts the tarball, and creates a
  `.next/types/routes.d.ts` placeholder to prevent TS6053 in VSCode.
- Platform-specific native binaries (esbuild/sharp) are included but harmless —
  the TS language server only reads `.d.ts`/`.js`, never executes them, so
  cross-architecture (e.g. macOS arm64 → x86 Linux) lint results are identical.

## Content Source Config (`.env`)

| Variable | Description |
|----------|-------------|
| `USE_LOCAL_GIT=false` | Remote git mode (default), `git clone $GIT_REPO_URL` inside container during build |
| `USE_LOCAL_GIT=true` | Local git repo mode, bind mount `LOCAL_GIT_PATH` (offline capable) |
| `LOCAL_GIT_PATH` | Host path to local repo (local mode only) |
| `LOCAL_GIT_MOUNT_TARGET` | Content path read by `config/content-source.server.ts` (required in local mode) |
| `GIT_REPO_URL` | Remote repo URL (required in remote mode only) |
| `GIT_BRANCH` | Remote repo branch (required in remote mode only) |

## Offline Image

Package a fully provisioned container into a tar file for use on disconnected machines.

Packaging is always these three steps, regardless of mode:

```bash
# Clone source: https://git.example.com/clpm/v0plex.git
cd /path/to/v0plex
sh docker/1-setup.sh
docker commit v0plex-builder v0plex-offline:latest
docker save v0plex-offline:latest -o v0plex-offline.tar
```

### Remote git mode (default)

`.env`: `USE_LOCAL_GIT=false`, `GIT_REPO_URL=https://git.example.com/clpm/v0plex-markdown.git`.

**Offline install (can reach internal git, no external network):**

```bash
docker load -i v0plex-offline.tar

docker run -d --name v0plex-offline \
  -v /path/to/v0plex:/v0plex \
  -p 3000:3000 \
  -e CHROME_BIN=/usr/bin/chromium \
  -e GIT_REPO_URL=https://git.example.com/clpm/v0plex-markdown.git \
  -e GIT_BRANCH=main \
  v0plex-offline:latest sleep infinity

sh docker/2-build.sh v0plex-offline
sh docker/3-run.sh v0plex-offline
```

> Copy two things: `v0plex-offline.tar`, `/path/to/v0plex` (source).
> Source can be cloned from `https://git.example.com/clpm/v0plex.git`.
> Build auto-clones markdown content to `dev/`.

### Local git mode

`.env`: `USE_LOCAL_GIT=true`, `LOCAL_GIT_PATH=/path/to/v0plex-markdown`.

**Offline install (fully disconnected):**

```bash
docker load -i v0plex-offline.tar

docker run -d --name v0plex-offline \
  -v /path/to/v0plex:/v0plex \
  -v /path/to/v0plex-markdown:/v0plex-markdown:ro \
  -p 3000:3000 \
  -e CHROME_BIN=/usr/bin/chromium \
  -e USE_LOCAL_GIT=true \
  -e LOCAL_GIT_MOUNT_TARGET=/v0plex-markdown \
  v0plex-offline:latest sleep infinity

sh docker/2-build.sh v0plex-offline
sh docker/3-run.sh v0plex-offline
```

> Copy three things: `v0plex-offline.tar`, `/path/to/v0plex` (source), `/path/to/v0plex-markdown` (content repo).
> Build is fully offline, markdown is bind-mounted, no git needed.

### How it works

| Resource | Location | docker commit captures? |
|----------|----------|------------------------|
| node_modules | `/opt/deps/` (container writable layer) | Yes |
| .venv-pandoc | `/workspace/.venv-pandoc/` (image layer) | Yes |
| dev/ (markdown content) | `/v0plex/dev/` (bind mount) | No |
| gh-page-output (build output) | `/v0plex/gh-page-output/` (bind mount) | No, rebuild needed |
