/// <reference lib="webworker" />
// De rekenmotor: Python (Pyodide) met SciPy, statsmodels en pandas, in een
// achtergrondproces zodat het scherm blijft reageren. Alle bestanden komen
// van het eigen adres van de app.
import type { PyodideInterface } from 'pyodide'
import type { EngineInfo, FromWorker, Stage, ToWorker } from './protocol'
import { checkFile, describeError, type Expected } from './verify'

const LIBRARIES = ['numpy', 'scipy', 'pandas', 'statsmodels']
const ENGINE_DIR = '/stats_engine_src'

type Dispatch = (fn: string, argsJson: string) => string
type FileList = { runtime: Record<string, Expected>; packages: Record<string, Expected> }
type Reply = { ok: true; value: unknown } | { ok: false; error: { type: string; message: string } }

class StartError extends Error {}

const post = (message: FromWorker) => self.postMessage(message)
const progress = (stage: Stage) => post({ type: 'progress', stage })

// Teken van leven: zolang er bytes binnenkomen weet het scherm dat de
// rekenmotor nog bezig is en niet vastzit.
const nativeFetch = self.fetch.bind(self)
let lastBeat = 0

function beat(): void {
  const now = Date.now()
  if (now - lastBeat < 1000) return
  lastBeat = now
  post({ type: 'activity' })
}

async function watchBody(copy: Response): Promise<void> {
  try {
    const reader = copy.body?.getReader()
    if (!reader) return
    while (!(await reader.read()).done) beat()
  } catch {
    // De eigenlijke lezer van het bestand meldt de fout.
  }
}

self.fetch = async (...args: Parameters<typeof fetch>) => {
  const response = await nativeFetch(...args)
  beat()
  void watchBody(response.clone())
  return response
}

let dispatch: Promise<Dispatch> | null = null

async function loadFileList(indexURL: string): Promise<FileList> {
  const name = 'files.json'
  let response: Response
  try {
    response = await fetch(`${indexURL}${name}`)
  } catch {
    throw new StartError(`het bestand ${name} kon niet worden opgehaald (geen verbinding of geblokkeerd)`)
  }
  if (!response.ok) throw new StartError(`het bestand ${name} kon niet worden opgehaald (HTTP ${response.status})`)
  try {
    const list = (await response.json()) as FileList
    if (!list.runtime || !list.packages) throw new Error('onvolledig')
    return list
  } catch {
    throw new StartError(`het bestand ${name} is onderweg geblokkeerd of beschadigd`)
  }
}

/** Het eerste bestand uit de lijst dat niet heel aankomt, als reden in woorden. */
async function firstProblem(indexURL: string, files: Record<string, Expected>): Promise<string | null> {
  const problems = await Promise.all(
    Object.entries(files).map(([name, expected]) => checkFile(name, expected, () => fetch(`${indexURL}${name}`))),
  )
  return problems.find((problem) => problem !== null) ?? null
}

async function start(baseUrl: string): Promise<Dispatch> {
  const indexURL = `${baseUrl}pyodide/`

  progress('runtime')
  // Eerst controleren of de bestanden van de rekenmotor heel aankomen: komt het
  // hoofdbestand beschadigd binnen, dan blijft Pyodide zelf eindeloos wachten.
  const files = await loadFileList(indexURL)
  const runtimeProblem = await firstProblem(indexURL, files.runtime)
  if (runtimeProblem) throw new StartError(runtimeProblem)

  let pyodide: PyodideInterface
  try {
    const { loadPyodide } = (await import(/* @vite-ignore */ `${indexURL}pyodide.mjs`)) as typeof import('pyodide')
    pyodide = await loadPyodide({ indexURL })
  } catch (error) {
    throw new StartError(`de rekenmotor kon niet worden gestart (${describeError(error)})`)
  }

  progress('packages')
  try {
    await pyodide.loadPackage(LIBRARIES, { messageCallback: () => undefined, errorCallback: () => undefined })
  } catch {
    // Hieronder volgt de reden in woorden.
  }
  const missing = LIBRARIES.filter((name) => !(name in pyodide.loadedPackages))
  if (missing.length > 0) {
    const problem = await firstProblem(indexURL, files.packages)
    throw new StartError(problem ?? `de bibliotheek ${missing.join(', ')} kon niet worden geladen`)
  }

  progress('engine')
  const archiveName = 'stats_engine.zip'
  let archive: ArrayBuffer
  try {
    const response = await fetch(`${baseUrl}engine/${archiveName}`)
    if (!response.ok) {
      throw new StartError(`het bestand ${archiveName} kon niet worden opgehaald (HTTP ${response.status})`)
    }
    archive = await response.arrayBuffer()
  } catch (error) {
    if (error instanceof StartError) throw error
    throw new StartError(`het bestand ${archiveName} kon niet worden opgehaald (geen verbinding of geblokkeerd)`)
  }
  try {
    pyodide.unpackArchive(archive, 'zip', { extractDir: ENGINE_DIR })
    pyodide.runPython(`import sys\nsys.path.insert(0, ${JSON.stringify(ENGINE_DIR)})`)
    const module = pyodide.pyimport('stats_engine.dispatch')
    return (fn, argsJson) => module.dispatch(fn, argsJson) as string
  } catch {
    throw new StartError(`het bestand ${archiveName} is onderweg geblokkeerd of beschadigd`)
  }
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
      post({ id: message.id, type: 'error', errorType, message: describeError(error) })
    },
  )
})
