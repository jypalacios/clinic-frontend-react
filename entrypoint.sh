#!/bin/sh
set -eu

REPO_DIR="${REPO_DIR:-/app/repository}"
SCRIPT_DIR="${SCRIPT_DIR:-/app/scripts}"
HTML_DIR="${NGINX_HTML_DIR:-/usr/share/nginx/html}"

echo "========================================"
echo " INICIANDO FRONTEND REACT"
echo " Ambiente: ${APP_ENV:-?}"
echo "========================================"

"${SCRIPT_DIR}/sync_repo.sh"

cd "${REPO_DIR}"
echo "[entrypoint] Instalando dependencias..."
npm ci --no-audit --no-fund

echo "[entrypoint] Compilando frontend..."
npm run build

echo "[entrypoint] Actualizando archivos estáticos..."
find "${HTML_DIR}" -mindepth 1 -delete
cp -a dist/. "${HTML_DIR}/"

exec /docker-entrypoint.sh "$@"
