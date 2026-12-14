// Maakt de app-pictogrammen (PNG) uit src/assets/icon.svg. Eenmalig met de
// hand te draaien als het pictogram verandert; de PNG's staan in de repo.
// Gebruikt de Chromium van Playwright om de SVG te tekenen.
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const { chromium } = createRequire(import.meta.url)('@playwright/test')
const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const svg = await readFile(join(root, 'src', 'assets', 'icon.svg'), 'utf8')
// Maskeerbaar pictogram: vol vlak tot de rand, tekening binnen de veilige zone.
const maskable = svg
  .replace('rx="112"', 'rx="0"')
  .replace('<rect x="122"', '<g transform="translate(256 256) scale(0.78) translate(-256 -256)"><rect x="122"')
  .replace('</svg>', '</g></svg>')

const browser = await chromium.launch()
const page = await browser.newPage()
for (const [name, size, source] of [
  ['icon-192.png', 192, svg],
  ['icon-512.png', 512, svg],
  ['icon-maskable-512.png', 512, maskable],
]) {
  await page.setViewportSize({ width: size, height: size })
  await page.setContent(
    `<style>html,body{margin:0;background:transparent}svg{display:block;width:${size}px;height:${size}px}</style>${source}`,
  )
  await page.screenshot({ path: join(root, 'public', 'icons', name), omitBackground: true })
  console.log(`gemaakt: public/icons/${name}`)
}
await browser.close()
