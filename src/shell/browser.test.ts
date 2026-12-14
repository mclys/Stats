import { expect, test } from 'vitest'
import { describeBrowser } from './browser'

test('names Edge with its version and Windows when the browser reports brands', () => {
  expect(
    describeBrowser({
      brands: [
        { brand: 'Not?A_Brand', version: '99' },
        { brand: 'Chromium', version: '143' },
        { brand: 'Microsoft Edge', version: '143' },
      ],
      platform: 'Windows',
      userAgent: 'ignored',
    }),
  ).toBe('Microsoft Edge 143 op Windows')
})

test('falls back to Chromium when no better-known brand is listed', () => {
  expect(
    describeBrowser({ brands: [{ brand: 'Chromium', version: '143' }], platform: 'Linux', userAgent: 'x' }),
  ).toBe('Chromium 143 op Linux')
})

test('without brands it recognises Firefox from the user agent', () => {
  expect(
    describeBrowser({
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:146.0) Gecko/20100101 Firefox/146.0',
    }),
  ).toBe('Firefox 146 op Windows')
})

test('an unrecognised browser is shown as its raw user agent', () => {
  expect(describeBrowser({ userAgent: 'Raar/1.0' })).toBe('Raar/1.0')
})
