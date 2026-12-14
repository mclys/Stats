// Controle van bestanden die de rekenmotor nodig heeft. Een bedrijfsnetwerk kan
// een bestand weigeren, afkappen of vervangen door een blokkeerpagina; de app
// moet dan zeggen welk bestand het is, in plaats van te blijven hangen.

export type Expected = { size: number; sha256: string }

export type Fetcher = () => Promise<Response>

const notRetrieved = (name: string, detail: string) =>
  `het bestand ${name} kon niet worden opgehaald (${detail})`

async function sha256Hex(data: ArrayBuffer): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', data)
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('')
}

/** Haalt een bestand op en vergelijkt het met wat het moet zijn. Geeft de reden terug als het niet klopt. */
export async function checkFile(name: string, expected: Expected, fetcher: Fetcher): Promise<string | null> {
  let data: ArrayBuffer
  try {
    const response = await fetcher()
    if (!response.ok) return notRetrieved(name, `HTTP ${response.status}`)
    data = await response.arrayBuffer()
  } catch {
    return notRetrieved(name, 'geen verbinding of geblokkeerd')
  }
  const intact = data.byteLength === expected.size && (await sha256Hex(data)) === expected.sha256
  return intact ? null : `het bestand ${name} is onderweg geblokkeerd of beschadigd`
}

/** Een foutmelding als tekst, ook als de fout geen Error is. */
export function describeError(error: unknown): string {
  if (error instanceof Error) return error.message
  if (typeof error === 'string') return error
  const message = (error as { message?: unknown } | null)?.message
  if (typeof message === 'string') return message
  try {
    return JSON.stringify(error)
  } catch {
    return String(error)
  }
}
