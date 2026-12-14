import { expect, test } from '@playwright/test'
import { unzipSync, zipSync, strFromU8, strToU8 } from 'fflate'
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

// Bootst na dat er een nieuwe versie online komt terwijl de oude op de laptop
// staat: de rekenkern in dist krijgt een nieuw versienummer en de lijst van de
// service worker verwijst ernaar, precies zoals een nieuwe build dat doet.
const dist = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist')
const zipPath = join(dist, 'engine', 'stats_engine.zip')
const swPath = join(dist, 'sw.js')
// Pas in de test gelezen: bij het laden van dit bestand is de app nog niet gebouwd.
let original: { zip: Buffer; sw: string } | undefined

function publishNewEngineVersion() {
  original = { zip: readFileSync(zipPath), sw: readFileSync(swPath, 'utf8') }
  const files = unzipSync(original.zip)
  const init = 'stats_engine/__init__.py'
  const source = strFromU8(files[init])
  expect(source).toContain('__version__ = "0.0.1"')
  files[init] = strToU8(source.replace('__version__ = "0.0.1"', '__version__ = "9.9.9"'))
  const zip = zipSync(files)
  writeFileSync(zipPath, zip)

  const entry = /\{url:"engine\/stats_engine\.zip",revision:"[^"]+",integrity:"[^"]+"\}/
  expect(original.sw).toMatch(entry)
  const revision = createHash('md5').update(zip).digest('hex')
  const integrity = `sha256-${createHash('sha256').update(zip).digest('base64')}`
  writeFileSync(
    swPath,
    original.sw.replace(entry, `{url:"engine/stats_engine.zip",revision:"${revision}",integrity:"${integrity}"}`),
  )
}

test.afterAll(() => {
  if (!original) return
  writeFileSync(zipPath, original.zip)
  writeFileSync(swPath, original.sw)
})

test('a newly published version takes over by itself at the next start', async ({ page }) => {
  await page.goto('./')
  await expect(page.getByRole('group', { name: 'Offline gebruik' })).toContainText(
    'Klaar: de app werkt nu ook zonder internet',
  )
  await expect(page.getByRole('contentinfo')).toContainText('rekenkern 0.0.1')

  publishNewEngineVersion()
  await page.reload()

  await expect(page.getByRole('contentinfo')).toContainText('rekenkern 9.9.9')
  await expect(page.getByRole('group', { name: 'Proefberekening' })).toContainText('Geslaagd')
})
