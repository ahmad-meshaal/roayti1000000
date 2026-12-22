FROM node:22-slim

WORKDIR /app

# Install dependencies cleanly
COPY package.json package-lock.json ./
RUN npm ci

# Copy project source and seed SQL files
COPY . .

# Build frontend (dist/) + server bundle (dist/server.cjs) + SQL assets
ENV NODE_OPTIONS="--max-old-space-size=2048"
RUN npm run build

# Ensure PGlite fallback dir is writable even on non-root Docker platforms (e.g. Hugging Face Spaces uid 1000)
RUN mkdir -p /app/database.pglite && chmod -R 777 /app/database.pglite

ENV NODE_ENV=production
ENV PORT=7860

EXPOSE 7860

CMD ["npm", "run", "start"]
