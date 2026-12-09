# syntax=docker/dockerfile:1
# Node 24 runs the generated Prisma client (.ts) natively (type stripping).
FROM node:24-alpine AS base
WORKDIR /app

# ---- build: all dependencies + generated Prisma client ----
FROM base AS build
COPY package.json package-lock.json ./
RUN npm ci
COPY prisma ./prisma
COPY prisma7.config.ts ./
RUN npx prisma7 generate
COPY . .

# ---- migrate: one-shot job that applies pending migrations ----
#   docker build --target migrate -t shortener-migrate .
FROM build AS migrate
CMD ["npx", "prisma7", "migrate", "deploy"]

# ---- runtime: production dependencies only, non-root ----
FROM base AS runtime
ENV NODE_ENV=production
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY --from=build /app/generated ./generated
COPY server.js ./
COPY src ./src
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s \
  CMD wget -qO- http://127.0.0.1:${PORT:-3000}/health || exit 1
CMD ["node", "server.js"]
