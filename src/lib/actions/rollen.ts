'use server'

import { revalidatePath } from 'next/cache'
import { db } from '@/lib/db/client'
import { requireOrgAdmin } from '@/lib/auth/org-context'
import { ROLLEN_FARBEN, type RollenFarbe } from '@/lib/rollen-farben'

export type RolleFormState = {
  error?: string
  success?: boolean
}

function leseFarbe(raw: FormDataEntryValue | null): RollenFarbe {
  const val = String(raw ?? 'slate')
  return val in ROLLEN_FARBEN ? (val as RollenFarbe) : 'slate'
}

export async function createRolle(
  orgSlug: string,
  _prevState: RolleFormState,
  formData: FormData,
): Promise<RolleFormState> {
  const { organisation } = await requireOrgAdmin(orgSlug)

  const name = String(formData.get('name') ?? '').trim()
  const farbe = leseFarbe(formData.get('farbe'))
  const standardAnzahl = Math.max(0, Math.min(20, parseInt(String(formData.get('standardAnzahl') ?? '1'), 10) || 1))

  if (name.length < 2) {
    return { error: 'Rollenname muss mindestens 2 Zeichen lang sein.' }
  }

  const maxSort = await db.rolle.aggregate({
    where: { organisationId: organisation.id },
    _max: { sortierung: true },
  })

  try {
    await db.rolle.create({
      data: {
        organisationId: organisation.id,
        name,
        farbe,
        standardAnzahl,
        sortierung: (maxSort._max.sortierung ?? -1) + 1,
      },
    })
  } catch (e: unknown) {
    if (typeof e === 'object' && e !== null && 'code' in e && e.code === 'P2002') {
      return { error: 'Eine Rolle mit diesem Namen existiert bereits.' }
    }
    return { error: 'Fehler beim Anlegen der Rolle.' }
  }

  revalidatePath(`/admin/${orgSlug}/rollen`)
  revalidatePath(`/admin/${orgSlug}/personen`)
  revalidatePath(`/admin/${orgSlug}/events`)
  return { success: true }
}

export async function updateRolle(
  orgSlug: string,
  rolleId: string,
  _prevState: RolleFormState,
  formData: FormData,
): Promise<RolleFormState> {
  const { organisation } = await requireOrgAdmin(orgSlug)

  const name = String(formData.get('name') ?? '').trim()
  const farbe = leseFarbe(formData.get('farbe'))
  const standardAnzahl = Math.max(0, Math.min(20, parseInt(String(formData.get('standardAnzahl') ?? '1'), 10) || 0))

  if (name.length < 2) {
    return { error: 'Rollenname muss mindestens 2 Zeichen lang sein.' }
  }

  try {
    const res = await db.rolle.updateMany({
      where: { id: rolleId, organisationId: organisation.id },
      data: { name, farbe, standardAnzahl },
    })
    if (res.count === 0) return { error: 'Rolle nicht gefunden.' }
  } catch (e: unknown) {
    if (typeof e === 'object' && e !== null && 'code' in e && e.code === 'P2002') {
      return { error: 'Eine Rolle mit diesem Namen existiert bereits.' }
    }
    return { error: 'Fehler beim Speichern.' }
  }

  revalidatePath(`/admin/${orgSlug}/rollen`)
  revalidatePath(`/admin/${orgSlug}/personen`)
  revalidatePath(`/admin/${orgSlug}/events`)
  return { success: true }
}

export async function toggleRolleAktiv(orgSlug: string, rolleId: string, aktuellerWert: boolean) {
  const { organisation } = await requireOrgAdmin(orgSlug)
  await db.rolle.updateMany({
    where: { id: rolleId, organisationId: organisation.id },
    data: { aktiv: !aktuellerWert },
  })
  revalidatePath(`/admin/${orgSlug}/rollen`)
  revalidatePath(`/admin/${orgSlug}/personen`)
  revalidatePath(`/admin/${orgSlug}/events`)
}
