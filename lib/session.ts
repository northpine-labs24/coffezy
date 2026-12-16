// Edge-safe session helpers (used by middleware and the server).
import { SignJWT, jwtVerify } from 'jose'

export const COOKIE = 'cz_admin'
export const SESSION_HOURS = 12

function key() {
  const s = process.env.AUTH_SECRET
  if (!s || s.length < 32) throw new Error('AUTH_SECRET must be set (at least 32 characters)')
  return new TextEncoder().encode(s)
}

export type SessionClaims = { uid: number; role: 'admin' | 'warehouse' | 'sales'; tv: number }

export async function signSession(c: SessionClaims) {
  return new SignJWT({ role: c.role, tv: c.tv })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(String(c.uid))
    .setIssuedAt()
    .setExpirationTime(`${SESSION_HOURS}h`)
    .sign(key())
}

export async function readSession(token: string | undefined): Promise<SessionClaims | null> {
  if (!token) return null
  try {
    const { payload } = await jwtVerify(token, key(), { algorithms: ['HS256'] })
    return { uid: Number(payload.sub), role: payload.role as SessionClaims['role'], tv: Number(payload.tv) }
  } catch { return null }
}
