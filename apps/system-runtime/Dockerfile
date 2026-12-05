FROM node:22-alpine

ENV NODE_ENV=production
ENV RUNTIME_HOST=0.0.0.0
ENV RUNTIME_PORT=3456

WORKDIR /app

COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY packages ./packages
COPY apps/system-runtime ./apps/system-runtime

RUN corepack enable \
    && corepack prepare pnpm@11.3.0 --activate \
    && pnpm install --frozen-lockfile \
    && pnpm --filter punto-cero-system-runtime... build

USER node

EXPOSE 3456

CMD ["pnpm", "--filter", "punto-cero-system-runtime", "start"]
