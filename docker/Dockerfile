# Build the runtime image and install all project dependencies in one step.
FROM public.ecr.aws/docker/library/alpine:edge

RUN apk add --no-cache ca-certificates git nodejs npm && npm install -g pnpm@10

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
