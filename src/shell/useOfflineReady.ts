import { useEffect, useState } from 'react'
import type { ReportState } from './reportText'

export type RegisterServiceWorker = (options: {
  immediate?: boolean
  onOfflineReady?: () => void
  onRegisteredSW?: (url: string, registration: ServiceWorkerRegistration | undefined) => void
  onRegisterError?: (error: unknown) => void
}) => unknown

type OfflineState = ReportState['offline']

/**
 * Of de app zonder internet kan starten. De bestanden worden opgeslagen door
 * de service worker; `register` meldt die aan (in de app: registerSW van
 * vite-plugin-pwa).
 */
export function useOfflineReady(
  register: RegisterServiceWorker,
  supported: boolean = 'serviceWorker' in navigator,
): OfflineState {
  const [state, setState] = useState<OfflineState>(supported ? 'pending' : 'unsupported')

  useEffect(() => {
    if (!supported) return
    // Eenmaal klaar blijft klaar: een mislukte update neemt offline gebruik niet weg.
    const settle = (next: OfflineState) => setState((current) => (current === 'ready' ? current : next))

    register({
      immediate: true,
      onOfflineReady: () => settle('ready'),
      onRegisterError: () => settle('failed'),
      onRegisteredSW: (_url, registration) => {
        if (!registration) return
        if (registration.active) settle('ready')
        const installing = registration.installing
        installing?.addEventListener('statechange', () => {
          if (installing.state === 'redundant') settle('failed')
        })
      },
    })
  }, [register, supported])

  return state
}
