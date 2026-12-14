'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { db } from '@/lib/db/client'
import { requireOrgAdmin } from '@/lib/auth/org-context'
import { berlinTagesEnde } from '@/lib/datum'
import { magicLinkAblaufZeit } from '@/lib/auth/magic-link'
import crypto from 'crypto'

export type UmfrageFormState = { error?: string }
export type VerfuegbarkeitsState = { error?: string; success?: boolean }

export async function createUmfragerunde(
  orgSlug: string,
  _prevState: UmfrageFormState,
  formData: FormData,
): Promise<UmfrageFormState> {
  const { organisation } = await requireOrgAdmin(orgSlug)

  const name = (formData.get('name') as string)?.trim()
  const deadlineRoh = (formData.get('deadlineAt') as string)?.trim()
  const eventIds = formData.getAll('eventIds') as string[]

  if (!name) return { error: 'Name ist erforderlich.' }
  if (!deadlineRoh) return { error: 'Deadline ist erforderlich.' }
  if (eventIds.length === 0) return { error: 'Mindestens ein Event auswählen.' }

  const deadlineAt = berlinTagesEnde(deadlineRoh)
  if (!deadlineAt) return { error: 'Ungültiges Datum.' }

  // Only allow events belonging to this organization
  const eigeneEvents = await db.event.findMany({
    where: { organisationId: organisation.id, id: { in: eventIds } },
    select: { id: true },
  })
  if (eigeneEvents.length === 0) return { error: 'Mindestens ein gültiges Event auswählen.' }

  try {
    await db.umfragerunde.create({
      data: {
        organisationId: organisation.id,
        name,
        deadlineAt,
        events: {
          create: eigeneEvents.map((e) => ({ eventId: e.id })),
        },
      },
    })
  } catch {
    return { error: 'Fehler beim Speichern.' }
  }

  revalidatePath(`/admin/${orgSlug}/umfragen`)
  redirect(`/admin/${orgSlug}/umfragen`)
}

export async function setUmfragestatus(
  orgSlug: string,
  id: string,
  status: 'OFFEN' | 'GESCHLOSSEN' | 'ABGESCHLOSSEN',
) {
  const { organisation } = await requireOrgAdmin(orgSlug)
  await db.umfragerunde.updateMany({
    where: { id, organisationId: organisation.id },
    data: { status },
  })
  revalidatePath(`/admin/${orgSlug}/umfragen`)
  revalidatePath(`/admin/${orgSlug}/umfragen/${id}`)
}

export async function deleteUmfragerunde(orgSlug: string, id: string) {
  const { organisation } = await requireOrgAdmin(orgSlug)
  await db.umfragerunde.deleteMany({ where: { id, organisationId: organisation.id } })
  revalidatePath(`/admin/${orgSlug}/umfragen`)
  revalidatePath(`/admin/${orgSlug}/planung`)
  redirect(`/admin/${orgSlug}/umfragen`)
}

export async function deleteUmfragerundeAusListe(orgSlug: string, id: string) {
  const { organisation } = await requireOrgAdmin(orgSlug)
  await db.umfragerunde.deleteMany({ where: { id, organisationId: organisation.id } })
  revalidatePath(`/admin/${orgSlug}/umfragen`)
  revalidatePath(`/admin/${orgSlug}/planung`)
}

