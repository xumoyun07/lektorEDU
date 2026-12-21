# syntax=docker/dockerfile:1
# API image for Cloudflare Containers. Built and pushed by `wrangler deploy`.
FROM node:22-alpine

WORKDIR /app
ENV NODE_ENV=production

COPY package.json package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund

COPY server ./server

# PORT and the rest of the environment are passed in by the Container binding.
EXPOSE 5555
CMD ["node", "node_modules/tsx/dist/cli.mjs", "server/src/index.ts"]
