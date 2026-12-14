import { createHash } from 'node:crypto'
import { mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test } from 'vitest'
import { fileManifest } from './file-manifest.mjs'

test('lists size and sha256 for each named file', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'manifest-'))
  await writeFile(join(dir, 'a.bin'), 'hallo')
  await writeFile(join(dir, 'b.bin'), '')
  expect(await fileManifest(dir, ['a.bin', 'b.bin'])).toEqual({
    'a.bin': { size: 5, sha256: createHash('sha256').update('hallo').digest('hex') },
    'b.bin': { size: 0, sha256: createHash('sha256').update('').digest('hex') },
  })
})

test('a missing file is an error naming the file', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'manifest-'))
  await expect(fileManifest(dir, ['weg.bin'])).rejects.toThrow(/weg\.bin/)
})
