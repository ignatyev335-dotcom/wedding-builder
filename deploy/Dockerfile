FROM node:22-bookworm-slim AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*

FROM base AS deps
COPY package.json package-lock.json ./
COPY prisma ./prisma
RUN npm ci --no-audit --no-fund

# VPS is x86-64 v1: both upstream sharp binaries (SSE4.2) and Wasm SIMD
# are unsupported. Build the locked addon and libvips for the baseline ISA.
FROM base AS raster
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential curl meson pkg-config xz-utils libglib2.0-dev libexpat1-dev \
    libjpeg62-turbo-dev libpng-dev libwebp-dev libexif-dev liblcms2-dev librsvg2-dev libpango1.0-dev
RUN curl -fsSL --retry 3 https://github.com/libvips/libvips/releases/download/v8.18.8/vips-8.18.8.tar.xz -o vips.tar.xz \
    && echo "7871fc98498d90879d866b7de46cb52209dc859de7662dd6f596e7b0ff95014b  vips.tar.xz" | sha256sum -c - \
    && mkdir vips && tar -xJf vips.tar.xz -C vips --strip-components=1 \
    && meson setup out vips --prefix=/usr/local --libdir=lib --buildtype=release \
        -Dauto_features=disabled -Dexamples=false -Dmodules=disabled \
        -Djpeg=enabled -Dpng=enabled -Dwebp=enabled -Drsvg=enabled -Dzlib=enabled \
        -Dexif=enabled -Dlcms=enabled -Dpangocairo=enabled -Dfontconfig=enabled \
    && meson install -C out --strip
# Only headers are needed; use the compiler driver and Node headers bundled with npm/Node.
RUN curl -fsSL --retry 3 https://registry.npmjs.org/node-addon-api/-/node-addon-api-8.9.2.tgz -o headers.tgz \
    && echo "4cd65698541b19a33f798f1dc25c02c6ed1c9d7749b8824b1a1ccecdd197c8ea  headers.tgz" | sha256sum -c - \
    && mkdir -p node_modules/node-addon-api && tar -xzf headers.tgz -C node_modules/node-addon-api --strip-components=1
COPY --from=deps /app/node_modules/sharp ./node_modules/sharp
COPY --from=deps /app/node_modules/detect-libc ./node_modules/detect-libc
COPY --from=deps /app/node_modules/semver ./node_modules/semver
WORKDIR /app/node_modules/sharp/src
RUN pkg-config --atleast-version=8.18.8 vips-cpp \
    && node /usr/local/lib/node_modules/npm/node_modules/node-gyp/bin/node-gyp.js rebuild --nodedir=/usr/local --jobs=2

FROM deps AS build
COPY src ./src
COPY public ./public
COPY scripts ./scripts
COPY next.config.ts postcss.config.mjs tsconfig.json ./
RUN npm run build && rm -rf .next/cache

FROM base AS runtime
ENV NODE_ENV=production MALLOC_ARENA_MAX=2
RUN apt-get update && apt-get install -y --no-install-recommends \
    libjpeg62-turbo libpng16-16 libwebp7 libwebpmux3 libwebpdemux2 libexif12 liblcms2-2 \
    librsvg2-2 libpangocairo-1.0-0 libexpat1 fonts-dejavu-core && rm -rf /var/lib/apt/lists/*
COPY --from=raster /usr/local/lib/libvips*.so* /usr/local/lib/
RUN ldconfig
COPY --from=build /app/package*.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=raster /app/node_modules/sharp/src/build/Release/sharp-*.node ./node_modules/sharp/src/build/Release/
COPY --from=build /app/prisma ./prisma
COPY --from=build /app/.next ./.next
COPY --from=build /app/public ./public
COPY --from=build /app/scripts/seo-report.mjs /app/scripts/indexnow.mjs ./scripts/
COPY --from=build /app/src/lib/prisma.ts /app/src/lib/system-settings.ts ./src/lib/
COPY --from=build /app/src/features/analytics/metrics.ts ./src/features/analytics/
RUN mkdir -p .next/cache public/uploads private-media && chown node:node .next/cache public/uploads private-media
USER node
# Check that we use our own binary even when CI itself supports SSE4.2.
RUN node -e 'const sharp=require("sharp"); \
    if (!Object.keys(require.cache).some(f=>f.includes("/sharp/src/build/Release/") && f.endsWith(".node"))) throw Error("missing baseline sharp"); \
    sharp({text:{text:"Павел и Ярослава",font:"Geist 42",fontfile:process.cwd()+"/node_modules/next/dist/compiled/@vercel/og/Geist-Regular.ttf",rgba:true}}).png().toBuffer() \
      .then(input=>sharp("public/invitations/scarf/kerchief.webp").resize(800,450,{fit:"contain"}).composite([{input}]).jpeg().toBuffer());'
CMD ["node", "node_modules/next/dist/bin/next", "start", "-H", "0.0.0.0"]
