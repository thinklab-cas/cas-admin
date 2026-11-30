# Web quản trị (tĩnh) + Caddy reverse proxy có TLS.  Build từ thư mục gốc repo cas-admin:
#   docker build -t cas-admin .
FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json tsconfig.base.json ./
COPY shared shared
RUN npm ci --ignore-scripts && npm run build:shared
COPY . .
RUN npx tsc --noEmit && npx vite build

FROM caddy:2-alpine
COPY --from=build /app/dist /srv/admin
COPY Caddyfile /etc/caddy/Caddyfile
