import { expect, test } from 'vitest'
import { resolvePackages } from './resolve-packages.mjs'

const lock = {
  packages: {
    a: { name: 'a', depends: ['b', 'c'], file_name: 'a.whl', sha256: '1' },
    b: { name: 'b', depends: ['c'], file_name: 'b.whl', sha256: '2' },
    c: { name: 'c', depends: [], file_name: 'c.whl', sha256: '3' },
    d: { name: 'd', depends: [], file_name: 'd.whl', sha256: '4' },
  },
}

test('roots and transitive dependencies, once each, sorted', () => {
  expect(resolvePackages(lock, ['a']).map((p) => p.name)).toEqual(['a', 'b', 'c'])
})

test('unknown root is an error naming the package', () => {
  expect(() => resolvePackages(lock, ['zzz'])).toThrow(/zzz/)
})
