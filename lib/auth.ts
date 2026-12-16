import 'server-only'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { sql } from './db'
import { COOKIE, readSession, signSession, SESSION_HOURS } from './session'
import { ensureSetup } from './bootstrap'

export async function sessionSecret(): Promise<string> {
  if (process.env.AUTH_SECRET) return process.env.AUTH_SECRET
  await ensureSetup()
  const [r] = await sql`select value from settings where key = 'auth_secret'`
  return r?.value as string
}

export type Role = 'admin' | 'warehouse' | 'sales'
export type Section = 'dashboard' | 'orders' | 'products' | 'wholesale' | 'customers' | 'settings'
export type AdminUser = { id: number; email: string; name: string; role: Role }

export const ROLE_LABEL: Record<Role, string> = { admin: 'Администратор', warehouse: 'Склад', sales: 'Търговец' }
const ACCESS: Record<Role, Section[]> = {
  admin: ['dashboard', 'orders', 'products', 'wholesale', 'customers', 'settings'],
  warehouse: ['dashboard', 'orders', 'products'],
  sales: ['dashboard', 'orders', 'wholesale', 'customers']
}
export const can = (role: Role, s: Section) => ACCESS[role].includes(s)

/** Returns the signed-in, still-active user, or null. Checks the database on every request. */
export async function currentUser(): Promise<AdminUser | null> {
  const jar = await cookies()
  const claims = await readSession(jar.get(COOKIE)?.value, await sessionSecret())
  if (!claims) return null
  const [u] = await sql<(AdminUser & { token_version: number; active: boolean })[]>`
    select id, email, name, role, token_version, active from users where id = ${claims.uid}`
  if (!u || !u.active || u.token_version !== claims.tv) return null
  return { id: u.id, email: u.email, name: u.name, role: u.role }
}

/** Use at the top of every admin page and server action. */
export async function requireUser(section?: Section): Promise<AdminUser> {
  const u = await currentUser()
  if (!u) redirect('/admin/login')
  if (section && !can(u.role, section)) redirect('/admin?denied=1')
  return u
}

export async function startSession(u: { id: number; role: Role; token_version: number }) {
  const token = await signSession({ uid: u.id, role: u.role, tv: u.token_version }, await sessionSecret())
  const jar = await cookies()
  jar.set(COOKIE, token, {
    httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: SESSION_HOURS * 3600
  })
}

export async function endSession() {
  const jar = await cookies()
  jar.delete(COOKIE)
}
