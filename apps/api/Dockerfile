FROM node:22-bookworm-slim AS base
WORKDIR /app
RUN corepack enable

FROM base AS deps
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml* ./
COPY apps/api/package.json apps/api/
COPY packages/shared-types/package.json packages/shared-types/
COPY packages/game-math/package.json packages/game-math/
COPY packages/wallet-ledger/package.json packages/wallet-ledger/
COPY packages/validation/package.json packages/validation/
COPY packages/security/package.json packages/security/
COPY packages/configuration/package.json packages/configuration/
COPY packages/game-renderer/package.json packages/game-renderer/
COPY packages/ui/package.json packages/ui/
RUN pnpm install --frozen-lockfile=false

FROM deps AS build
COPY tsconfig.base.json ./
COPY packages ./packages
COPY apps/api ./apps/api
RUN pnpm --filter @hilball/shared-types build \
 && pnpm --filter @hilball/game-math build \
 && pnpm --filter @hilball/wallet-ledger build \
 && pnpm --filter @hilball/validation build \
 && pnpm --filter @hilball/security build \
 && pnpm --filter @hilball/configuration build \
 && pnpm --filter @hilball/api prisma:generate \
 && pnpm --filter @hilball/api build

FROM base AS runner
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /app /app
WORKDIR /app/apps/api
EXPOSE 3001
CMD ["node", "dist/main.js"]
