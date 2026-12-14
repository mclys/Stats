import { expect, test } from 'vitest'
import { formatNumber } from './formatNumber'

test('uses a decimal comma and a real minus sign', () => {
  expect(formatNumber(-1.8973666, 3)).toBe('−1,897')
})

test('rounds to the requested number of decimals', () => {
  expect(formatNumber(0.1069, 3)).toBe('0,107')
})

test('keeps trailing zeros', () => {
  expect(formatNumber(2, 1)).toBe('2,0')
})

test('does not show a minus sign for a value that rounds to zero', () => {
  expect(formatNumber(-0.0001, 2)).toBe('0,00')
})

test('does not group thousands, so a number can be pasted into Excel', () => {
  expect(formatNumber(12345.678, 1)).toBe('12345,7')
})
