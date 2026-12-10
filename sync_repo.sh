#!/bin/sh
# Sincroniza el repositorio del frontend con la rama configurada.
set -eu

log()   { echo "[sync_repo] $*"; }
fail()  { echo "[sync_repo] ERROR: $*" >&2; exit 1; }
clean() { printf '%s' "$1" | tr -d '\r' | sed 's/^[[:space:]]*//; s/[[:space:]]*$//'; }

REPO_URL=$(clean "${GITHUB_REPO_URL:-}")
BRANCH=$(clean "${GITHUB_BRANCH:-}")
ENV_NAME=$(clean "${APP_ENV:-}")
REPO_DIR="${REPO_DIR:-/app/repository}"

[ -n "$REPO_URL" ] || fail "GITHUB_REPO_URL no está configurado."
[ -n "$BRANCH" ]   || fail "GITHUB_BRANCH no está configurado."

case "$ENV_NAME" in
    development|dev) EXPECTED="develop" ;;
    staging)         EXPECTED="staging" ;;
    production|prod) EXPECTED="main" ;;
    *) fail "APP_ENV='${ENV_NAME}' inválido (development | staging | production)." ;;
esac

if [ "$BRANCH" != "$EXPECTED" ]; then
    if [ "${ALLOW_BRANCH_MISMATCH:-false}" = "true" ]; then
        log "ADVERTENCIA: APP_ENV=${ENV_NAME} esperaba '${EXPECTED}' pero GITHUB_BRANCH='${BRANCH}'."
    else
        fail "APP_ENV=${ENV_NAME} requiere GITHUB_BRANCH='${EXPECTED}' (recibido '${BRANCH}')."
    fi
fi

export GIT_TERMINAL_PROMPT=0
if [ -n "${GITHUB_TOKEN:-}" ]; then
    AUTH=$(printf 'x-access-token:%s' "$GITHUB_TOKEN" | base64 | tr -d '\n')
    export GIT_CONFIG_COUNT=1
    export GIT_CONFIG_KEY_0="http.extraheader"
    export GIT_CONFIG_VALUE_0="Authorization: Basic ${AUTH}"
fi

log "Repositorio: ${REPO_URL}"
log "Rama:        ${BRANCH} (ambiente: ${ENV_NAME})"

if [ ! -d "${REPO_DIR}/.git" ]; then
    log "Repositorio no encontrado. Clonando..."
    mkdir -p "${REPO_DIR}"
    find "${REPO_DIR}" -mindepth 1 -delete
    git clone --branch "${BRANCH}" --single-branch "${REPO_URL}" "${REPO_DIR}" \
        || fail "No se pudo clonar (¿red, token o rama inexistente?)."
else
    cd "${REPO_DIR}"
    git remote set-url origin "${REPO_URL}"
    git fetch --prune origin "+refs/heads/${BRANCH}:refs/remotes/origin/${BRANCH}" \
        || fail "No se pudo actualizar desde Git."
    git checkout -f -B "${BRANCH}" "origin/${BRANCH}" \
        || fail "No se pudo seleccionar la rama '${BRANCH}'."
    git reset --hard "origin/${BRANCH}" \
        || fail "No se pudo aplicar el último commit."
    git clean -fd
fi

cd "${REPO_DIR}"
log "Commit actual: $(git log -1 --format='%h %s (%an)')"
