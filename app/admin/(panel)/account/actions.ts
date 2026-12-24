'use server'
import bcrypt from 'bcryptjs'
import { z } from 'zod'
import { sql } from '@/lib/db'
import { requireUser, startSession } from '@/lib/auth'

export async function changePassword(_: unknown, form: FormData): Promise<{ error?: string; ok?: string }> {
  const me = await requireUser()
  const current = String(form.get('current') || '')
  const next = z.string().min(12).max(200).safeParse(form.get('next'))
  if (!next.success) return { error: 'Новата парола трябва да е поне 12 символа.' }
  if (next.data !== form.get('repeat')) return { error: 'Новите пароли не съвпадат.' }
  const [u] = await sql`select password_hash from users where id = ${me.id}`
  if (!(await bcrypt.compare(current, u.password_hash))) return { error: 'Текущата парола е грешна.' }
  const [r] = await sql`update users set password_hash = ${await bcrypt.hash(next.data, 12)}, token_version = token_version + 1 where id = ${me.id} returning id, role, token_version`
  await startSession(r as never) // stay signed in here, sign out everywhere else
  return { ok: 'Паролата е сменена. Всички други сесии са прекратени.' }
}
