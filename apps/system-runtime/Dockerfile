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

RUN --mount=type=secret,id=roots --mount=type=cache,id=runtime-pnpm-store,target=/pnpm/store \
    if [ -f /run/secrets/roots ]; then export NODE_EXTRA_CA_CERTS=/run/secrets/roots; fi; pnpm --filter punto-cero-system-runtime deploy --prod --legacy --store-dir=/pnpm/store /out

FROM scratch AS runtime
COPY --from=base /lib/ld-musl-*.so.1 /lib/
COPY --from=base /usr/lib/libstdc++.so.6* /usr/lib/libgcc_s.so.1 /usr/lib/
COPY --from=base /usr/local/bin/node /usr/local/bin/node
COPY --from=base /etc/ssl/certs/ca-certificates.crt /etc/ssl/certs/ca-certificates.crt
ENV NODE_ENV=production RUNTIME_HOST=0.0.0.0 RUNTIME_PORT=3456
WORKDIR /app
COPY --from=build --chown=1000:1000 /out/ /app/
USER 1000:1000
EXPOSE 3456
CMD ["/usr/local/bin/node", "dist/main.js"]
