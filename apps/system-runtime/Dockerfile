FROM node:22-alpine AS base

RUN corepack enable \
    && corepack prepare pnpm@11.3.0 --activate

FROM base AS build

WORKDIR /app

COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY apps/system-runtime/package.json ./apps/system-runtime/package.json
COPY packages/contracts/package.json ./packages/contracts/package.json
COPY packages/core-client/package.json ./packages/core-client/package.json
COPY packages/runtime-application/package.json ./packages/runtime-application/package.json
COPY packages/runtime-bridge/package.json ./packages/runtime-bridge/package.json
COPY packages/runtime-contracts/package.json ./packages/runtime-contracts/package.json
COPY packages/runtime-infrastructure/package.json ./packages/runtime-infrastructure/package.json
COPY packages/runtime-services/package.json ./packages/runtime-services/package.json
COPY packages/universal-adapter/package.json ./packages/universal-adapter/package.json

RUN --mount=type=cache,id=runtime-pnpm-store,target=/pnpm/store \
    pnpm install --frozen-lockfile --prod=false --store-dir=/pnpm/store

COPY packages ./packages
COPY apps/system-runtime ./apps/system-runtime

RUN pnpm --filter punto-cero-system-runtime... build

FROM base AS runtime

ENV NODE_ENV=production
ENV RUNTIME_HOST=0.0.0.0
ENV RUNTIME_PORT=3456

WORKDIR /app

COPY --from=build /app /app

USER node

EXPOSE 3456

CMD ["pnpm", "--filter", "punto-cero-system-runtime", "start"]
