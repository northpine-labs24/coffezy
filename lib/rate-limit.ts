import 'server-only'
import crypto from 'node:crypto'
import { headers } from 'next/headers'
import { sql } from './db'
import { ensureSetup } from './bootstrap'

export const TOO_MANY = 'Твърде много опити. Опитайте отново след малко.'

/** Counts attempts per visitor in the database. Returns false once `max` is passed within `minutes`. The address is stored only as a hash. */
export async function allow(action: string, max: number, minutes: number): Promise<boolean> {
  await ensureSetup()
  const h = await headers()
  const ip = h.get('do-connecting-ip') || h.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown'
  const key = crypto.createHash('sha256').update(`${action}|${ip}`).digest('hex')
  const [r] = await sql`insert into rate_limits (key, hits, resets_at) values (${key}, 1, now() + make_interval(mins => ${minutes}))
    on conflict (key) do update set
      hits = case when rate_limits.resets_at < now() then 1 else rate_limits.hits + 1 end,
      resets_at = case when rate_limits.resets_at < now() then excluded.resets_at else rate_limits.resets_at end
    returning hits`
  if (Math.random() < 0.02) await sql`delete from rate_limits where resets_at < now()`
  return r.hits <= max
}
