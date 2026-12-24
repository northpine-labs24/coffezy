'use server'
import bcrypt from 'bcryptjs'
import { redirect } from 'next/navigation'
import { sql } from '@/lib/db'
import { startSession, endSession } from '@/lib/auth'
import { allow, TOO_MANY } from '@/lib/rate-limit'

const MAX_TRIES = 5
const LOCK_MINUTES = 15
// Used to spend the same time when the e-mail is unknown, so it cannot be guessed from timing.
const DUMMY = bcrypt.hashSync('not-a-real-password', 12)

export async function login(_: unknown, form: FormData): Promise<{ error?: string }> {
  const email = String(form.get('email') || '').trim().toLowerCase()
  const password = String(form.get('password') || '')
  if (!email || !password) return { error: 'Въведете имейл и парола.' }
  if (!(await allow('login', 20, 15))) return { error: TOO_MANY }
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

/** Creates the very first admin. Works only while there are no users, and only for the e-mail set in ADMIN_EMAIL. */
export async function createFirstAdmin(_: unknown, form: FormData): Promise<{ error?: string }> {
  const allowed = (process.env.ADMIN_EMAIL || '').trim().toLowerCase()
  const email = String(form.get('email') || '').trim().toLowerCase()
  const name = String(form.get('name') || '').trim().slice(0, 80)
  const password = String(form.get('password') || '')
  if (!(await allow('setup', 10, 60))) return { error: TOO_MANY }
  if (!allowed) return { error: 'Не е зададен ADMIN_EMAIL в настройките на хостинга.' }
  if (email !== allowed) return { error: 'Този имейл не е разрешен за първия администратор.' }
  if (name.length < 2) return { error: 'Въведете име.' }
  if (password.length < 12) return { error: 'Паролата трябва да е поне 12 символа.' }
  if (password !== form.get('repeat')) return { error: 'Паролите не съвпадат.' }
  const hash = await bcrypt.hash(password, 12)
  const created = await sql.begin(async tx => {
    await tx`select pg_advisory_xact_lock(724520)`
    const [{ n }] = await tx`select count(*)::int as n from users`
    if (n > 0) return null
    const [u] = await tx`insert into users (email, name, password_hash, role, last_login_at) values (${email}, ${name}, ${hash}, 'admin', now()) returning id, role, token_version`
    return u
  })
  if (!created) return { error: 'Вече има администратор. Влезте с вашия акаунт.' }
  await startSession(created as never)
  redirect('/admin')
}
