# Se copia a /etc/nginx/snippets/security-headers.inc y se incluye en cada location estática.
# (add_header de un location reemplaza a los del server, por eso se incluye en cada uno.)
add_header X-Content-Type-Options "nosniff" always;
add_header X-Frame-Options "DENY" always;
add_header Referrer-Policy "strict-origin-when-cross-origin" always;

# CSP: permite solo recursos propios y el dominio de Cloudflare Turnstile.
# Si algo se bloquea en staging, cambie el nombre a Content-Security-Policy-Report-Only
# para que el navegador solo avise en la consola, revise qué falta y vuelva a activarlo.
add_header Content-Security-Policy "default-src 'self'; script-src 'self' https://challenges.cloudflare.com; frame-src https://challenges.cloudflare.com; connect-src 'self' https://challenges.cloudflare.com; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; font-src 'self' data:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'" always;
