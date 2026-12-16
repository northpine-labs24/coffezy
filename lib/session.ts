// Edge-safe session helpers (used by middleware and the server).
import { SignJWT, jwtVerify } from 'jose'

export const COOKIE = 'cz_admin'
export const SESSION_HOURS = 12

const key = (secret: string) => {
  if (!secret || secret.length < 32) throw new Error('Session secret is missing or too short')
  return new TextEncoder().encode(secret)
}

export type SessionClaims = { uid: number; role: 'admin' | 'warehouse' | 'sales'; tv: number }

export async function signSession(c: SessionClaims, secret: string) {
  return new SignJWT({ role: c.role, tv: c.tv })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(String(c.uid))
    .setIssuedAt()
    .setExpirationTime(`${SESSION_HOURS}h`)
    .sign(key(secret))
}

export async function readSession(token: string | undefined, secret: string): Promise<SessionClaims | null> {
  if (!token || !secret) return null
  try {
    const { payload } = await jwtVerify(token, key(secret), { algorithms: ['HS256'] })
    return { uid: Number(payload.sub), role: payload.role as SessionClaims['role'], tv: Number(payload.tv) }
  } catch { return null }
}
