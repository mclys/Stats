import { useCallback, useEffect, useRef, useState } from 'react'

type InstallPromptEvent = Event & { prompt: () => Promise<unknown> }

const isStandalone = () => window.matchMedia?.('(display-mode: standalone)').matches ?? false

/** Of de app geïnstalleerd is, en of de browser aanbiedt hem te installeren. */
export function useInstallState() {
  const [installed, setInstalled] = useState(isStandalone)
  const [canInstall, setCanInstall] = useState(false)
  const offer = useRef<InstallPromptEvent | null>(null)

  useEffect(() => {
    const onOffer = (event: Event) => {
      event.preventDefault() // wij tonen zelf de knop Installeren
      offer.current = event as InstallPromptEvent
      setCanInstall(true)
    }
    const onInstalled = () => {
      offer.current = null
      setInstalled(true)
      setCanInstall(false)
    }
    window.addEventListener('beforeinstallprompt', onOffer)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onOffer)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  const install = useCallback(() => {
    void offer.current?.prompt()
  }, [])

  return { installed, canInstall, install }
}
