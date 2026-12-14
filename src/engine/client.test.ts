import { expect, test } from 'vitest'
import { EngineClient, EngineError } from './client'
import type { EngineInfo, FromWorker, Stage, ToWorker } from './protocol'

class FakeWorker {
  posted: ToWorker[] = []
  terminated = false
  private listeners: Record<string, ((event: unknown) => void)[]> = {}

  postMessage(message: ToWorker) {
    this.posted.push(message)
  }
  addEventListener(type: string, listener: (event: unknown) => void) {
    ;(this.listeners[type] ??= []).push(listener)
  }
  terminate() {
    this.terminated = true
  }
  deliver(message: FromWorker) {
    for (const listener of this.listeners.message ?? []) listener({ data: message })
  }
  crash(message: string) {
    for (const listener of this.listeners.error ?? []) listener({ message })
  }
}

function setup() {
  const workers: FakeWorker[] = []
  const client = new EngineClient(() => {
    const worker = new FakeWorker()
    workers.push(worker)
    return worker as unknown as Worker
  }, 'https://voorbeeld.test/app/')
  return { client, workers }
}

const info: EngineInfo = {
  versions: {
    python: '3.14.2',
    numpy: '2.4.6',
    scipy: '1.18.0',
    pandas: '3.0.2',
    statsmodels: '0.14.6',
    engine: '0.0.1',
  },
  selftest: { ok: true, t: -1.897, df: 5.88, p: 0.107 },
}

test('init resolves with EngineInfo and reports the four stages in order', async () => {
  const { client, workers } = setup()
  const stages: Stage[] = []
  client.onProgress((stage) => stages.push(stage))
  const ready = client.init()
  const worker = workers[0]
  expect(worker.posted).toEqual([{ id: 1, type: 'init', baseUrl: 'https://voorbeeld.test/app/' }])
  for (const stage of ['runtime', 'packages', 'engine', 'selftest'] as Stage[]) {
    worker.deliver({ type: 'progress', stage })
  }
  worker.deliver({ id: 1, type: 'result', value: info })
  await expect(ready).resolves.toEqual(info)
  expect(stages).toEqual(['runtime', 'packages', 'engine', 'selftest'])
})

test('init called twice posts a single init message', async () => {
  const { client, workers } = setup()
  const first = client.init()
  const second = client.init()
  expect(workers).toHaveLength(1)
  expect(workers[0].posted).toHaveLength(1)
  workers[0].deliver({ id: 1, type: 'result', value: info })
  await expect(first).resolves.toEqual(info)
  await expect(second).resolves.toEqual(info)
})

test('call resolves with the matching id even when replies arrive out of order', async () => {
  const { client, workers } = setup()
  void client.init()
  const a = client.call<string>('eerste', { x: 1 })
  const b = client.call<string>('tweede')
  const [, callA, callB] = workers[0].posted
  expect(callA).toEqual({ id: 2, type: 'call', fn: 'eerste', args: { x: 1 } })
  expect(callB).toEqual({ id: 3, type: 'call', fn: 'tweede', args: {} })
  workers[0].deliver({ id: 3, type: 'result', value: 'B' })
  workers[0].deliver({ id: 2, type: 'result', value: 'A' })
  await expect(a).resolves.toBe('A')
  await expect(b).resolves.toBe('B')
})

test('an error reply rejects with EngineError carrying errorType and message', async () => {
  const { client, workers } = setup()
  void client.init()
  const call = client.call('kapot')
  workers[0].deliver({ id: 2, type: 'error', errorType: 'ValueError', message: 'kapot' })
  const error = await call.catch((e: unknown) => e)
  expect(error).toBeInstanceOf(EngineError)
  expect((error as EngineError).errorType).toBe('ValueError')
  expect((error as EngineError).message).toBe('kapot')
})

test('a worker error event rejects every pending call', async () => {
  const { client, workers } = setup()
  const ready = client.init()
  const call = client.call('iets')
  workers[0].crash('script kon niet laden')
  for (const pending of [ready, call]) {
    const error = await pending.catch((e: unknown) => e)
    expect(error).toBeInstanceOf(EngineError)
    expect((error as EngineError).errorType).toBe('WorkerError')
    expect((error as EngineError).message).toBe('script kon niet laden')
  }
})

test('restart rejects pending calls and the next init posts a new init to a new worker', async () => {
  const { client, workers } = setup()
  const ready = client.init()
  const call = client.call('iets')
  client.restart()
  expect(workers[0].terminated).toBe(true)
  for (const pending of [ready, call]) {
    const error = await pending.catch((e: unknown) => e)
    expect((error as EngineError).errorType).toBe('Restarted')
  }
  const again = client.init()
  expect(workers).toHaveLength(2)
  expect(workers[1].posted).toEqual([{ id: 1, type: 'init', baseUrl: 'https://voorbeeld.test/app/' }])
  workers[1].deliver({ id: 1, type: 'result', value: info })
  await expect(again).resolves.toEqual(info)
})
