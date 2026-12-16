import postgres from 'postgres'

const g = globalThis as unknown as { __sql?: ReturnType<typeof postgres> }

function make() {
  const url = process.env.DATABASE_URL
  if (!url) throw new Error('DATABASE_URL is not set')
  return postgres(url, {
    max: 5,
    idle_timeout: 20,
    ssl: /localhost|127\.0\.0\.1/.test(url) ? false : 'require',
    types: { numeric: { to: 1700, from: [1700], serialize: (x: unknown) => String(x), parse: (x: string) => Number(x) } } as never
  })
}

export const sql = g.__sql ?? (g.__sql = make())
