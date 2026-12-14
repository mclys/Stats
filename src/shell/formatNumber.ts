/** Een getal zoals Nederlanders het schrijven: komma als decimaalteken, echt minteken. */
export function formatNumber(value: number, decimals: number): string {
  const fixed = Math.abs(value).toFixed(decimals)
  const negative = value < 0 && Number(fixed) !== 0
  return (negative ? '−' : '') + fixed.replace('.', ',')
}
