import react from '@vitejs/plugin-react'
import { execSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'

function buildId(): string {
  const sha = process.env.GITHUB_SHA ?? tryGit()
  return sha ? sha.slice(0, 7) : 'lokaal'
}

function tryGit(): string | undefined {
  try {
    return execSync('git rev-parse HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim()
  } catch {
    return undefined
  }
}

export default defineConfig({
  // Relatieve paden: de app werkt op elk adres en in elke map.
  base: './',
  define: {
    __BUILD_ID__: JSON.stringify(buildId()),
  },
  plugins: [
    react(),
    VitePWA({
      // Een nieuwe versie neemt het bij de eerstvolgende start vanzelf over.
      // Laat injectRegister op de standaard staan: alleen dan activeert de
      // nieuwe service worker zichzelf (skipWaiting en clientsClaim).
      registerType: 'autoUpdate',
      // De pictogrammen staan al in de lijst hieronder (globPatterns).
      includeManifestIcons: false,
      manifest: {
        name: 'Stats',
        short_name: 'Stats',
        description: 'Statistische analyses met een keuzehulp',
        lang: 'nl',
        display: 'standalone',
        start_url: '.',
        scope: '.',
        background_color: '#faf5ea',
        theme_color: '#faf5ea',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Alles wat de app nodig heeft, ook de rekenmotor en de bibliotheken,
        // zodat hij zonder internet start.
        globPatterns: ['**/*.{js,mjs,css,html,woff2,png,svg,wasm,whl,zip,json,webmanifest}'],
        maximumFileSizeToCacheInBytes: 40 * 1024 * 1024,
        cleanupOutdatedCaches: true,
        // Elk bestand krijgt een vingerafdruk mee. Komt een bestand beschadigd of
        // als blokkeerpagina binnen, dan wordt het niet opgeslagen en meldt de
        // app dat offline gebruik niet gelukt is, in plaats van "klaar".
        manifestTransforms: [
          (entries) => ({
            warnings: [],
            manifest: entries.map((entry) => ({
              ...entry,
              integrity: `sha256-${createHash('sha256')
                .update(readFileSync(join('dist', entry.url)))
                .digest('base64')}`,
            })),
          }),
        ],
      },
    }),
  ],
  test: {
    environment: 'jsdom',
    setupFiles: ['src/test-setup.ts'],
    include: ['src/**/*.test.{ts,tsx}', 'scripts/**/*.test.mjs'],
  },
})
