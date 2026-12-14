import { reportRows, type ReportState, type RowTone } from './reportText'

type Props = {
  state: ReportState
  onRetry: () => void
  onInstall: () => void
}

const TONE_WORD: Record<RowTone, string> = {
  ok: 'In orde',
  busy: 'Bezig',
  problem: 'Niet gelukt',
  neutral: '',
}

export function TestReport({ state, onRetry, onInstall }: Props) {
  return (
    <div className="report">
      {reportRows(state).map((row) => (
        <div key={row.label} role="group" aria-label={row.label} className="report-row" data-tone={row.tone}>
          <span className="report-mark" role="img" aria-label={TONE_WORD[row.tone]} />
          <span className="report-label">{row.label}</span>
          <span className="report-value" aria-live="polite">
            {row.text}
          </span>
          {row.action === 'retry' && (
            <button type="button" className="button button-small" onClick={onRetry}>
              Opnieuw proberen
            </button>
          )}
          {row.action === 'install' && (
            <button type="button" className="button button-small" onClick={onInstall}>
              Installeren
            </button>
          )}
        </div>
      ))}
    </div>
  )
}
