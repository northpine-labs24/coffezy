/** Checks the control digit of a Bulgarian ЕИК/БУЛСТАТ (9 or 13 digits). */
export function validEik(raw: string): boolean {
  const e = raw.replace(/\s/g, '')
  if (!/^\d{9}(\d{4})?$/.test(e)) return false
  const d = e.split('').map(Number)
  const check = (digits: number[], w1: number[], w2: number[]) => {
    let c = digits.reduce((s, x, i) => s + x * w1[i], 0) % 11
    if (c === 10) { c = digits.reduce((s, x, i) => s + x * w2[i], 0) % 11; if (c === 10) c = 0 }
    return c
  }
  if (check(d.slice(0, 8), [1, 2, 3, 4, 5, 6, 7, 8], [3, 4, 5, 6, 7, 8, 9, 10]) !== d[8]) return false
  if (e.length === 9) return true
  return check(d.slice(8, 12), [2, 7, 3, 5], [4, 9, 5, 7]) === d[12]
}
