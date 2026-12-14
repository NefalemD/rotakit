'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { db } from '@/lib/db/client'
import { requireOrgAdmin } from '@/lib/auth/org-context'

export type PersonFormState = {
  error?: string
}

export async function createPerson(
  orgSlug: string,
  _prevState: PersonFormState,
  formData: FormData,
): Promise<PersonFormState> {
  const { organisation } = await requireOrgAdmin(orgSlug)

  const name = (formData.get('name') as string)?.trim()
  const email = (formData.get('email') as string)?.trim().toLowerCase()
  const praeferenzRoh = (formData.get('praeferenzRolleId') as string)?.trim() || ''
  const rolleIds = formData.getAll('qualifikationen') as string[]

  if (!name) return { error: 'Name ist erforderlich.' }
  if (!email) return { error: 'E-Mail ist erforderlich.' }
  if (rolleIds.length === 0) return { error: 'Mindestens eine Rolle auswählen.' }

  // Only accept roles that actually belong to this organization
  const gueltigeRollen = await db.rolle.findMany({
    where: { organisationId: organisation.id, id: { in: rolleIds } },
    select: { id: true },
  })
  const gueltigeIds = new Set(gueltigeRollen.map((r) => r.id))
  if (gueltigeIds.size === 0) return { error: 'Mindestens eine gültige Rolle auswählen.' }

  const praeferenzRolleId = praeferenzRoh && gueltigeIds.has(praeferenzRoh) ? praeferenzRoh : null

  try {
    await db.person.create({
      data: {
        organisationId: organisation.id,
        name,
        email,
        praeferenzRolleId,
        qualifikationen: {
          create: [...gueltigeIds].map((rolleId) => ({ rolleId })),
        },
      },
    })
  } catch (e: unknown) {
    if (typeof e === 'object' && e !== null && 'code' in e && e.code === 'P2002') {
      return { error: 'Diese E-Mail-Adresse ist in diesem Team bereits vergeben.' }
    }
    return { error: 'Fehler beim Speichern. Bitte erneut versuchen.' }
  }

  revalidatePath(`/admin/${orgSlug}/personen`)
  redirect(`/admin/${orgSlug}/personen`)
}

export async function updatePerson(
  orgSlug: string,
  id: string,
  _prevState: PersonFormState,
  formData: FormData,
): Promise<PersonFormState> {
  const { organisation } = await requireOrgAdmin(orgSlug)

  const existing = await db.person.findFirst({
    where: { id, organisationId: organisation.id },
    select: { id: true },
  })
  if (!existing) return { error: 'Person nicht gefunden.' }

  const name = (formData.get('name') as string)?.trim()
  const email = (formData.get('email') as string)?.trim().toLowerCase()
  const praeferenzRoh = (formData.get('praeferenzRolleId') as string)?.trim() || ''
  const rolleIds = formData.getAll('qualifikationen') as string[]

  if (!name) return { error: 'Name ist erforderlich.' }
  if (!email) return { error: 'E-Mail ist erforderlich.' }
  if (rolleIds.length === 0) return { error: 'Mindestens eine Rolle auswählen.' }

  const gueltigeRollen = await db.rolle.findMany({
    where: { organisationId: organisation.id, id: { in: rolleIds } },
    select: { id: true },
  })
  const gueltigeIds = new Set(gueltigeRollen.map((r) => r.id))
  if (gueltigeIds.size === 0) return { error: 'Mindestens eine gültige Rolle auswählen.' }

  const praeferenzRolleId = praeferenzRoh && gueltigeIds.has(praeferenzRoh) ? praeferenzRoh : null

  try {
    await db.person.update({
      where: { id: existing.id },
      data: {
        name,
        email,
        praeferenzRolleId,
        qualifikationen: {
          deleteMany: {},
          create: [...gueltigeIds].map((rolleId) => ({ rolleId })),
        },
      },
    })
  } catch (e: unknown) {
    if (typeof e === 'object' && e !== null && 'code' in e && e.code === 'P2002') {
      return { error: 'Diese E-Mail-Adresse ist in diesem Team bereits vergeben.' }
    }
    return { error: 'Fehler beim Speichern. Bitte erneut versuchen.' }
  }

  revalidatePath(`/admin/${orgSlug}/personen`)
  redirect(`/admin/${orgSlug}/personen`)
}

export async function toggleAktiv(orgSlug: string, id: string, aktuellerWert: boolean) {
  const { organisation } = await requireOrgAdmin(orgSlug)
  await db.person.updateMany({
    where: { id, organisationId: organisation.id },
    data: { aktiv: !aktuellerWert },
  })
  revalidatePath(`/admin/${orgSlug}/personen`)
}
