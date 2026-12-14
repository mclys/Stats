// Zet de rekenmotor (Pyodide) en de statistiekbibliotheken in public/pyodide,
// zodat de app ze van zijn eigen adres laadt en nooit van een server van derden.
import { createHash } from 'node:crypto'
import { copyFile, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { fileManifest } from './lib/file-manifest.mjs'
import { resolvePackages } from './lib/resolve-packages.mjs'

const ROOTS = ['numpy', 'scipy', 'pandas', 'statsmodels']
const RUNTIME_FILES = [
  'pyodide.mjs',
  'pyodide.asm.mjs',
  'pyodide.asm.wasm',
  'python_stdlib.zip',
  'pyodide-lock.json',
]

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const source = join(root, 'node_modules', 'pyodide')
const target = join(root, 'public', 'pyodide')

const sha256 = (buffer) => createHash('sha256').update(buffer).digest('hex')

async function hasHash(path, expected) {
  try {
    return sha256(await readFile(path)) === expected
  } catch {
    return false
  }
}

async function download(url, attempts = 4) {
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(url)
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      return Buffer.from(await response.arrayBuffer())
    } catch (error) {
      if (attempt >= attempts) throw new Error(`${url}: ${error.message}`)
      await new Promise((resolve) => setTimeout(resolve, attempt * 2000))
    }
  }
}

const { version } = JSON.parse(await readFile(join(source, 'package.json'), 'utf8'))
const lock = JSON.parse(await readFile(join(source, 'pyodide-lock.json'), 'utf8'))
await mkdir(target, { recursive: true })

for (const file of RUNTIME_FILES) await copyFile(join(source, file), join(target, file))

let downloaded = 0
const packages = resolvePackages(lock, ROOTS)
for (const pkg of packages) {
  const path = join(target, pkg.file_name)
  if (await hasHash(path, pkg.sha256)) continue
  const data = await download(`https://cdn.jsdelivr.net/pyodide/v${version}/full/${pkg.file_name}`)
  if (sha256(data) !== pkg.sha256) {
    await rm(path, { force: true })
    console.error(`Controlegetal klopt niet voor ${pkg.file_name}`)
    process.exit(1)
  }
  await writeFile(path, data)
  downloaded++
  console.log(`opgehaald: ${pkg.file_name} (${(data.length / 1e6).toFixed(1)} MB)`)
}
// Lijst met grootte en controlegetal per bestand. De app controleert hiermee
// bij het starten of elk bestand heel is aangekomen.
const manifest = {
  runtime: await fileManifest(target, RUNTIME_FILES),
  packages: await fileManifest(target, packages.map((pkg) => pkg.file_name)),
}
await writeFile(join(target, 'files.json'), JSON.stringify(manifest, null, 1))

console.log(`Pyodide ${version} staat klaar in public/pyodide (${downloaded} bestanden opgehaald)`)
