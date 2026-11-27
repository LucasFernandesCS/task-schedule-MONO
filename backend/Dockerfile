FROM node:22-alpine@sha256:1314fb30ec37592d5845e5a160d522c0e680972aa534549940b8d73bde88481a AS base
WORKDIR /app
RUN apk add --no-cache openssl

FROM base AS build
COPY package*.json ./
COPY prisma ./prisma
RUN npm ci && npm run generate
COPY tsconfig.json ./
COPY src ./src
RUN npm run check && npm run build

FROM build AS production-deps
RUN npm prune --omit=dev

FROM base AS api
COPY --from=production-deps /app/node_modules ./node_modules
COPY --from=build /app/package*.json ./
COPY --from=build /app/prisma ./prisma
COPY --from=build /app/dist ./dist
USER node
EXPOSE 3000
CMD ["sh", "-c", "npm run migrate && exec node dist/server.js"]
