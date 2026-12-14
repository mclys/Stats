import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import { App, type Engine } from './App'
import { EngineError } from './engine/client'
import type { EngineInfo, Stage } from './engine/protocol'
import { readyState } from './shell/fixtures'

const info: EngineInfo =
  readyState.engine.status === 'ready' ? readyState.engine.info : (undefined as never)

function fakeEngine(results: (EngineInfo | EngineError)[]) {
  let listener: (stage: Stage) => void = () => undefined
  const engine: Engine & { emit: (stage: Stage) => void } = {
    init: vi.fn(() => {
      const next = results.shift()
      if (next === undefined) return new Promise<EngineInfo>(() => undefined)
      return next instanceof EngineError ? Promise.reject(next) : Promise.resolve(next)
    }),
    onProgress: (callback) => {
      listener = callback
      return () => undefined
    },
    restart: vi.fn(),
    emit: (stage) => listener(stage),
  }
  return engine
}

const row = (label: string) => within(screen.getByRole('group', { name: label }))

test('opened from a folder, the app only explains that it must be opened via the link', () => {
  const engine = fakeEngine([info])
  render(<App engine={engine} protocol="file:" />)
  expect(
    screen.getByText(
      'Open de app via de link, niet vanuit een map. Vanuit een map kan de rekenmotor niet starten.',
    ),
  ).toBeInTheDocument()
  expect(screen.queryByRole('group', { name: 'Rekenmotor' })).toBeNull()
  expect(engine.init).not.toHaveBeenCalled()
})

test('the screen is there at once and follows the engine stages until it is ready', async () => {
  const engine = fakeEngine([])
  render(<App engine={engine} protocol="https:" />)
  expect(screen.getByText('Data')).toBeInTheDocument()
  expect(screen.getByText('Vraag')).toBeInTheDocument()
  expect(screen.getByText('Uitkomst')).toBeInTheDocument()
  expect(row('Rekenmotor').getByText('Rekenmotor starten…')).toBeInTheDocument()
  engine.emit('packages')
  expect(await row('Rekenmotor').findByText('Statistiekbibliotheken laden…')).toBeInTheDocument()
})

test('a ready engine shows its versions', async () => {
  render(<App engine={fakeEngine([info])} protocol="https:" />)
  expect(await row('Rekenmotor').findByText('Klaar · SciPy 1.18.0 · statsmodels 0.14.6')).toBeInTheDocument()
})

test('after a failed start, retry restarts the engine and the report recovers', async () => {
  const engine = fakeEngine([new EngineError('StartFailed', 'het bestand x kon niet worden opgehaald'), info])
  render(<App engine={engine} protocol="https:" />)
  expect(
    await row('Rekenmotor').findByText('Mislukt: het bestand x kon niet worden opgehaald'),
  ).toBeInTheDocument()
  await userEvent.click(row('Rekenmotor').getByRole('button', { name: 'Opnieuw proberen' }))
  expect(engine.restart).toHaveBeenCalledOnce()
  expect(await row('Rekenmotor').findByText('Klaar · SciPy 1.18.0 · statsmodels 0.14.6')).toBeInTheDocument()
})

test('the copy button puts the report on the clipboard and confirms it', async () => {
  const user = userEvent.setup()
  render(<App engine={fakeEngine([info])} protocol="https:" />)
  await row('Rekenmotor').findByText(/Klaar/)
  await user.click(screen.getByRole('button', { name: 'Kopieer testrapport' }))
  expect(await screen.findByText('Gekopieerd')).toBeInTheDocument()
  expect(await navigator.clipboard.readText()).toContain('Rekenmotor: Klaar · SciPy 1.18.0')
})

test('the footer names the build, so a tester can say which version was tried', () => {
  render(<App engine={fakeEngine([])} protocol="https:" />)
  expect(screen.getByRole('contentinfo')).toHaveTextContent(/^Versie ([0-9a-f]{7}|lokaal)$/)
})

test('once the engine is ready the footer also names the engine version', async () => {
  render(<App engine={fakeEngine([info])} protocol="https:" />)
  expect(await screen.findByText(/^Versie ([0-9a-f]{7}|lokaal) · rekenkern 0\.0\.1$/)).toBeInTheDocument()
})
