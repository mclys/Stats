import { expect, test } from 'vitest'
import { readyState } from './fixtures'
import { reportText } from './reportText'

test('the clipboard report has one line per row with the same wording as the screen', () => {
  expect(reportText(readyState)).toBe(
    [
      'Rekenmotor: Klaar · SciPy 1.18.0 · statsmodels 0.14.6',
      'Proefberekening: Geslaagd (t = −1,897; p = 0,108)',
      'Offline gebruik: Klaar: de app werkt nu ook zonder internet',
      'Geïnstalleerd: Ja, de app draait in een eigen venster',
      'Browser: Edge 143 op Windows',
    ].join('\n'),
  )
})

test('a failed engine start is in the clipboard report with its reason', () => {
  const text = reportText({
    ...readyState,
    engine: { status: 'failed', message: 'het bestand scipy.whl kon niet worden opgehaald' },
  })
  expect(text).toContain('Rekenmotor: Mislukt: het bestand scipy.whl kon niet worden opgehaald')
  expect(text).toContain('Proefberekening: Wacht op de rekenmotor')
})

test('the clipboard report ends with the version that was tested', () => {
  expect(reportText(readyState, '5993661 · rekenkern 0.0.1').split('\n').at(-1)).toBe(
    'Versie: 5993661 · rekenkern 0.0.1',
  )
})