export async function aktualisiereUmfragerundEvents(
  orgSlug: string,
  umfragerundId: string,
  _prevState: UmfrageFormState,
  formData: FormData,
): Promise<UmfrageFormState> {
  const { organisation } = await requireOrgAdmin(orgSlug)
  const gewaehltRoh = formData.getAll('eventIds') as string[]

  const runde = await db.umfragerunde.findFirst({
    where: { id: umfragerundId, organisationId: organisation.id },
    include: { events: true },
  })
  if (!runde) return { error: 'Umfragerunde nicht gefunden.' }
  if (gewaehltRoh.length === 0) return { error: 'Mindestens ein Event auswählen.' }

  const eigeneEvents = await db.event.findMany({
    where: { organisationId: organisation.id, id: { in: gewaehltRoh } },
    select: { id: true },
  })
  const gewaehlt = eigeneEvents.map((e) => e.id)
  if (gewaehlt.length === 0) return { error: 'Mindestens ein gültiges Event auswählen.' }

  const vorher = new Set(runde.events.map((e) => e.eventId))
  const nachher = new Set(gewaehlt)
  const hinzu = gewaehlt.filter((id) => !vorher.has(id))
  const weg = [...vorher].filter((id) => !nachher.has(id))

  if (hinzu.length === 0 && weg.length === 0) return {}

  try {
    await db.$transaction([
      db.umfragrundEvent.deleteMany({
        where: { umfragerundId: runde.id, eventId: { in: weg } },
      }),
      db.umfragrundEvent.createMany({
        data: hinzu.map((eventId) => ({ umfragerundId: runde.id, eventId })),
        skipDuplicates: true,
      }),
    ])
  } catch {
    return { error: 'Fehler beim Speichern.' }
  }

  revalidatePath(`/admin/${orgSlug}/umfragen/${umfragerundId}`)
  revalidatePath(`/admin/${orgSlug}/planung/${umfragerundId}`)
  return {}
}

export async function generiereLinks(orgSlug: string, umfragerundId: string) {
  const { organisation } = await requireOrgAdmin(orgSlug)
  const personen = await db.person.findMany({
    where: { organisationId: organisation.id, aktiv: true },
  })
  const jetzt = new Date()
  const ablaufZeit = magicLinkAblaufZeit(jetzt)

  await db.$transaction(async (tx) => {
    for (const person of personen) {
      const existing = await tx.magicLinkToken.findFirst({
        where: { personId: person.id, ablaufZeit: { gt: jetzt } },
        orderBy: { createdAt: 'desc' },
      })
      if (!existing) {
        await tx.magicLinkToken.create({
          data: {
            token: crypto.randomBytes(32).toString('hex'),
            personId: person.id,
            ablaufZeit,
          },
        })
      }
    }
  })

  revalidatePath(`/admin/${orgSlug}/umfragen/${umfragerundId}`)
}

export async function speichereVerfuegbarkeiten(
  tokenString: string,
  umfragerundId: string,
  _prevState: VerfuegbarkeitsState,
  formData: FormData,
): Promise<VerfuegbarkeitsState> {
  const jetzt = new Date()

  const magicToken = await db.magicLinkToken.findUnique({
    where: { token: tokenString },
    include: { person: { select: { id: true, organisationId: true } } },
  })

  if (!magicToken || magicToken.ablaufZeit < jetzt) {
    return { error: 'Ungültiger oder abgelaufener Link.' }
  }

  const runde = await db.umfragerunde.findFirst({
    where: { id: umfragerundId, organisationId: magicToken.person.organisationId },
    include: { events: true },
  })

  if (!runde) return { error: 'Umfragerunde nicht gefunden.' }
  if (runde.status !== 'OFFEN') return { error: 'Diese Umfrage ist nicht mehr geöffnet.' }

  const updates = runde.events.map((ue) => {
    const val = formData.get(`status_${ue.eventId}`) as string
    return {
      eventId: ue.eventId,
      status: (['JA', 'NEIN', 'VIELLEICHT'].includes(val) ? val : 'NEIN') as
        | 'JA'
        | 'NEIN'
        | 'VIELLEICHT',
    }
  })

  try {
    await db.$transaction([
      ...updates.map(({ eventId, status }) =>
        db.verfuegbarkeit.upsert({
          where: { personId_eventId: { personId: magicToken.personId, eventId } },
          update: { status },
          create: { personId: magicToken.personId, eventId, status },
        }),
      ),
      db.magicLinkToken.update({
        where: { id: magicToken.id },
        data: { genutzt: true },
      }),
    ])
  } catch {
    return { error: 'Fehler beim Speichern. Bitte erneut versuchen.' }
  }

  return { success: true }
}
