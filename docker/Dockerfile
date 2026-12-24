# Pair the official Node.js binaries with an older glibc userland for Docker 18.09.
FROM public.ecr.aws/docker/library/node:26.15.1-bookworm-slim AS node26
FROM public.ecr.aws/docker/library/debian:bullseye-slim

COPY --from=node26 /usr/local/ /usr/local/

RUN sed -i 's|http://deb.debian.org|http://archive.debian.org|g' /etc/apt/sources.list && \
    echo 'Acquire::Check-Valid-Until "false";' > /etc/apt/apt.conf.d/99archive && \
    apt-get update && \
    apt-get install -y --no-install-recommends ca-certificates git libatomic1 libstdc++6 && \
    rm -rf /var/lib/apt/lists/* && \
    npm install -g pnpm@10.34.9 && \
    npm cache clean --force

ENV NEXT_TELEMETRY_DISABLED=1 \
    IBM_TELEMETRY_DISABLED=true \
    PNPM_CONFIG_VERIFY_DEPS_BEFORE_RUN=false

WORKDIR /opt/deps
COPY package.json pnpm-lock.yaml ./
COPY docker/pnpm-workspace.yaml ./
# Proxy build args apply only to dependency installation and are not persisted.
RUN pnpm install --frozen-lockfile && \
    unset HTTP_PROXY HTTPS_PROXY ALL_PROXY NO_PROXY http_proxy https_proxy all_proxy no_proxy

WORKDIR /workspace/v0plex
CMD ["sleep", "infinity"]
