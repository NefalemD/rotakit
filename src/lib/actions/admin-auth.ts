'use server'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { db } from '@/lib/db/client'
import {
  ADMIN_SESSION_COOKIE,
  generiereLoginToken,
} from '@/lib/auth/admin-session'
import { emailFrom, getAppBaseUrl, getResendClient } from '@/lib/email'
import { adminLoginLinkHtml, adminLoginLinkText } from '@/lib/email-templates'
import { getOrgVorlage, slugifyOrgName } from '@/lib/templates'

export type LoginState = {
  error?: string
  sent?: boolean
  devLink?: string
}

async function sendeAdminLoginLink(email: string, ziel?: string, orgName?: string): Promise<string> {
  const { raw, hash, ablaufZeit } = generiereLoginToken()
  await db.adminLoginToken.create({
    data: { tokenHash: hash, email, ablaufZeit },
  })

  const baseUrl = getAppBaseUrl()
  const params = new URLSearchParams({ token: raw })
  if (ziel && ziel.startsWith('/')) {
    params.set('ziel', ziel)
  }
  const loginUrl = `${baseUrl}/auth/verify?${params.toString()}`

  const resend = getResendClient()
  if (resend) {
    await resend.emails.send({
      from: emailFrom('RotaKit'),
      to: email,
      subject: orgName ? `Anmelden bei ${orgName}` : 'Dein RotaKit Admin-Login-Link',
      html: adminLoginLinkHtml({ loginUrl, orgName }),
      text: adminLoginLinkText({ loginUrl, orgName }),
    })
  } else {
    console.info(`[RotaKit Auth] Admin-Login-Link für ${email}: ${loginUrl}`)
  }

  return loginUrl
}

export async function requestAdminLoginLink(
  _prevState: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const email = String(formData.get('email') ?? '').trim().toLowerCase()
  const ziel = String(formData.get('ziel') ?? '/admin')

  if (!email || !email.includes('@')) {
    return { error: 'Bitte eine gültige E-Mail-Adresse eingeben.' }
  }

  const adminUser = await db.adminUser.findUnique({ where: { email } })

  // In production, do not reveal whether the email exists (anti-enumeration)
  if (!adminUser) {
    return { sent: true }
  }

  const loginUrl = await sendeAdminLoginLink(email, ziel)

  return {
    sent: true,
    devLink: process.env.NODE_ENV !== 'production' && !getResendClient() ? loginUrl : undefined,
  }
}

export type RegisterState = {
  error?: string
  sent?: boolean
  devLink?: string
}

export async function registerOrganisation(
  _prevState: RegisterState,
  formData: FormData,
): Promise<RegisterState> {
  const orgName = String(formData.get('orgName') ?? '').trim()
  const adminEmail = String(formData.get('adminEmail') ?? '').trim().toLowerCase()
  const adminName = String(formData.get('adminName') ?? '').trim() || null
  const vorlageId = String(formData.get('vorlage') ?? 'kirche-technik')

  if (orgName.length < 2) {
    return { error: 'Bitte einen Organisations- oder Teamnamen angeben (mind. 2 Zeichen).' }
  }
  if (!adminEmail || !adminEmail.includes('@')) {
    return { error: 'Bitte eine gültige E-Mail-Adresse angeben.' }
  }

  const vorlage = getOrgVorlage(vorlageId)
  const basisSlug = slugifyOrgName(orgName)

  // Determine a unique slug
  let slug = basisSlug
  let suffix = 2
  while (await db.organisation.findUnique({ where: { slug }, select: { id: true } })) {
    slug = `${basisSlug}-${suffix}`
    suffix += 1
  }

  // 90-day free trial quarter
  const trialBis = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000)

  const org = await db.$transaction(async (tx) => {
    const createdOrg = await tx.organisation.create({
      data: {
        slug,
        name: orgName,
        standardEventTitel: vorlage.standardEventTitel,
        standardUhrzeit: vorlage.standardUhrzeit,
        standardVorlaufMinuten: vorlage.standardVorlaufMinuten,
        replyToEmail: adminEmail,
        plan: 'TRIAL',
        trialBis,
        rollen: {
          create: vorlage.rollen.map((r, idx) => ({
            name: r.name,
            farbe: r.farbe,
            standardAnzahl: r.standardAnzahl,
            sortierung: idx,
          })),
        },
      },
    })

    const adminUser = await tx.adminUser.upsert({
      where: { email: adminEmail },
      update: adminName ? { name: adminName } : {},
      create: { email: adminEmail, name: adminName },
    })

    await tx.adminMitgliedschaft.create({
      data: {
        adminUserId: adminUser.id,
        organisationId: createdOrg.id,
        rolle: 'OWNER',
      },
    })

    return createdOrg
  })

  const loginUrl = await sendeAdminLoginLink(adminEmail, `/admin/${org.slug}`, org.name)

  return {
    sent: true,
    devLink: process.env.NODE_ENV !== 'production' && !getResendClient() ? loginUrl : undefined,
  }
}

export async function logout(): Promise<void> {
  const cookieStore = await cookies()
  cookieStore.delete(ADMIN_SESSION_COOKIE)
  redirect('/login')
}
