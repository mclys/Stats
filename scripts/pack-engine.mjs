// Pakt de eigen rekenkern (engine/stats_engine) in tot één zip die de app
// bij het starten uitpakt in de rekenmotor.
import { zipSync } from 'fflate'
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const source = join(root, 'engine', 'stats_engine')
const target = join(root, 'public', 'engine')

async function collect(dir, prefix, files) {
  const entries = await readdir(dir, { withFileTypes: true })
  for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
    if (entry.name === '__pycache__') continue
    const path = join(dir, entry.name)
    if (entry.isDirectory()) await collect(path, `${prefix}${entry.name}/`, files)
    else if (entry.name.endsWith('.py')) files[`${prefix}${entry.name}`] = await readFile(path)
  }
  return files
}

const files = await collect(source, 'stats_engine/', {})
// Vaste datum: dezelfde broncode geeft dezelfde zip, dus dezelfde cache-sleutel.
const fixed = Object.fromEntries(
  Object.entries(files).map(([name, data]) => [name, [data, { mtime: new Date('2026-01-01T00:00:00Z') }]]),
)
await mkdir(target, { recursive: true })
await writeFile(join(target, 'stats_engine.zip'), zipSync(fixed))
console.log(`Rekenkern ingepakt: ${Object.keys(files).length} bestanden`)
