# syntax=docker/dockerfile:1
# API + SPA image. The web app is built here too, so the API host can serve the app as a
# fallback when a client cannot use the Cloudflare workers.dev certificate.
FROM node:22-alpine AS build

WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

COPY tsconfig.json ./
COPY web ./web
RUN node node_modules/vite/bin/vite.js build --config web/vite.config.ts
# keep only production dependencies in node_modules for the runtime stage
RUN npm prune --omit=dev

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production

COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/web/dist ./web/dist
COPY server ./server
COPY package.json package-lock.json ./

# PORT and the rest of the environment are passed in by the Container/Render binding.
EXPOSE 5555
CMD ["node", "node_modules/tsx/dist/cli.mjs", "server/src/index.ts"]
