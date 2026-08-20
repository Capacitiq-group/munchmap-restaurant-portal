# MunchMap Restaurant Portal — production image (TanStack Start SSR via Nitro node-server).
# Deployed with Docker + Coolify. No Cloudflare, no Lovable hosting dependency.

FROM node:22-alpine AS build
WORKDIR /app

# Install dependencies first so Docker can cache this layer.
COPY package.json bun.lock ./
RUN npm install --no-audit --no-fund

# Build the SSR application. Nitro is pinned to the node-server preset in vite.config.ts.
COPY . .
RUN npm run build

FROM node:22-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
# Coolify injects PORT at runtime; the Nitro node server reads PORT and HOST.
ENV PORT=3000
ENV HOST=0.0.0.0
EXPOSE 3000

# Nitro's node-server output is self-contained (dependencies are bundled).
COPY --from=build /app/.output ./.output

USER node
CMD ["node", ".output/server/index.mjs"]
