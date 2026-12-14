'use server'

import { revalidatePath } from 'next/cache'
import { db } from '@/lib/db/client'
import { requireOrgAdmin } from '@/lib/auth/org-context'
import { generiereLoginToken } from '@/lib/auth/admin-session'
import { emailFrom, getAppBaseUrl, getResendClient } from '@/lib/email'
import { adminLoginLinkHtml, adminLoginLinkText } from '@/lib/email-templates'

export type EinstellungenState = {
  error?: string
  success?: string
}

export async function updateOrganisationEinstellungen(
  orgSlug: string,
  _prevState: EinstellungenState,
  formData: FormData,
): Promise<EinstellungenState> {
  const { organisation } = await requireOrgAdmin(orgSlug)

  const name = String(formData.get('name') ?? '').trim()
  const standardEventTitel = String(formData.get('standardEventTitel') ?? '').trim() || 'Veranstaltung'
  const standardUhrzeit = String(formData.get('standardUhrzeit') ?? '10:00').trim()
  const vorlaufRoh = parseInt(String(formData.get('standardVorlaufMinuten') ?? '60'), 10)
  const standardVorlaufMinuten = isNaN(vorlaufRoh) ? 60 : Math.max(0, Math.min(600, vorlaufRoh))
  const replyToEmail = String(formData.get('replyToEmail') ?? '').trim() || null

  if (name.length < 2) {
    return { error: 'Organisationsname muss mindestens 2 Zeichen lang sein.' }
  }

  await db.organisation.update({
    where: { id: organisation.id },
    data: {
      name,
      standardEventTitel,
      standardUhrzeit,
      standardVorlaufMinuten,
      replyToEmail,
    },
  })

  revalidatePath(`/admin/${orgSlug}`)
  revalidatePath(`/admin/${orgSlug}/einstellungen`)
  return { success: 'Einstellungen gespeichert.' }
}

export async function einladeAdmin(
  orgSlug: string,
  _prevState: EinstellungenState,
  formData: FormData,
): Promise<EinstellungenState> {
  const { organisation } = await requireOrgAdmin(orgSlug)

  const email = String(formData.get('email') ?? '').trim().toLowerCase()
  const name = String(formData.get('name') ?? '').trim() || null

  if (!email || !email.includes('@')) {
    return { error: 'Bitte eine gültige E-Mail-Adresse eingeben.' }
  }

  const adminUser = await db.adminUser.upsert({
    where: { email },
    update: name ? { name } : {},
    create: { email, name },
  })

  const vorhanden = await db.adminMitgliedschaft.findUnique({
    where: {
      adminUserId_organisationId: {
        adminUserId: adminUser.id,
        organisationId: organisation.id,
      },
    },
  })

  if (vorhanden) {
    return { error: 'Diese E-Mail-Adresse ist bereits Admin in diesem Team.' }
  }

  await db.adminMitgliedschaft.create({
    data: {
      adminUserId: adminUser.id,
      organisationId: organisation.id,
      rolle: 'ADMIN',
    },
  })

  // Send a login link directly
  const { raw, hash, ablaufZeit } = generiereLoginToken()
  await db.adminLoginToken.create({
    data: { tokenHash: hash, email, ablaufZeit },
  })

  const loginUrl = `${getAppBaseUrl()}/auth/verify?token=${encodeURIComponent(raw)}&ziel=${encodeURIComponent(`/admin/${orgSlug}`)}`
  const resend = getResendClient()
  if (resend) {
    await resend.emails.send({
      from: emailFrom(organisation.name),
      to: email,
      subject: `Admin-Einladung für ${organisation.name}`,
      html: adminLoginLinkHtml({ loginUrl, orgName: organisation.name }),
      text: adminLoginLinkText({ loginUrl, orgName: organisation.name }),
    })
  } else {
    console.info(`[RotaKit Auth] Admin-Einladung für ${email}: ${loginUrl}`)
  }

  revalidatePath(`/admin/${orgSlug}/einstellungen`)
  return { success: `${email} wurde als Admin hinzugefügt und eingeladen.` }
}

export async function entferneAdmin(orgSlug: string, mitgliedschaftId: string) {
  const { organisation, mitgliedschaft } = await requireOrgAdmin(orgSlug)

  // Prevent removing yourself if you are the sole remaining admin
  const anzahlAdmins = await db.adminMitgliedschaft.count({
    where: { organisationId: organisation.id },
  })
  if (anzahlAdmins <= 1 || mitgliedschaftId === mitgliedschaft.id) {
    return
  }

  await db.adminMitgliedschaft.deleteMany({
    where: { id: mitgliedschaftId, organisationId: organisation.id },
  })
  revalidatePath(`/admin/${orgSlug}/einstellungen`)
}
