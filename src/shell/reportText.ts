import type { EngineInfo, Stage } from '../engine/protocol'
import { formatNumber } from './formatNumber'

export type ReportState = {
  engine:
    | { status: 'loading'; stage: Stage }
    | { status: 'ready'; info: EngineInfo }
    | { status: 'failed'; message: string }
  offline: 'pending' | 'ready' | 'unsupported' | 'failed'
  installed: boolean
  canInstall: boolean
  browser: string
}

export type RowTone = 'ok' | 'busy' | 'problem' | 'neutral'

export type ReportRow = {
  label: string
  text: string
  tone: RowTone
  action?: 'retry' | 'install'
}

const STAGE_TEXT: Record<Stage, string> = {
  runtime: 'Rekenmotor starten…',
  packages: 'Statistiekbibliotheken laden…',
  engine: 'Analyses klaarzetten…',
  selftest: 'Proefberekening uitvoeren…',
}

const OFFLINE: Record<ReportState['offline'], [string, RowTone]> = {
  pending: ['Bestanden worden opgeslagen…', 'busy'],
  ready: ['Klaar: de app werkt nu ook zonder internet', 'ok'],
  unsupported: ['Niet mogelijk in deze browser', 'problem'],
  failed: ['Mislukt: de bestanden konden niet worden opgeslagen', 'problem'],
}

function engineRow(engine: ReportState['engine']): ReportRow {
  const label = 'Rekenmotor'
  if (engine.status === 'loading') return { label, text: STAGE_TEXT[engine.stage], tone: 'busy' }
  if (engine.status === 'failed') {
    return { label, text: `Mislukt: ${engine.message}`, tone: 'problem', action: 'retry' }
  }
  const { scipy, statsmodels } = engine.info.versions
  return { label, text: `Klaar · SciPy ${scipy} · statsmodels ${statsmodels}`, tone: 'ok' }
}

function selftestRow(engine: ReportState['engine']): ReportRow {
  const label = 'Proefberekening'
  if (engine.status !== 'ready') return { label, text: 'Wacht op de rekenmotor', tone: 'neutral' }
  const { ok, t, p } = engine.info.selftest
  if (!ok) return { label, text: 'Mislukt: de uitkomst wijkt af', tone: 'problem' }
  return { label, text: `Geslaagd (t = ${formatNumber(t, 3)}; p = ${formatNumber(p, 3)})`, tone: 'ok' }
}

function installedRow(state: ReportState): ReportRow {
  const label = 'Geïnstalleerd'
  if (state.installed) return { label, text: 'Ja, de app draait in een eigen venster', tone: 'ok' }
  return { label, text: 'Nog niet', tone: 'neutral', action: state.canInstall ? 'install' : undefined }
}

/** De regels van het testrapport: één bron voor het scherm en het klembord. */
export function reportRows(state: ReportState): ReportRow[] {
  const [offlineText, offlineTone] = OFFLINE[state.offline]
  return [
    engineRow(state.engine),
    selftestRow(state.engine),
    { label: 'Offline gebruik', text: offlineText, tone: offlineTone },
    installedRow(state),
    { label: 'Browser', text: state.browser, tone: 'neutral' },
  ]
}

/** Het rapport als tekst voor het klembord, met de geteste versie als laatste regel. */
export function reportText(state: ReportState, version?: string): string {
  const lines = reportRows(state).map((row) => `${row.label}: ${row.text}`)
  if (version) lines.push(`Versie: ${version}`)
  return lines.join('\n')
}
