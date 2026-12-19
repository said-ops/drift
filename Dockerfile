FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY vite.config.js ./
COPY client ./client
COPY content ./content
# The real address. This is what turns indexing on: canonicals,
# sitemap.xml, robots.txt, and no noindex. Override for a test deploy.
ARG SITE_URL=https://drifteditor.com
RUN npm run build && npm prune --omit=dev

FROM node:24-bookworm-slim
WORKDIR /app
# Static only: every tool encodes in the visitor's browser, so there is
# no FFmpeg, no Python and nothing to set up here.
ENV NODE_ENV=production PORT=8080
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/client/dist ./client/dist
COPY package.json ./
COPY server/src ./server/src
USER node
EXPOSE 8080
CMD ["node", "server/src/index.js"]
