import { act, renderHook } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import { useInstallState } from './useInstallState'

function standalone(matches: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: matches && query === '(display-mode: standalone)',
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }))
}

afterEach(() => vi.unstubAllGlobals())

function offerInstall() {
  const event = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
    prompt: vi.fn(() => Promise.resolve()),
  })
  act(() => {
    window.dispatchEvent(event)
  })
  return event
}

test('in a normal browser tab the app is not installed and cannot be installed yet', () => {
  standalone(false)
  const { result } = renderHook(() => useInstallState())
  expect(result.current.installed).toBe(false)
  expect(result.current.canInstall).toBe(false)
})

test('running in its own window counts as installed', () => {
  standalone(true)
  const { result } = renderHook(() => useInstallState())
  expect(result.current.installed).toBe(true)
})

test('once the browser offers installation, install() shows the browser prompt', () => {
  standalone(false)
  const { result } = renderHook(() => useInstallState())
  const event = offerInstall()
  expect(event.defaultPrevented).toBe(true)
  expect(result.current.canInstall).toBe(true)
  act(() => result.current.install())
  expect(event.prompt).toHaveBeenCalledOnce()
})

test('after installation the app is installed and the offer is gone', () => {
  standalone(false)
  const { result } = renderHook(() => useInstallState())
  offerInstall()
  act(() => {
    window.dispatchEvent(new Event('appinstalled'))
  })
  expect(result.current.installed).toBe(true)
  expect(result.current.canInstall).toBe(false)
})

test('a browser without matchMedia does not break the app', () => {
  vi.stubGlobal('matchMedia', undefined)
  const { result } = renderHook(() => useInstallState())
  expect(result.current.installed).toBe(false)
})
