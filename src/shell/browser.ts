type Brand = { brand: string; version: string }

export type BrowserFacts = {
  brands?: Brand[]
  platform?: string
  userAgent: string
}

const KNOWN_BRANDS = ['Microsoft Edge', 'Google Chrome', 'Opera', 'Brave', 'Chromium']

const USER_AGENT_PATTERNS: [RegExp, string][] = [
  [/Edg\/(\d+)/, 'Microsoft Edge'],
  [/Firefox\/(\d+)/, 'Firefox'],
  [/Chrome\/(\d+)/, 'Chrome'],
  [/Version\/(\d+).*Safari/, 'Safari'],
]

const PLATFORMS: [RegExp, string][] = [
  [/Windows/, 'Windows'],
  [/Android/, 'Android'],
  [/iPhone|iPad/, 'iOS'],
  [/Mac OS X|Macintosh/, 'macOS'],
  [/Linux/, 'Linux'],
]

/** Naam en versie van de browser, voor het testrapport. */
export function describeBrowser(facts: BrowserFacts): string {
  const platform = facts.platform || PLATFORMS.find(([pattern]) => pattern.test(facts.userAgent))?.[1]
  const suffix = platform ? ` op ${platform}` : ''

  for (const name of KNOWN_BRANDS) {
    const match = facts.brands?.find((entry) => entry.brand === name)
    if (match) return `${match.brand} ${match.version}${suffix}`
  }
  for (const [pattern, name] of USER_AGENT_PATTERNS) {
    const match = pattern.exec(facts.userAgent)
    if (match) return `${name} ${match[1]}${suffix}`
  }
  return facts.userAgent
}

export function currentBrowser(): string {
  const data = (navigator as Navigator & { userAgentData?: { brands: Brand[]; platform: string } })
    .userAgentData
  return describeBrowser({ brands: data?.brands, platform: data?.platform, userAgent: navigator.userAgent })
}
