# 1) Build the React app
FROM node:22-alpine AS web
WORKDIR /web
COPY web/package*.json ./
RUN npm ci
COPY web/ ./
RUN npm run build

# 2) Build the Express server
FROM node:22-alpine AS server
WORKDIR /server
COPY server/package*.json ./
RUN npm ci
COPY server/ ./
RUN npm run build && npm prune --omit=dev

# 3) Runtime image
FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production WEB_DIST=/app/web
COPY --from=server /server/node_modules ./node_modules
COPY --from=server /server/dist ./dist
COPY --from=server /server/migrations ./migrations
COPY --from=web /web/dist ./web
EXPOSE 3000
CMD ["node", "dist/index.js"]