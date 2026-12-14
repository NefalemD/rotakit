'use server'

import { revalidatePath } from 'next/cache'
import { db } from '@/lib/db/client'
import { requireOrgAdmin } from '@/lib/auth/org-context'
import { assign } from '@/lib/scheduler/assign'
import type { SchedulerInput } from '@/lib/scheduler/types'

export async function startePlanung(
  orgSlug: string,
  umfragerundId: string,
): Promise<{ error?: string }> {
  const { organisation } = await requireOrgAdmin(orgSlug)

  const runde = await db.umfragerunde.findFirst({
    where: { id: umfragerundId, organisationId: organisation.id },
    include: {
      events: {
        include: {
          event: { include: { slots: true } },
        },
      },
    },
  })
  if (!runde) return { error: 'Umfragerunde nicht gefunden.' }

  const eventIds = runde.events.map((ue) => ue.eventId)

  const [personen, verfuegbarkeiten, historiePast, bereitsBestaetigt] = await Promise.all([
    db.person.findMany({
      where: { organisationId: organisation.id, aktiv: true },
      include: { qualifikationen: true },
    }),
    db.verfuegbarkeit.findMany({
      where: { eventId: { in: eventIds } },
    }),
    db.zuteilung.findMany({
      where: {
        status: { in: ['BESTAETIGT', 'MANUELL_GEAENDERT'] },
        event: { organisationId: organisation.id, datum: { lt: new Date() } },
      },
      include: { event: true },
    }),
    db.zuteilung.findMany({
      where: {
        eventId: { in: eventIds },
        status: { in: ['BESTAETIGT', 'MANUELL_GEAENDERT'] },
      },
    }),
  ])

  // Count how many spots per (eventId, rolleId) are already confirmed
  const bestaetigtProSlot = new Map<string, number>()
  const bestaetigtePersonenProEvent = new Map<string, Set<string>>()
  for (const z of bereitsBestaetigt) {
    const key = `${z.eventId}:${z.rolleId}`
    bestaetigtProSlot.set(key, (bestaetigtProSlot.get(key) ?? 0) + 1)
    if (!bestaetigtePersonenProEvent.has(z.eventId)) {
      bestaetigtePersonenProEvent.set(z.eventId, new Set())
    }
    bestaetigtePersonenProEvent.get(z.eventId)!.add(z.personId)
  }

  const input: SchedulerInput = {
    events: runde.events.map(({ event }) => ({
      id: event.id,
      datum: event.datum,
      slots: event.slots
        .map((s) => {
          const belegt = bestaetigtProSlot.get(`${event.id}:${s.rolleId}`) ?? 0
          return { rolleId: s.rolleId, anzahl: Math.max(0, s.anzahl - belegt) }
        })
        .filter((s) => s.anzahl > 0),
    })),
    persons: personen.map((p) => ({
      id: p.id,
      qualifikationen: p.qualifikationen.map((q) => q.rolleId),
      praeferenzRolleId: p.praeferenzRolleId,
    })),
    // Do not suggest people who are already confirmed for the respective event
    availabilities: verfuegbarkeiten
      .filter((v) => !bestaetigtePersonenProEvent.get(v.eventId)?.has(v.personId))
      .map((v) => ({
        personId: v.personId,
        eventId: v.eventId,
        status: v.status,
        rollePraeferenzId: v.rollePraeferenzId,
      })),
    history: historiePast.map((z) => ({
      personId: z.personId,
      datum: z.event.datum,
      rolleId: z.rolleId,
    })),
  }

  const result = assign(input)

  const neueVorschlaege = result.assignments.filter(
    (a) => !bestaetigtePersonenProEvent.get(a.eventId)?.has(a.personId),
  )

  await db.$transaction(async (tx) => {
    await tx.zuteilung.deleteMany({
      where: {
        eventId: { in: eventIds },
        status: { in: ['VORSCHLAG_AUTO', 'VORSCHLAG_BACKUP'] },
      },
    })

    if (neueVorschlaege.length > 0) {
      await tx.zuteilung.createMany({
        data: neueVorschlaege.map((a) => ({
          eventId: a.eventId,
          personId: a.personId,
          rolleId: a.rolleId,
          status: a.status,
          erstelltVon: 'SCHEDULER',
        })),
        skipDuplicates: true,
      })
    }
  })

  revalidatePath(`/admin/${orgSlug}/planung/${umfragerundId}`)
  return {}
}

export async function bestaetigeZuteilung(orgSlug: string, id: string, umfragerundId: string) {
  const { organisation } = await requireOrgAdmin(orgSlug)
  await db.zuteilung.updateMany({
    where: { id, event: { organisationId: organisation.id } },
    data: { status: 'BESTAETIGT' },
  })
  revalidatePath(`/admin/${orgSlug}/planung/${umfragerundId}`)
}

export async function bestaetigeAlleAuto(orgSlug: string, umfragerundId: string) {
  const { organisation } = await requireOrgAdmin(orgSlug)
  const runde = await db.umfragerunde.findFirst({
    where: { id: umfragerundId, organisationId: organisation.id },
    include: { events: true },
  })
  if (!runde) return

  await db.zuteilung.updateMany({
    where: {
      eventId: { in: runde.events.map((ue) => ue.eventId) },
      status: 'VORSCHLAG_AUTO',
    },
    data: { status: 'BESTAETIGT' },
  })
  revalidatePath(`/admin/${orgSlug}/planung/${umfragerundId}`)
}

export async function setzePerson(
  orgSlug: string,
  eventId: string,
  rolleId: string,
  umfragerundId: string,
  formData: FormData,
) {
  const { organisation } = await requireOrgAdmin(orgSlug)
  const personId = String(formData.get('personId') ?? '')
  const ersetzeZuteilungId = String(formData.get('ersetzeZuteilungId') ?? '')
  if (!personId) return

  // Ownership check: event, role, and person must belong to the organization
  const [event, rolle, person] = await Promise.all([
    db.event.findFirst({ where: { id: eventId, organisationId: organisation.id }, select: { id: true } }),
    db.rolle.findFirst({ where: { id: rolleId, organisationId: organisation.id }, select: { id: true } }),
    db.person.findFirst({ where: { id: personId, organisationId: organisation.id }, select: { id: true } }),
  ])
  if (!event || !rolle || !person) return

  await db.$transaction(async (tx) => {
    if (ersetzeZuteilungId) {
      await tx.zuteilung.deleteMany({
        where: { id: ersetzeZuteilungId, event: { organisationId: organisation.id } },
      })
    }

    await tx.zuteilung.upsert({
      where: { eventId_personId: { eventId, personId } },
      update: { rolleId, status: 'MANUELL_GEAENDERT', erstelltVon: 'ADMIN' },
      create: {
        eventId,
        personId,
        rolleId,
        status: 'MANUELL_GEAENDERT',
        erstelltVon: 'ADMIN',
      },
    })
  })

  revalidatePath(`/admin/${orgSlug}/planung/${umfragerundId}`)
}

export async function loescheZuteilung(orgSlug: string, id: string, umfragerundId: string) {
  const { organisation } = await requireOrgAdmin(orgSlug)
  await db.zuteilung.deleteMany({
    where: { id, event: { organisationId: organisation.id } },
  })
  revalidatePath(`/admin/${orgSlug}/planung/${umfragerundId}`)
}
