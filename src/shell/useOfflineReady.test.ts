import { act, renderHook } from '@testing-library/react'
import { expect, test } from 'vitest'
import { useOfflineReady, type RegisterServiceWorker } from './useOfflineReady'

type Options = Parameters<RegisterServiceWorker>[0]

function fakeRegister() {
  let options: Options = {}
  const register: RegisterServiceWorker = (given) => {
    options = given
  }
  return { register, options: () => options }
}

function fakeWorker(state: ServiceWorkerState) {
  const target = new EventTarget() as EventTarget & { state: ServiceWorkerState }
  target.state = state
  return target
}

const registration = (parts: { active?: unknown; installing?: unknown }) =>
  ({ active: null, installing: null, waiting: null, ...parts }) as unknown as ServiceWorkerRegistration

test('a browser without service workers is reported as unsupported', () => {
  const { register } = fakeRegister()
  const { result } = renderHook(() => useOfflineReady(register, false))
  expect(result.current).toBe('unsupported')
})

test('it is pending until the files are stored, then ready', () => {
  const { register, options } = fakeRegister()
  const { result } = renderHook(() => useOfflineReady(register, true))
  expect(result.current).toBe('pending')
  act(() => options().onOfflineReady?.())
  expect(result.current).toBe('ready')
})

test('on a later visit, with the files already stored, it is ready at once', () => {
  const { register, options } = fakeRegister()
  const { result } = renderHook(() => useOfflineReady(register, true))
  act(() => options().onRegisteredSW?.('sw.js', registration({ active: fakeWorker('activated') })))
  expect(result.current).toBe('ready')
})

test('a failed registration is reported as failed', () => {
  const { register, options } = fakeRegister()
  const { result } = renderHook(() => useOfflineReady(register, true))
  act(() => options().onRegisterError?.(new Error('geblokkeerd')))
  expect(result.current).toBe('failed')
})

test('when storing the files fails (for example a full disk) it is reported as failed', () => {
  const { register, options } = fakeRegister()
  const { result } = renderHook(() => useOfflineReady(register, true))
  const installing = fakeWorker('installing')
  act(() => options().onRegisteredSW?.('sw.js', registration({ installing })))
  expect(result.current).toBe('pending')
  act(() => {
    installing.state = 'redundant'
    installing.dispatchEvent(new Event('statechange'))
  })
  expect(result.current).toBe('failed')
})

test('a failed update does not take away offline use that already works', () => {
  const { register, options } = fakeRegister()
  const { result } = renderHook(() => useOfflineReady(register, true))
  const installing = fakeWorker('installing')
  act(() =>
    options().onRegisteredSW?.('sw.js', registration({ active: fakeWorker('activated'), installing })),
  )
  act(() => {
    installing.state = 'redundant'
    installing.dispatchEvent(new Event('statechange'))
  })
  expect(result.current).toBe('ready')
})

test('a download that was already running when the page loaded still ends as ready', async () => {
  // Herladen of een tweede tabblad tijdens de eerste download: de service worker
  // meldt dan geen "klaar" meer, maar wordt wel actief.
  const { register } = fakeRegister()
  let becomeActive: () => void = () => undefined
  const whenActive = new Promise<void>((resolve) => (becomeActive = resolve))
  const { result } = renderHook(() => useOfflineReady(register, true, whenActive))
  expect(result.current).toBe('pending')
  await act(async () => {
    becomeActive()
    await whenActive
  })
  expect(result.current).toBe('ready')
})
