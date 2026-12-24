'use server'
import { z } from 'zod'
import { sql } from '@/lib/db'
import { allow, TOO_MANY } from '@/lib/rate-limit'
export async function subscribe(_: unknown, form: FormData): Promise<{ ok?: boolean; error?: string }> {
  const e = z.string().trim().toLowerCase().email().max(160).safeParse(form.get('email'))
  if (!e.success) return { error: 'Въведете валиден имейл.' }
  if (!(await allow('newsletter', 10, 60))) return { error: TOO_MANY }
  await sql`insert into newsletter (email) values (${e.data}) on conflict do nothing`
  await sql`update customers set newsletter = true where lower(email) = ${e.data}`
  return { ok: true }
}
