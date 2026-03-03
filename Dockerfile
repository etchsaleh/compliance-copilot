FROM node:20-alpine AS base

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

WORKDIR /app

# Install dependencies
FROM base AS deps

RUN apk add --no-cache libc6-compat openssl

COPY package.json package-lock.json* ./

RUN npm install --omit=dev

# Build application
FROM base AS builder

COPY --from=deps /app/node_modules ./node_modules
COPY . .

RUN npm install --include=dev && \
  npx prisma generate && \
  npm run build

# Production runtime
FROM base AS runner

WORKDIR /app

RUN addgroup -g 1001 -S nodejs && \
  adduser -S nextjs -u 1001

COPY --from=builder /app/next.config.mjs ./
COPY --from=builder /app/package.json ./
COPY --from=builder /app/public ./public
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/node_modules ./node_modules

USER nextjs

EXPOSE 3000

CMD ["npm", "run", "start"]

