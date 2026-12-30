# syntax=docker/dockerfile:1.7
# 构建上下文为仓库根目录。管理页会引用 script/uniseek 的标注契约，不能只打包 frontend/。

FROM node:24.22.3-alpine AS deps

WORKDIR /workspace/frontend

ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH
RUN corepack enable

COPY frontend/package.json frontend/pnpm-lock.yaml frontend/pnpm-workspace.yaml ./
RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store \
    pnpm install --frozen-lockfile

FROM node:24.22.3-alpine AS build

WORKDIR /workspace/frontend

ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH
RUN corepack enable

COPY --from=deps /workspace/frontend/node_modules ./node_modules
COPY frontend/ ./
COPY script/uniseek/analysis-result.schema.json /workspace/script/uniseek/analysis-result.schema.json

ARG VITE_APP_ENV=PROD
ENV VITE_APP_ENV=$VITE_APP_ENV
RUN pnpm run build

FROM caddy:2.11-alpine

COPY frontend/Caddyfile /etc/caddy/Caddyfile
COPY frontend/docker-entrypoint.sh /usr/bin/docker-entrypoint.sh
COPY --from=build /workspace/frontend/dist /srv

EXPOSE 80

ENTRYPOINT ["/usr/bin/docker-entrypoint.sh"]
CMD ["caddy", "run", "--config", "/etc/caddy/Caddyfile", "--adapter", "caddyfile"]
