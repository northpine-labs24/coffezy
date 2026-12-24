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

type Sql = ReturnType<typeof postgres>
const connect = () => g.__sql ?? (g.__sql = make())

// Connects on first use, so `next build` works without a database (DigitalOcean and Vercel build before it is reachable).
export const sql = new Proxy(function () {} as unknown as Sql, {
  apply: (_t, _self, args) => Reflect.apply(connect() as never, undefined, args),
  get: (_t, prop) => {
    const c = connect() as never as Record<PropertyKey, unknown>
    const v = c[prop]
    return typeof v === 'function' ? (v as Function).bind(c) : v
  }
})
