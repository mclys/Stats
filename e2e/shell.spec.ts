import { expect, test, type Page } from '@playwright/test'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const row = (page: Page, label: string) => page.getByRole('group', { name: label })

const ENGINE_READY = 'Klaar · SciPy 1.18.0 · statsmodels 0.14.6'
const SELFTEST_PASSED = 'Geslaagd (t = −1,897; p = 0,108)'
const OFFLINE_READY = 'Klaar: de app werkt nu ook zonder internet'

test('the engine starts and the self-test passes', async ({ page }) => {
  await page.goto('./')
  await expect(row(page, 'Rekenmotor')).toContainText(ENGINE_READY)
  await expect(row(page, 'Proefberekening')).toContainText(SELFTEST_PASSED)
})

test('no request leaves the app\'s own origin', async ({ page, baseURL }) => {
  const origin = new URL(baseURL!).origin
  const elsewhere: string[] = []
  page.on('request', (request) => {
    const url = request.url()
    if (!url.startsWith(origin) && !url.startsWith('data:') && !url.startsWith('blob:')) elsewhere.push(url)
  })
  await page.goto('./')
  await expect(row(page, 'Rekenmotor')).toContainText(ENGINE_READY)
  await expect(row(page, 'Offline gebruik')).toContainText(OFFLINE_READY)
  expect(elsewhere).toEqual([])
})

test('the app starts without internet after the first visit', async ({ page, context }) => {
  await page.goto('./')
  await expect(row(page, 'Offline gebruik')).toContainText(OFFLINE_READY)
  await expect(row(page, 'Rekenmotor')).toContainText(ENGINE_READY)

  await context.setOffline(true)
  await page.reload()
  await expect(row(page, 'Rekenmotor')).toContainText(ENGINE_READY)
  await expect(row(page, 'Proefberekening')).toContainText(SELFTEST_PASSED)
  await expect(row(page, 'Offline gebruik')).toContainText(OFFLINE_READY)
})

test.describe('without a service worker', () => {
  test.use({ serviceWorkers: 'block' })

  test('a blocked library download is reported and can be retried', async ({ page }) => {
    await page.route('**/*.whl', (route) => route.abort())
    await page.goto('./')
    await expect(row(page, 'Rekenmotor')).toContainText('Mislukt:')
    const retry = row(page, 'Rekenmotor').getByRole('button', { name: 'Opnieuw proberen' })
    await expect(retry).toBeVisible()

    await page.unroute('**/*.whl')
    await retry.click()
    await expect(row(page, 'Rekenmotor')).toContainText(ENGINE_READY)
    await expect(row(page, 'Proefberekening')).toContainText(SELFTEST_PASSED)
  })

  // Een bedrijfsnetwerk kan het hoofdbestand van de rekenmotor op drie manieren
  // tegenhouden. In alle drie de gevallen moet de app dat binnen enkele seconden
  // zeggen, met de naam van het bestand, en daarna kunnen herstellen.
  const blockers: [string, Parameters<Page['route']>[1], string][] = [
    ['refused with HTTP 403', (route) => route.fulfill({ status: 403, body: 'Forbidden' }), 'HTTP 403'],
    [
      'replaced by a block page',
      (route) => route.fulfill({ status: 200, contentType: 'text/html', body: '<!DOCTYPE html><p>Geblokkeerd</p>' }),
      'onderweg geblokkeerd of beschadigd',
    ],
    [
      'cut off halfway',
      async (route) => {
        const response = await route.fetch()
        const body = await response.body()
        await route.fulfill({ status: 200, contentType: 'application/wasm', body: body.subarray(0, body.length / 2) })
      },
      'onderweg geblokkeerd of beschadigd',
    ],
  ]

  for (const [how, handler, reason] of blockers) {
    test(`an engine file that is ${how} is reported by name and can be retried`, async ({ page }) => {
      await page.route('**/pyodide.asm.wasm', handler)
      await page.goto('./')
      const engine = row(page, 'Rekenmotor')
      await expect(engine).toContainText('Mislukt: het bestand pyodide.asm.wasm', { timeout: 30_000 })
      await expect(engine).toContainText(reason)

      await page.unroute('**/pyodide.asm.wasm')
      await engine.getByRole('button', { name: 'Opnieuw proberen' }).click()
      await expect(engine).toContainText(ENGINE_READY)
    })
  }

  test('a refused library is reported in Dutch with the name of the file', async ({ page }) => {
    await page.route('**/scipy-*.whl', (route) => route.fulfill({ status: 403, body: 'Forbidden' }))
    await page.goto('./')
    await expect(row(page, 'Rekenmotor')).toContainText(
      /Mislukt: het bestand scipy-[^ ]+\.whl kon niet worden opgehaald \(HTTP 403\)/,
    )
  })

  test('without service worker support the report says so and the engine still starts', async ({ page }) => {
    await page.addInitScript(() => {
      delete (Object.getPrototypeOf(navigator) as { serviceWorker?: unknown }).serviceWorker
    })
    await page.goto('./')
    await expect(row(page, 'Offline gebruik')).toContainText('Niet mogelijk in deze browser')
    await expect(row(page, 'Rekenmotor')).toContainText(ENGINE_READY)
  })
})

