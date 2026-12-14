import { cookies } from 'next/headers'
import { notFound, redirect } from 'next/navigation'
import { db } from '@/lib/db/client'
import { ADMIN_SESSION_COOKIE, leseSessionToken } from './admin-session'

export async function getAktuellerAdminUser() {
  const cookieStore = await cookies()
  const rawCookie = cookieStore.get(ADMIN_SESSION_COOKIE)?.value
  const parsed = leseSessionToken(rawCookie)

  if (parsed) {
    return db.adminUser.findUnique({
      where: { id: parsed.adminUserId },
      include: {
        mitgliedschaften: {
          include: { organisation: true },
          orderBy: { createdAt: 'asc' },
        },
      },
    })
  }

  // Local dev convenience (next dev): fall back to the first admin in the DB
  // if present, so local work works without email setup.
  if (process.env.NODE_ENV !== 'production') {
    return db.adminUser.findFirst({
      include: {
        mitgliedschaften: {
          include: { organisation: true },
          orderBy: { createdAt: 'asc' },
        },
      },
      orderBy: { createdAt: 'asc' },
    })
  }

  return null
}

export async function requireAdminUser(ziel = '/admin') {
  const adminUser = await getAktuellerAdminUser()
  if (!adminUser) {
    redirect(`/login?ziel=${encodeURIComponent(ziel)}`)
  }
  return adminUser
}

/**
 * Central multi-tenant guard for all /admin/[slug] pages and server actions.
 * Verifies both the admin session and membership in the requested organization.
 */
export async function requireOrgAdmin(orgSlug: string) {
  const adminUser = await requireAdminUser(`/admin/${orgSlug}`)
  const mitgliedschaft = adminUser.mitgliedschaften.find(
    (m) => m.organisation.slug === orgSlug,
  )

  if (!mitgliedschaft) {
    notFound()
  }

  return {
    adminUser,
    mitgliedschaft,
    organisation: mitgliedschaft.organisation,
    alleOrganisationen: adminUser.mitgliedschaften.map((m) => m.organisation),
  }
}
