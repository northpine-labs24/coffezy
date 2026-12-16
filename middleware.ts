import { NextResponse, type NextRequest } from 'next/server'
import { COOKIE, readSession } from './lib/session'

// First line of defence only. Every admin page and action checks the session fully on the server (lib/auth.ts).
export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl
  if (pathname === '/admin/login') return NextResponse.next()
  const token = req.cookies.get(COOKIE)?.value
  const envSecret = process.env.AUTH_SECRET
  const ok = token && (!envSecret || (await readSession(token, envSecret).catch(() => null)))
  if (!ok) {
    const url = req.nextUrl.clone()
    url.pathname = '/admin/login'
    url.search = ''
    return NextResponse.redirect(url)
  }
  return NextResponse.next()
}

export const config = { matcher: ['/admin', '/admin/:path*'] }