test('reloading during the first download still ends with offline use ready', async ({ page }) => {
  await page.goto('./')
  await expect(row(page, 'Offline gebruik')).toContainText('Bestanden worden opgeslagen…')
  await page.reload()
  await expect(row(page, 'Offline gebruik')).toContainText(OFFLINE_READY)
})

test('every file stored for offline use is checked against its fingerprint', async () => {
  const dist = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist')
  const worker = readFileSync(join(dist, 'sw.js'), 'utf8')
  const entries = [...worker.matchAll(/\{url:"([^"]+)",revision:(?:"[^"]*"|null)(?:,integrity:"([^"]+)")?\}/g)]
  // Een bestand mag twee keer in de lijst staan (het manifest doet dat); de
  // vingerafdruk geldt dan voor beide. Elke genoemde vingerafdruk moet kloppen
  // en elk bestand moet er minstens één hebben.
  const fingerprints = new Map<string, string | undefined>()
  for (const [, url, integrity] of entries) {
    const expected = 'sha256-' + createHash('sha256').update(readFileSync(join(dist, url))).digest('base64')
    if (integrity) expect(integrity, url).toBe(expected)
    fingerprints.set(url, integrity ?? fingerprints.get(url))
  }
  expect(fingerprints.size).toBeGreaterThan(20)
  const without = [...fingerprints].filter(([, integrity]) => !integrity).map(([url]) => url)
  expect(without).toEqual([])
  for (const needed of ['pyodide/pyodide.asm.wasm', 'pyodide/files.json', 'engine/stats_engine.zip', 'index.html']) {
    expect([...fingerprints.keys()]).toContain(needed)
  }
})

test('opened from a folder, the app says it must be opened via the link', async ({ page }) => {
  const dist = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist')
  await page.goto(pathToFileURL(join(dist, 'index.html')).href)
  await expect(
    page.getByText('Open de app via de link, niet vanuit een map. Vanuit een map kan de rekenmotor niet starten.'),
  ).toBeVisible({ timeout: 10_000 })
})

test('the manifest makes the app installable', async ({ page, request }) => {
  await page.goto('./')
  const href = await page.locator('link[rel="manifest"]').getAttribute('href')
  expect(href).toBeTruthy()
  const manifestUrl = new URL(href!, page.url()).href
  const manifest = await (await request.get(manifestUrl)).json()

  expect(manifest.name).toBe('Stats')
  expect(manifest.lang).toBe('nl')
  expect(manifest.display).toBe('standalone')
  expect(manifest.start_url).toBe('.')
  expect(manifest.scope).toBe('.')
  const sizes = manifest.icons.map((icon: { sizes: string }) => icon.sizes)
  expect(sizes).toContain('192x192')
  expect(sizes).toContain('512x512')
  for (const icon of manifest.icons as { src: string }[]) {
    const response = await request.get(new URL(icon.src, manifestUrl).href)
    expect(response.status(), icon.src).toBe(200)
    expect(response.headers()['content-type']).toContain('image/png')
  }
})

test('the page stays responsive while the engine is starting', async ({ page }) => {
  await page.goto('./')
  await expect(row(page, 'Rekenmotor')).toContainText('…')
  const started = Date.now()
  await page.getByRole('button', { name: 'Kopieer testrapport' }).click()
  expect(Date.now() - started).toBeLessThan(2000)
  await expect(row(page, 'Rekenmotor')).toContainText(ENGINE_READY)
})
