import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { EngineClient } from './engine/client'
import './styles/tokens.css'
import './styles/app.css'

const engine = new EngineClient(
  () => new Worker(new URL('./engine/worker.ts', import.meta.url), { type: 'module' }),
  new URL('.', document.baseURI).href,
)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App engine={engine} />
  </StrictMode>,
)
