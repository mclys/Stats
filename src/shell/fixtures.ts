import type { ReportState } from './reportText'

/** Alles in orde: de toestand waarin het testrapport helemaal groen is. */
export const readyState: ReportState = {
  engine: {
    status: 'ready',
    info: {
      versions: {
        python: '3.14.2',
        numpy: '2.4.6',
        scipy: '1.18.0',
        pandas: '3.0.2',
        statsmodels: '0.14.6',
        engine: '0.0.1',
      },
      selftest: { ok: true, t: -1.8973665961010275, df: 5.882352941176471, p: 0.10753119493062728 },
    },
  },
  offline: 'ready',
  installed: true,
  canInstall: false,
  browser: 'Edge 143 op Windows',
}
