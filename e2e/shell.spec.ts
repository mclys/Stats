import { expect, test, type Page } from '@playwright/test'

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

  test('without service worker support the report says so and the engine still starts', async ({ page }) => {
    await page.addInitScript(() => {
      delete (Object.getPrototypeOf(navigator) as { serviceWorker?: unknown }).serviceWorker
    })
    await page.goto('./')
    await expect(row(page, 'Offline gebruik')).toContainText('Niet mogelijk in deze browser')
    await expect(row(page, 'Rekenmotor')).toContainText(ENGINE_READY)
  })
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
