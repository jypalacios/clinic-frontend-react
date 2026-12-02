import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  // APP_VERSION no tiene prefijo VITE_: se lee del entorno (build de Docker) o del .env local.
  const appVersion = process.env.APP_VERSION ?? loadEnv(mode, process.cwd(), 'APP_').APP_VERSION ?? '1.0.0'

  // En desarrollo no hay Nginx que genere /config.js (ver 40-config.sh), así que Vite lo sirve.
  const siteKey = (process.env.TURNSTILE_SITEKEY ?? loadEnv(mode, process.cwd(), 'TURNSTILE_').TURNSTILE_SITEKEY ?? '')
    .replace(/[^A-Za-z0-9_-]/g, '')
  const devConfigJs: Plugin = {
    name: 'dev-config-js',
    configureServer(server) {
      server.middlewares.use('/config.js', (_req, res) => {
        res.setHeader('Content-Type', 'application/javascript')
        res.setHeader('Cache-Control', 'no-store')
        res.end(`window.APP_CONFIG = { TURNSTILE_SITEKEY: "${siteKey}" };`)
      })
    },
  }

  return {
    plugins: [react(), devConfigJs],
    define: {
      __APP_VERSION__: JSON.stringify(appVersion),
    },
    server: {
      proxy: {
        '/api': {
          target: env.VITE_API_PROXY_TARGET ?? 'http://localhost:8090',
          changeOrigin: true,
        },
      },
    },
  }
})
