import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import type { Stage } from '../engine/protocol'
import { readyState } from './fixtures'
import type { ReportState } from './reportText'
import { TestReport } from './TestReport'

function show(state: ReportState, handlers: { onRetry?: () => void; onInstall?: () => void } = {}) {
  render(
    <TestReport
      state={state}
      onRetry={handlers.onRetry ?? (() => undefined)}
      onInstall={handlers.onInstall ?? (() => undefined)}
    />,
  )
  return (label: string) => within(screen.getByRole('group', { name: label }))
}

const readyVersions =
  readyState.engine.status === 'ready' ? readyState.engine.info.versions : (undefined as never)

const loading = (stage: Stage): ReportState => ({ ...readyState, engine: { status: 'loading', stage } })

test.each([
  ['runtime', 'Rekenmotor starten…'],
  ['packages', 'Statistiekbibliotheken laden…'],
  ['engine', 'Analyses klaarzetten…'],
  ['selftest', 'Proefberekening uitvoeren…'],
] as [Stage, string][])('while loading stage %s the engine row says "%s"', (stage, text) => {
  const row = show(loading(stage))
  expect(row('Rekenmotor').getByText(text)).toBeInTheDocument()
  expect(row('Proefberekening').getByText('Wacht op de rekenmotor')).toBeInTheDocument()
})

test('a ready engine shows the library versions and the self-test result', () => {
  const row = show(readyState)
  expect(row('Rekenmotor').getByText('Klaar · SciPy 1.18.0 · statsmodels 0.14.6')).toBeInTheDocument()
  expect(row('Proefberekening').getByText('Geslaagd (t = −1,897; p = 0,108)')).toBeInTheDocument()
})

test('a self-test with a wrong outcome is reported as failed', () => {
  const state: ReportState = {
    ...readyState,
    engine: {
      status: 'ready',
      info: { versions: readyVersions, selftest: { ok: false, t: 1, df: 1, p: 1 } },
    },
  }
  expect(show(state)('Proefberekening').getByText('Mislukt: de uitkomst wijkt af')).toBeInTheDocument()
})

test('a failed engine shows the reason and a retry button that calls onRetry', async () => {
  const onRetry = vi.fn()
  const row = show({ ...readyState, engine: { status: 'failed', message: 'geen verbinding' } }, { onRetry })
  expect(row('Rekenmotor').getByText('Mislukt: geen verbinding')).toBeInTheDocument()
  await userEvent.click(row('Rekenmotor').getByRole('button', { name: 'Opnieuw proberen' }))
  expect(onRetry).toHaveBeenCalledOnce()
})

test.each([
  ['pending', 'Bestanden worden opgeslagen…'],
  ['ready', 'Klaar: de app werkt nu ook zonder internet'],
  ['unsupported', 'Niet mogelijk in deze browser'],
  ['failed', 'Mislukt: de bestanden konden niet worden opgeslagen'],
] as [ReportState['offline'], string][])('offline state %s says "%s"', (offline, text) => {
  expect(show({ ...readyState, offline })('Offline gebruik').getByText(text)).toBeInTheDocument()
})

test('an installed app says so and offers no install button', () => {
  const row = show(readyState)
  expect(row('Geïnstalleerd').getByText('Ja, de app draait in een eigen venster')).toBeInTheDocument()
  expect(row('Geïnstalleerd').queryByRole('button')).toBeNull()
})

test('when the browser offers installation, the install button calls onInstall', async () => {
  const onInstall = vi.fn()
  const row = show({ ...readyState, installed: false, canInstall: true }, { onInstall })
  expect(row('Geïnstalleerd').getByText('Nog niet')).toBeInTheDocument()
  await userEvent.click(row('Geïnstalleerd').getByRole('button', { name: 'Installeren' }))
  expect(onInstall).toHaveBeenCalledOnce()
})

test('when the browser does not offer installation there is no install button', () => {
  const row = show({ ...readyState, installed: false, canInstall: false })
  expect(row('Geïnstalleerd').getByText('Nog niet')).toBeInTheDocument()
  expect(row('Geïnstalleerd').queryByRole('button')).toBeNull()
})

test('the browser row shows the browser name', () => {
  expect(show(readyState)('Browser').getByText('Edge 143 op Windows')).toBeInTheDocument()
})
