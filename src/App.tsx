import { useCallback, useEffect, useState } from 'react'
import logo from './assets/lean-nederland.png'
import type { EngineClient } from './engine/client'
import { currentBrowser } from './shell/browser'
import { reportText, type ReportState } from './shell/reportText'
import { Steps } from './shell/Steps'
import { TestReport } from './shell/TestReport'

export type Engine = Pick<EngineClient, 'init' | 'onProgress' | 'restart'>

export type InstallState = { installed: boolean; canInstall: boolean; install: () => void }

type Props = {
  engine: Engine
  protocol?: string
  offline?: ReportState['offline']
  install?: InstallState
}

const NOT_INSTALLABLE: InstallState = { installed: false, canInstall: false, install: () => undefined }

function useEngineState(engine: Engine, enabled: boolean) {
  const [state, setState] = useState<ReportState['engine']>({ status: 'loading', stage: 'runtime' })

  const start = useCallback(() => {
    setState({ status: 'loading', stage: 'runtime' })
    engine.init().then(
      (info) => setState({ status: 'ready', info }),
      (error: unknown) => {
        if ((error as { errorType?: string }).errorType === 'Restarted') return
        setState({ status: 'failed', message: error instanceof Error ? error.message : String(error) })
      },
    )
  }, [engine])

  useEffect(() => {
    if (!enabled) return
    const stop = engine.onProgress((stage) =>
      setState((current) => (current.status === 'loading' ? { status: 'loading', stage } : current)),
    )
    start()
    return stop
  }, [engine, enabled, start])

  const retry = useCallback(() => {
    engine.restart()
    start()
  }, [engine, start])

  return { state, retry }
}

function CopyReport({ state, version }: { state: ReportState; version: string }) {
  const [feedback, setFeedback] = useState('')

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(reportText(state, version))
      setFeedback('Gekopieerd')
    } catch {
      setFeedback('Kopiëren lukt niet in deze browser')
    }
    setTimeout(() => setFeedback(''), 2500)
  }

  return (
    <div className="copy">
      <button type="button" className="button" onClick={copy}>
        Kopieer testrapport
      </button>
      <span className="copy-feedback" role="status">
        {feedback}
      </span>
    </div>
  )
}

export function App({ engine, protocol = location.protocol, offline = 'unsupported', install }: Props) {
  const openedFromFolder = protocol === 'file:'
  const { state: engineState, retry } = useEngineState(engine, !openedFromFolder)
  const { installed, canInstall, install: startInstall } = install ?? NOT_INSTALLABLE

  const state: ReportState = { engine: engineState, offline, installed, canInstall, browser: currentBrowser() }
  const version =
    engineState.status === 'ready'
      ? `${__BUILD_ID__} · rekenkern ${engineState.info.versions.engine}`
      : __BUILD_ID__

  return (
    <div className="page">
      <header className="masthead">
        <img className="logo" src={logo} alt="Lean Nederland" width="181" height="83" />
        <span className="app-name">Stats</span>
      </header>

      {openedFromFolder ? (
        <main className="content">
          <p className="lead">
            Open de app via de link, niet vanuit een map. Vanuit een map kan de rekenmotor niet starten.
          </p>
        </main>
      ) : (
        <main className="content">
          <Steps />
          <h1 className="title">Werkt de app op deze laptop?</h1>
          <p className="lead">Deze versie test of de app op je laptop start. De analyses volgen.</p>
          <TestReport state={state} onRetry={retry} onInstall={startInstall} />
          <CopyReport state={state} version={version} />
        </main>
      )}

      <footer className="colophon">Versie {version}</footer>
    </div>
  )
}
