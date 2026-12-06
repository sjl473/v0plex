# v0plex

## 1. Configure

```bash
cp .env.example .env
```

Edit `.env` and choose one content source:

```dotenv
# Remote Git
CONTENT_SOURCE=git
GIT_REPO_URL=https://github.com/sjl473/v0plex-markdown.git
GIT_BRANCH=main

# Or Local folder
CONTENT_SOURCE=local-folder
LOCAL_FOLDER_PATH=/absolute/path/to/docs
```

Do not store secrets in `.env`; it is intentionally tracked.

Metadata rules: `git`, `default`, and omitted fields all require a committed file in a Git repository. `created_at` uses the first commit, `last_updated_at` uses the latest commit, and `authors` uses unique commit authors. Missing Git history fails the export. Explicit dates or author arrays override Git:

```yaml
created_at: git
last_updated_at: git
authors: git
```

Optional: set an edit-link prefix in `config/min-site.config.ts`:

```ts
export const EDIT_THIS_PAGE_URL = 'https://git.example.com/team/docs/edit/main';
```

## 2. Build and export with Docker

Run the commands in order. Image and container names are required; use unique names for each project instance:

```bash
# Build image v0plex-eximbank-builder:latest and start container v0plex-eximbank-builder.
# This installs dependencies but does not compile the website.
./docker/v0plex build v0plex-eximbank-builder:latest v0plex-eximbank-builder

# Compile the website inside container v0plex-eximbank-builder.
./docker/v0plex compile v0plex-eximbank-builder

# Copy the website to host gh-page-output/.
./docker/v0plex export v0plex-eximbank-builder
```

To include `vmd-archive.zip`:

```bash
./docker/v0plex compile v0plex-eximbank-builder --archive
./docker/v0plex export v0plex-eximbank-builder
```

The build step uses the host proxy settings temporarily and unsets them after the build.

## 3. Pack and restore the Docker container

```bash
# Pack container v0plex-eximbank-builder as image v0plex-eximbank-offline:latest.
# Replace v0plex-offline.tar.gz after a successful export.
./docker/v0plex pack v0plex-eximbank-builder v0plex-eximbank-offline:latest

# Load v0plex-eximbank-offline:latest from v0plex-offline.tar.gz.
# Recreate container v0plex-eximbank-builder from that image.
./docker/v0plex load v0plex-eximbank-offline:latest v0plex-eximbank-builder
```

## 4. Install and export with local pnpm

Requirements: Node.js 26.x. If global pnpm is missing, the entry uses Corepack or `npx pnpm@10` automatically.

```bash
./pnpm/v0plex install
./pnpm/v0plex export
```

To include `vmd-archive.zip`:

```bash
./pnpm/v0plex export --archive
```

## 5. Serve the static website locally

After either Docker export or local pnpm export:

```bash
./pnpm/v0plex serve
```

Open `http://localhost:3000`.

To use another port:

```bash
PORT=3001 ./pnpm/v0plex serve
```

## 6. Run tests

```bash
pnpm exec tsx --env-file=.env --test tests/vmd/*.test.ts
```
