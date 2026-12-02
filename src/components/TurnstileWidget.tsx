import { useEffect, useRef } from 'react'

type TurnstileApi = {
  render: (container: HTMLElement, options: Record<string, unknown>) => string
  remove: (widgetId: string) => void
}

declare global {
  interface Window {
    turnstile?: TurnstileApi
    APP_CONFIG?: { TURNSTILE_SITEKEY?: string }
    __turnstileLoading?: Promise<TurnstileApi>
  }
}

const SCRIPT_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'

// Carga el script de Cloudflare una sola vez, aunque haya varios widgets en la app.
function loadTurnstile(): Promise<TurnstileApi> {
  if (window.turnstile) return Promise.resolve(window.turnstile)
  if (!window.__turnstileLoading) {
    window.__turnstileLoading = new Promise<TurnstileApi>((resolve, reject) => {
      const script = document.createElement('script')
      script.src = SCRIPT_SRC
      script.async = true
      script.onload = () => {
        if (window.turnstile) resolve(window.turnstile)
        else reject(new Error('La verificación de seguridad no está disponible.'))
      }
      script.onerror = () => {
        window.__turnstileLoading = undefined // permite reintentar
        reject(new Error('No se pudo cargar la verificación de seguridad. Revise su conexión.'))
      }
      document.head.appendChild(script)
    })
  }
  return window.__turnstileLoading
}

type Props = {
  /** Recibe el token cuando el usuario supera la verificación, o null si caduca o falla. */
  onToken: (token: string | null) => void
  /** Mensaje para mostrar si el widget no puede cargarse. */
  onError?: (message: string) => void
}

/**
 * Widget de Cloudflare Turnstile.
 * El token es de un solo uso: para pedir uno nuevo, el componente padre debe remontar
 * el widget cambiando su `key` (después de cada intento y al cambiar de formulario).
 */
export function TurnstileWidget({ onToken, onError }: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const onTokenRef = useRef(onToken)
  const onErrorRef = useRef(onError)

  useEffect(() => {
    onTokenRef.current = onToken
    onErrorRef.current = onError
  })

  useEffect(() => {
    const sitekey = window.APP_CONFIG?.TURNSTILE_SITEKEY
    if (!sitekey) {
      onErrorRef.current?.('La verificación de seguridad no está configurada.')
      return
    }

    let cancelled = false
    let widgetId: string | undefined

    loadTurnstile()
      .then((turnstile) => {
        if (cancelled || !containerRef.current) return
        widgetId = turnstile.render(containerRef.current, {
          sitekey,
          callback: (token: string) => onTokenRef.current(token),
          'expired-callback': () => onTokenRef.current(null),
          'error-callback': () => {
            onTokenRef.current(null)
            onErrorRef.current?.('Falló la verificación de seguridad. Inténtelo de nuevo.')
          },
        })
      })
      .catch((reason: unknown) => {
        onErrorRef.current?.(reason instanceof Error ? reason.message : 'Error en la verificación de seguridad.')
      })

    return () => {
      cancelled = true
      if (widgetId !== undefined) window.turnstile?.remove(widgetId)
    }
  }, [])

  return <div ref={containerRef} className="turnstile-widget" />
}
