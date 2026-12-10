# v0plex

## Install and run locally

Requires Node.js 26.x.

```bash
cp .env.example .env
./pnpm/v0plex install
```

Edit `.env` to select your content source, then build and preview:

```bash
./pnpm/v0plex export
./pnpm/v0plex serve
```

Open `http://localhost:3000`.

Optional: set `SITE_LANGUAGE` in `config/min-site.config.ts` to `'zh-cn'` or `'en'`. Only one language is enabled per build.

## Build and export with Docker

```bash
# Build an image and start its container.
./docker/v0plex build v0plex-eximbank-builder:latest v0plex-eximbank-builder

# Compile the website.
./docker/v0plex compile v0plex-eximbank-builder

# Export the website to gh-page-output/.
./docker/v0plex export v0plex-eximbank-builder
```

## Pack and restore the Docker container

```bash
# Pack the container as an offline image.
./docker/v0plex pack v0plex-eximbank-builder v0plex-eximbank-offline:latest

# Restore the offline image into a container.
./docker/v0plex load v0plex-eximbank-offline:latest v0plex-eximbank-builder
```
