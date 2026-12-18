FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY vite.config.js ./
COPY client ./client
COPY content ./content
ARG SITE_URL
RUN npm run build && npm prune --omit=dev

FROM node:24-bookworm-slim
WORKDIR /app
# yt-dlp lists caption tracks for the transcript tool. No FFmpeg here:
# the editors encode in the visitor's browser.
RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates python3-venv && rm -rf /var/lib/apt/lists/*
RUN python3 -m venv /opt/media && /opt/media/bin/pip install --no-cache-dir 'yt-dlp[default]==2026.12.12'
ENV PATH="/opt/media/bin:${PATH}" NODE_ENV=production PORT=8080
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/client/dist ./client/dist
COPY package.json ./
COPY server/src ./server/src
COPY scripts ./scripts
USER node
RUN npm run setup
EXPOSE 8080
CMD ["node", "server/src/index.js"]
