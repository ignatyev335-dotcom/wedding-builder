FROM node:22-bookworm-slim AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*

FROM base AS build
COPY package.json package-lock.json ./
COPY prisma ./prisma
RUN npm ci --no-audit --no-fund
COPY src ./src
COPY public ./public
COPY scripts ./scripts
COPY next.config.ts postcss.config.mjs tsconfig.json ./
RUN npm run build && rm -rf .next/cache

FROM base AS runtime
ENV NODE_ENV=production MALLOC_ARENA_MAX=2
COPY --from=build /app/package*.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/prisma ./prisma
COPY --from=build /app/.next ./.next
COPY --from=build /app/public ./public
COPY --from=build /app/scripts/seo-report.mjs /app/scripts/indexnow.mjs ./scripts/
COPY --from=build /app/src/lib/prisma.ts /app/src/lib/system-settings.ts ./src/lib/
COPY --from=build /app/src/features/analytics/metrics.ts ./src/features/analytics/
RUN mkdir -p .next/cache public/uploads private-media && chown node:node .next/cache public/uploads private-media
USER node
CMD ["node", "node_modules/next/dist/bin/next", "start", "-H", "0.0.0.0"]
