import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import { App } from './App'
import { EngineClient } from './engine/client'
import { useInstallState } from './shell/useInstallState'
import { useOfflineReady } from './shell/useOfflineReady'
import './styles/tokens.css'
import './styles/app.css'

const engine = new EngineClient(
  () => new Worker(new URL('./engine/worker.ts', import.meta.url), { type: 'module' }),
  new URL('.', document.baseURI).href,
)

function Root() {
  const offline = useOfflineReady(registerSW)
  const install = useInstallState()
  return <App engine={engine} offline={offline} install={install} />
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
)
