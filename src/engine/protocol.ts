// Berichten tussen het scherm en de rekenmotor (die in een web worker draait).

export type Stage = 'runtime' | 'packages' | 'engine' | 'selftest'

export type EngineInfo = {
  versions: {
    python: string
    numpy: string
    scipy: string
    pandas: string
    statsmodels: string
    engine: string
  }
  selftest: { ok: boolean; t: number; df: number; p: number }
}

export type ToWorker =
  | { id: number; type: 'init'; baseUrl: string }
  | { id: number; type: 'call'; fn: string; args: unknown }

export type FromWorker =
  | { type: 'progress'; stage: Stage }
  // Teken van leven tijdens het downloaden, voor de waakhond in de client.
  | { type: 'activity' }
  | { id: number; type: 'result'; value: unknown }
  | { id: number; type: 'error'; errorType: string; message: string }
