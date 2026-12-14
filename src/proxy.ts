import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { ADMIN_SESSION_COOKIE, istSessionTokenGueltig } from '@/lib/auth/admin-session'

// Protects all /admin routes via the signed admin session cookie.
// Public member/team links (/dienste, /umfrage, /team) as well as the
// landing page, onboarding (/start), and demo (/demo) remain unprotected.
export function proxy(request: NextRequest) {
  if (process.env.NODE_ENV !== 'production') {
    return NextResponse.next()
  }

  const session = request.cookies.get(ADMIN_SESSION_COOKIE)?.value

  if (istSessionTokenGueltig(session)) {
    return NextResponse.next()
  }

  const loginUrl = new URL('/login', request.url)
  loginUrl.searchParams.set('ziel', request.nextUrl.pathname)
  return NextResponse.redirect(loginUrl)
}

export const config = {
  matcher: '/admin/:path*',
}
