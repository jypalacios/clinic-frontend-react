#!/bin/sh
# Se ejecuta al arrancar el contenedor nginx (imágenes oficiales ejecutan /docker-entrypoint.d/*.sh).
# Genera /config.js con la sitekey de Turnstile para que una misma imagen sirva en dev, staging y producción.
set -eu

HTML_DIR="${NGINX_HTML_DIR:-/usr/share/nginx/html}"

# La sitekey es pública, pero se filtra a caracteres seguros para no romper el JavaScript generado.
SITEKEY="$(printf '%s' "${TURNSTILE_SITEKEY:-}" | tr -cd 'A-Za-z0-9_-')"

if [ -z "$SITEKEY" ]; then
  echo "40-config.sh: AVISO: TURNSTILE_SITEKEY no está definida; el captcha no podrá mostrarse." >&2
fi

cat > "$HTML_DIR/config.js" <<EOF
window.APP_CONFIG = { TURNSTILE_SITEKEY: "${SITEKEY}" };
EOF

echo "40-config.sh: config.js generado en $HTML_DIR"
