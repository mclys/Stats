/// <reference lib="webworker" />
// De rekenmotor: Python (Pyodide) met SciPy, statsmodels en pandas, in een
// achtergrondproces zodat het scherm blijft reageren. Alle bestanden komen
// van het eigen adres van de app.
import type { PyodideInterface } from 'pyodide'
import type { EngineInfo, FromWorker, Stage, ToWorker } from './protocol'

const LIBRARIES = ['numpy', 'scipy', 'pandas', 'statsmodels']
const ENGINE_DIR = '/stats_engine_src'

type Dispatch = (fn: string, argsJson: string) => string
type Reply = { ok: true; value: unknown } | { ok: false; error: { type: string; message: string } }

class StartError extends Error {}

const post = (message: FromWorker) => self.postMessage(message)
const progress = (stage: Stage) => post({ type: 'progress', stage })

let dispatch: Promise<Dispatch> | null = null

async function fetchFile(url: string, name: string): Promise<ArrayBuffer> {
  let response: Response
  try {
    response = await fetch(url)
  } catch {
    throw new StartError(`het bestand ${name} kon niet worden opgehaald`)
  }
  if (!response.ok) {
    throw new StartError(`het bestand ${name} kon niet worden opgehaald (HTTP ${response.status})`)
  }
  return response.arrayBuffer()
}

async function start(baseUrl: string): Promise<Dispatch> {
  const indexURL = `${baseUrl}pyodide/`

  progress('runtime')
  let pyodide: PyodideInterface
  try {
    const { loadPyodide } = (await import(/* @vite-ignore */ `${indexURL}pyodide.mjs`)) as typeof import('pyodide')
    pyodide = await loadPyodide({ indexURL })
  } catch (error) {
    throw new StartError(`de rekenmotor kon niet worden geladen (${describe(error)})`)
  }

  progress('packages')
  const problems: string[] = []
  try {
    await pyodide.loadPackage(LIBRARIES, {
      messageCallback: () => undefined,
      errorCallback: (message: string) => problems.push(message),
    })
  } catch (error) {
    problems.push(describe(error))
  }
  const missing = LIBRARIES.filter((name) => !(name in pyodide.loadedPackages))
  if (missing.length > 0) {
    const detail = problems.length > 0 ? `: ${problems.join('; ')}` : ''
    throw new StartError(`de bibliotheek ${missing.join(', ')} kon niet worden geladen${detail}`)
  }

  progress('engine')
  const archive = await fetchFile(`${baseUrl}engine/stats_engine.zip`, 'stats_engine.zip')
  pyodide.unpackArchive(archive, 'zip', { extractDir: ENGINE_DIR })
  pyodide.runPython(`import sys\nsys.path.insert(0, ${JSON.stringify(ENGINE_DIR)})`)
  const module = pyodide.pyimport('stats_engine.dispatch')
  return (fn, argsJson) => module.dispatch(fn, argsJson) as string
}

function describe(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

function run(call: Dispatch, fn: string, args: unknown): unknown {
  const reply = JSON.parse(call(fn, JSON.stringify(args ?? {}))) as Reply
  if (reply.ok) return reply.value
  throw Object.assign(new Error(reply.error.message), { errorType: reply.error.type })
}

async function handle(message: ToWorker): Promise<unknown> {
  if (message.type === 'init') {
    dispatch ??= start(message.baseUrl)
    const call = await dispatch
    progress('selftest')
    const info: EngineInfo = {
      versions: run(call, 'versions', {}) as EngineInfo['versions'],
      selftest: run(call, 'selftest', {}) as EngineInfo['selftest'],
    }
    return info
  }
  if (!dispatch) throw Object.assign(new Error('De rekenmotor is nog niet gestart'), { errorType: 'NotStarted' })
  return run(await dispatch, message.fn, message.args)
}

self.addEventListener('message', (event: MessageEvent<ToWorker>) => {
  const message = event.data
  handle(message).then(
    (value) => post({ id: message.id, type: 'result', value }),
    (error: unknown) => {
      const errorType =
        error instanceof StartError
          ? 'StartFailed'
          : ((error as { errorType?: string }).errorType ?? 'EngineError')
      post({ id: message.id, type: 'error', errorType, message: describe(error) })
    },
  )
})
