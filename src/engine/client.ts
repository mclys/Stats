import type { EngineInfo, FromWorker, Stage, ToWorker } from './protocol'

export class EngineError extends Error {
  readonly errorType: string

  constructor(errorType: string, message: string = errorType) {
    super(message)
    this.name = 'EngineError'
    this.errorType = errorType
  }
}

/** Zo lang mag de rekenmotor tijdens het starten niets van zich laten horen. */
const STALL_TIMEOUT_MS = 120_000

type Pending = { resolve: (value: unknown) => void; reject: (error: EngineError) => void }

/** Praat vanaf het scherm met de rekenmotor in de web worker. */
export class EngineClient {
  private worker: Worker | null = null
  private nextId = 1
  private pending = new Map<number, Pending>()
  private ready: Promise<EngineInfo> | null = null
  private listeners = new Set<(stage: Stage) => void>()
  private watchdog: ReturnType<typeof setTimeout> | undefined

  constructor(
    private readonly makeWorker: () => Worker,
    private readonly baseUrl: string,
  ) {}

  /** Start de rekenmotor. Meerdere aanroepen geven dezelfde belofte terug. */
  init(): Promise<EngineInfo> {
    if (!this.ready) {
      const starting = this.send<EngineInfo>((id) => ({ id, type: 'init', baseUrl: this.baseUrl }))
      this.ready = starting
      this.watch()
      const stopWatching = () => {
        if (this.ready === starting) this.unwatch()
      }
      starting.then(stopWatching, stopWatching)
    }
    return this.ready
  }

  call<T>(fn: string, args: unknown = {}): Promise<T> {
    void this.init().catch(() => undefined)
    return this.send<T>((id) => ({ id, type: 'call', fn, args }))
  }

  onProgress(callback: (stage: Stage) => void): () => void {
    this.listeners.add(callback)
    return () => this.listeners.delete(callback)
  }

  /** Stop de rekenmotor; de volgende init() begint opnieuw. */
  restart(): void {
    this.stop(new EngineError('Restarted', 'De rekenmotor is opnieuw gestart'))
  }

  /** Bewaakt het starten: zonder teken van leven mislukt init() met een reden. */
  private watch(): void {
    this.unwatch()
    this.watchdog = setTimeout(
      () => this.stop(new EngineError('Stalled', 'de rekenmotor reageert niet (2 minuten zonder voortgang)')),
      STALL_TIMEOUT_MS,
    )
  }

  private unwatch(): void {
    clearTimeout(this.watchdog)
    this.watchdog = undefined
  }

  private stop(reason: EngineError): void {
    this.unwatch()
    this.worker?.terminate()
    this.worker = null
    this.ready = null
    this.nextId = 1
    this.rejectAll(reason)
  }

  private send<T>(build: (id: number) => ToWorker): Promise<T> {
    const worker = this.ensureWorker()
    const id = this.nextId++
    return new Promise<T>((resolve, reject) => {
      this.pending.set(id, { resolve: resolve as (value: unknown) => void, reject })
      worker.postMessage(build(id))
    })
  }

  private ensureWorker(): Worker {
    if (this.worker) return this.worker
    const worker = this.makeWorker()
    worker.addEventListener('message', (event: MessageEvent<FromWorker>) => {
      if (worker === this.worker) this.receive(event.data)
    })
    worker.addEventListener('error', (event: ErrorEvent) => {
      if (worker !== this.worker) return
      this.rejectAll(new EngineError('WorkerError', event.message || 'De rekenmotor is gestopt'))
    })
    this.worker = worker
    return worker
  }

  private receive(message: FromWorker): void {
    if (this.watchdog !== undefined) this.watch() // elk bericht is een teken van leven
    if (message.type === 'activity') return
    if (message.type === 'progress') {
      for (const listener of this.listeners) listener(message.stage)
      return
    }
    const waiting = this.pending.get(message.id)
    if (!waiting) return
    this.pending.delete(message.id)
    if (message.type === 'result') waiting.resolve(message.value)
    else waiting.reject(new EngineError(message.errorType, message.message))
  }

  private rejectAll(error: EngineError): void {
    const waiting = [...this.pending.values()]
    this.pending.clear()
    for (const { reject } of waiting) reject(error)
  }
}
