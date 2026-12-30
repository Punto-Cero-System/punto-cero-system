FROM node:24-alpine AS base

RUN --mount=type=secret,id=roots if [ -f /run/secrets/roots ]; then export NODE_EXTRA_CA_CERTS=/run/secrets/roots; fi; npm install --global pnpm@11.3.0

FROM base AS build

WORKDIR /app

COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY packages ./packages
COPY apps ./apps

RUN --mount=type=secret,id=roots --mount=type=cache,id=runtime-pnpm-store,target=/pnpm/store \
    if [ -f /run/secrets/roots ]; then export NODE_EXTRA_CA_CERTS=/run/secrets/roots; fi; pnpm install --frozen-lockfile --prod=false --store-dir=/pnpm/store

RUN pnpm --filter punto-cero-system-runtime... build

FROM base AS runtime

ENV NODE_ENV=production
ENV RUNTIME_HOST=0.0.0.0
ENV RUNTIME_PORT=3456

WORKDIR /app

COPY --from=build --chown=node:node /app /app

USER node

EXPOSE 3456

CMD ["node", "apps/system-runtime/dist/main.js"]
