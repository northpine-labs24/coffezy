import { NextResponse, type NextRequest } from 'next/server'
import { COOKIE, readSession } from './lib/session'

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl
  if (pathname === '/admin/login') return NextResponse.next()
  const session = await readSession(req.cookies.get(COOKIE)?.value).catch(() => null)
  if (!session) {
    const url = req.nextUrl.clone()
    url.pathname = '/admin/login'
    url.search = ''
    return NextResponse.redirect(url)
  }
  return NextResponse.next()
}

export const config = { matcher: ['/admin', '/admin/:path*'] }
