FROM node:22-alpine AS build
ARG APP_VERSION=1.0.0
ENV APP_VERSION=$APP_VERSION
# Directorio de trabajo dentro del contenedor; Docker lo crea automáticamente.
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:1.27-alpine
RUN apk add --no-cache git nodejs npm
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY security-headers.inc /etc/nginx/snippets/security-headers.inc
COPY --from=build /app/dist /usr/share/nginx/html
COPY 40-config.sh /docker-entrypoint.d/40-config.sh
COPY entrypoint.sh /entrypoint.sh
COPY sync_repo.sh /app/scripts/sync_repo.sh
RUN sed -i 's/\r$//' /docker-entrypoint.d/40-config.sh /entrypoint.sh /app/scripts/sync_repo.sh \
  && chmod +x /docker-entrypoint.d/40-config.sh /entrypoint.sh /app/scripts/sync_repo.sh
ENV TURNSTILE_SITEKEY=""
EXPOSE 8091
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1:8091/ || exit 1
ENTRYPOINT ["/entrypoint.sh"]
CMD ["nginx", "-g", "daemon off;"]
