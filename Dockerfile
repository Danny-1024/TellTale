# 使用 Node 运行时构建 Vue 静态资源和真实 workerd Worker 制品。
FROM node:24-bookworm-slim AS build

ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH
RUN apt-get update \
  && apt-get install -y --no-install-recommends ca-certificates \
  && rm -rf /var/lib/apt/lists/*
RUN corepack enable

WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps ./apps
COPY packages ./packages
COPY wrangler.jsonc ./
RUN pnpm install --frozen-lockfile
COPY . .
# 仅接受非敏感的公开提交号。源码内容摘要独立计算，便于未传入 Git 信息的部署核对。
ARG TELLTALE_COMMIT_SHA
RUN pnpm build:worker \
  && pnpm exec wrangler deploy --dry-run --config wrangler.jsonc --outdir apps/worker/.generated/bundle \
  && node apps/worker/operations/release.mjs "$TELLTALE_COMMIT_SHA" apps/worker/.generated/bundle/release.json

FROM node:24-bookworm-slim AS runtime

ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH
ENV NODE_ENV=production
RUN apt-get update \
  && apt-get install -y --no-install-recommends ca-certificates \
  && rm -rf /var/lib/apt/lists/*
RUN corepack enable

WORKDIR /app
COPY --from=build /app/package.json /app/pnpm-lock.yaml /app/pnpm-workspace.yaml /app/wrangler.jsonc /app/tsconfig.base.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/apps ./apps
COPY --from=build /app/packages ./packages
COPY --from=build /app/docker-entrypoint.sh ./docker-entrypoint.sh
RUN chmod 755 /app/docker-entrypoint.sh && mkdir -p /app/.wrangler/state /app/.wrangler/backups
HEALTHCHECK --interval=30s --timeout=8s --start-period=45s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||8787)+'/health/ready').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

EXPOSE 8787
ENTRYPOINT ["/app/docker-entrypoint.sh"]
