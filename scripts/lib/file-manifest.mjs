import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

/** Grootte en sha256 van elk genoemd bestand in `dir`: { naam: { size, sha256 } }. */
export async function fileManifest(dir, names) {
  const manifest = {}
  for (const name of names) {
    let data
    try {
      data = await readFile(join(dir, name))
    } catch {
      throw new Error(`Bestand ontbreekt: ${name}`)
    }
    manifest[name] = { size: data.length, sha256: createHash('sha256').update(data).digest('hex') }
  }
  return manifest
}
