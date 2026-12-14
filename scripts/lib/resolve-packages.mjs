/**
 * De gevraagde pakketten plus alles waar ze van afhangen, elk één keer,
 * op naam gesorteerd. `lock` is de inhoud van pyodide-lock.json.
 */
export function resolvePackages(lock, roots) {
  const found = new Map()
  const todo = [...roots]
  while (todo.length > 0) {
    const name = todo.pop()
    if (found.has(name)) continue
    const pkg = lock.packages[name]
    if (!pkg) throw new Error(`Pakket staat niet in pyodide-lock.json: ${name}`)
    found.set(name, { name, file_name: pkg.file_name, sha256: pkg.sha256 })
    todo.push(...pkg.depends)
  }
  return [...found.values()].sort((a, b) => a.name.localeCompare(b.name))
}
