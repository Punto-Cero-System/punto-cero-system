FROM node:24-alpine AS base

RUN corepack enable \
    && corepack prepare pnpm@11.3.0 --activate

FROM base AS build

WORKDIR /app

COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY packages ./packages
COPY apps ./apps

RUN --mount=type=cache,id=runtime-pnpm-store,target=/pnpm/store \
    pnpm install --frozen-lockfile --prod=false --store-dir=/pnpm/store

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
