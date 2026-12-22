# Builds the store website for Dokploy.
# Build from the REPOSITORY ROOT with this file: docker build -f frontend/Dockerfile .
# (Dokploy: Build Type = Dockerfile, Build Path = /frontend, Dockerfile Path = Dockerfile.)
# Frontend/Dockerfile.dockerignore decides which files Docker may see; it replaces the
# backend's root .dockerignore for this build.
# Needs the build argument NEXT_PUBLIC_API_URL (the backend's public https address).
# It is baked into the site when it is built, so changing it means rebuilding.

FROM node:26-slim AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
ARG NEXT_PUBLIC_API_URL
ENV NEXT_PUBLIC_API_URL=${NEXT_PUBLIC_API_URL}
RUN test -n "$NEXT_PUBLIC_API_URL" || (echo "Set the build argument NEXT_PUBLIC_API_URL" && exit 1)
RUN npm run build

FROM node:26-slim
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1
COPY --from=build --chown=node:node /app/package.json /app/next.config.ts ./
COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/public ./public
COPY --from=build --chown=node:node /app/.next ./.next
USER node
EXPOSE 3000
CMD ["node_modules/.bin/next", "start", "-H", "0.0.0.0", "-p", "3000"]
