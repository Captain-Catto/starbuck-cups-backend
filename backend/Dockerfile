FROM node:20-alpine AS deps
WORKDIR /app

COPY package*.json ./
RUN npm ci

FROM node:20-alpine AS build
WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY package*.json ./
COPY tsconfig.json ./
COPY .sequelizerc ./
COPY src ./src
COPY config ./config
COPY migrations ./migrations
COPY assets ./assets

RUN NODE_OPTIONS="--max-old-space-size=2048" npm run build

FROM node:20-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production

COPY package*.json ./
RUN apk add --no-cache ttf-freefont
RUN npm ci --omit=dev && npm cache clean --force

COPY --from=build /app/dist ./dist
COPY --from=build /app/config ./config
COPY --from=build /app/migrations ./migrations
COPY --from=build /app/.sequelizerc ./.sequelizerc
COPY --from=build /app/assets ./assets

# Only the directories the app writes to belong to node. A recursive chown of /app would copy
# every file (node_modules included) into a new image layer, roughly doubling the image size.
RUN mkdir -p /app/uploads /app/logs && chown node:node /app /app/uploads /app/logs

USER node

EXPOSE 8080

CMD ["node", "dist/index.js"]
