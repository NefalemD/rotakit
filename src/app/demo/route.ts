import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { ensureDemoOrganisation } from '@/lib/demo'
import { ADMIN_SESSION_COOKIE, erstelleSessionToken } from '@/lib/auth/admin-session'

export async function GET(request: NextRequest) {
  if (process.env.APP_MODE === 'selfhost') {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  const { org, admin } = await ensureDemoOrganisation()
  const { wert, ablaufZeit } = erstelleSessionToken(admin.id)

  const response = NextResponse.redirect(new URL(`/admin/${org.slug}/planung`, request.url))
  response.cookies.set(ADMIN_SESSION_COOKIE, wert, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    expires: ablaufZeit,
  })

  return response
}
