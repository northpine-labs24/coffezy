'use server'
import bcrypt from 'bcryptjs'
import { redirect } from 'next/navigation'
import { sql } from '@/lib/db'
import { startSession, endSession } from '@/lib/auth'

const MAX_TRIES = 5
const LOCK_MINUTES = 15
// Used to spend the same time when the e-mail is unknown, so it cannot be guessed from timing.
const DUMMY = bcrypt.hashSync('not-a-real-password', 12)

export async function login(_: unknown, form: FormData): Promise<{ error?: string }> {
  const email = String(form.get('email') || '').trim().toLowerCase()
  const password = String(form.get('password') || '')
  if (!email || !password) return { error: 'Въведете имейл и парола.' }
  const [u] = await sql`select id, role, password_hash, active, token_version, failed_logins, locked_until from users where email = ${email}`
  if (u?.locked_until && new Date(u.locked_until) > new Date()) {
    return { error: `Твърде много опити. Опитайте отново след ${LOCK_MINUTES} минути.` }
  }
  const ok = await bcrypt.compare(password, u?.password_hash || DUMMY)
  if (!u || !u.active || !ok) {
    if (u) {
      const tries = u.failed_logins + 1
      await sql`update users set failed_logins = ${tries >= MAX_TRIES ? 0 : tries},
        locked_until = ${tries >= MAX_TRIES ? new Date(Date.now() + LOCK_MINUTES * 60e3) : null} where id = ${u.id}`
    }
    return { error: 'Грешен имейл или парола.' }
  }
  await sql`update users set failed_logins = 0, locked_until = null, last_login_at = now() where id = ${u.id}`
  await startSession({ id: u.id, role: u.role, token_version: u.token_version })
  redirect('/admin')
}

export async function logout() {
  await endSession()
  redirect('/admin/login')
}
