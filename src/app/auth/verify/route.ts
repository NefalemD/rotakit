import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { db } from '@/lib/db/client'
import {
  ADMIN_SESSION_COOKIE,
  erstelleSessionToken,
  hashLoginToken,
} from '@/lib/auth/admin-session'

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get('token')
  const ziel = request.nextUrl.searchParams.get('ziel')

  if (!token) {
    return NextResponse.redirect(new URL('/login?fehler=ungueltig', request.url))
  }

  const tokenHash = hashLoginToken(token)
  const eintrag = await db.adminLoginToken.findUnique({ where: { tokenHash } })

  if (!eintrag || eintrag.genutztAt !== null || eintrag.ablaufZeit <= new Date()) {
    return NextResponse.redirect(new URL('/login?fehler=abgelaufen', request.url))
  }

  const adminUser = await db.adminUser.findUnique({
    where: { email: eintrag.email },
    include: {
      mitgliedschaften: {
        include: { organisation: { select: { slug: true } } },
        orderBy: { createdAt: 'asc' },
      },
    },
  })

  if (!adminUser) {
    return NextResponse.redirect(new URL('/login?fehler=ungueltig', request.url))
  }

  await db.adminLoginToken.update({
    where: { id: eintrag.id },
    data: { genutztAt: new Date() },
  })

  const { wert, ablaufZeit } = erstelleSessionToken(adminUser.id)
  const standardZiel = adminUser.mitgliedschaften[0]
    ? `/admin/${adminUser.mitgliedschaften[0].organisation.slug}`
    : '/start'
  const redirectPfad = ziel && ziel.startsWith('/admin') ? ziel : standardZiel

  const response = NextResponse.redirect(new URL(redirectPfad, request.url))
  response.cookies.set(ADMIN_SESSION_COOKIE, wert, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    expires: ablaufZeit,
  })

  return response
}
