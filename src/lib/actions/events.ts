'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { db } from '@/lib/db/client'
import { requireOrgAdmin } from '@/lib/auth/org-context'
import {
  berlinWandzeitZuUTC,
  utcZuBerlinWandzeit,
  berlinDatumSchluessel,
  berlinPlusTage,
  berlinPlusMonate,
} from '@/lib/datum'

export type EventFormState = {
  error?: string
}

export type Wiederholung =
  | 'EINMALIG'
  | 'WOECHENTLICH'
  | 'ZWEIWOECHENTLICH'
  | 'MONATLICH'

const MAX_SERIEN_TERMINE = 120

const RRULE: Record<Exclude<Wiederholung, 'EINMALIG'>, string> = {
  WOECHENTLICH: 'FREQ=WEEKLY',
  ZWEIWOECHENTLICH: 'FREQ=WEEKLY;INTERVAL=2',
  MONATLICH: 'FREQ=MONTHLY',
}

const WOCHENTAG_RRULE = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'] as const

function leseDatum(formData: FormData, standardUhrzeit: string): Date | null {
  const datum = (formData.get('datum') as string)?.trim()
  const zeit = ((formData.get('zeit') as string) || standardUhrzeit).trim()
  if (!datum) return null
  const [jahr, monat, tag] = datum.split('-').map(Number)
  const [stunde, minute] = zeit.split(':').map(Number)
  if (!jahr || !monat || !tag || isNaN(stunde) || isNaN(minute)) return null
  const d = berlinWandzeitZuUTC(jahr, monat, tag, stunde, minute)
  return isNaN(d.getTime()) ? null : d
}

function leseVorlauf(formData: FormData, standardVorlauf: number): number {
  const roh = parseInt((formData.get('vorlaufMinuten') as string) || '', 10)
  if (isNaN(roh) || roh < 0) return standardVorlauf
  return Math.min(roh, 600)
}

function leseSlots(
  formData: FormData,
  erlaubteRolleIds: string[],
): { rolleId: string; anzahl: number }[] {
  const slots: { rolleId: string; anzahl: number }[] = []
  for (const rolleId of erlaubteRolleIds) {
    const anzahl = Math.max(
      0,
      Math.min(20, parseInt((formData.get(`slot_${rolleId}`) as string) || '0', 10) || 0),
    )
    if (anzahl > 0) {
      slots.push({ rolleId, anzahl })
    }
  }
  return slots
}

function serienTermine(start: Date, bis: Date, wdh: Exclude<Wiederholung, 'EINMALIG'>): Date[] {
  const termine: Date[] = []
  let cursor = start
  while (cursor <= bis && termine.length < MAX_SERIEN_TERMINE) {
    termine.push(cursor)
    if (wdh === 'WOECHENTLICH') cursor = berlinPlusTage(cursor, 7)
    else if (wdh === 'ZWEIWOECHENTLICH') cursor = berlinPlusTage(cursor, 14)
    else cursor = berlinPlusMonate(cursor, 1)
  }
  return termine
}

export async function createEvent(
  orgSlug: string,
  _prevState: EventFormState,
  formData: FormData,
): Promise<EventFormState> {
  const { organisation } = await requireOrgAdmin(orgSlug)
  const rollen = await db.rolle.findMany({
    where: { organisationId: organisation.id, aktiv: true },
    select: { id: true },
  })

  const titel = (formData.get('titel') as string)?.trim() || organisation.standardEventTitel
  const start = leseDatum(formData, organisation.standardUhrzeit)
  const slots = leseSlots(
    formData,
    rollen.map((r) => r.id),
  )
  const vorlaufMinuten = leseVorlauf(formData, organisation.standardVorlaufMinuten)
  const wiederholung = ((formData.get('wiederholung') as string) || 'EINMALIG') as Wiederholung

  if (!start) return { error: 'Datum ist erforderlich.' }
  if (slots.length === 0) return { error: 'Mindestens eine Rolle muss benötigt werden.' }

  try {
    if (wiederholung === 'EINMALIG') {
      await db.event.create({
        data: {
          organisationId: organisation.id,
          titel,
          datum: start,
          vorlaufMinuten,
          slots: { create: slots },
        },
      })
    } else {
      const bisRoh = (formData.get('bisDatum') as string)?.trim()
      if (!bisRoh) return { error: 'Für eine Serie bitte ein Enddatum angeben.' }
      const [bisJahr, bisMonat, bisTag] = bisRoh.split('-').map(Number)
      const bis = berlinWandzeitZuUTC(bisJahr, bisMonat, bisTag, 23, 59)
      if (isNaN(bis.getTime()) || bis < start) {
        return { error: 'Das Enddatum muss nach dem Startdatum liegen.' }
      }

      const termine = serienTermine(start, bis, wiederholung)
      if (termine.length === 0) return { error: 'Im gewählten Zeitraum entstehen keine Termine.' }

      const serie = await db.eventSerie.create({
        data: { organisationId: organisation.id, titel, rrule: RRULE[wiederholung] },
      })
      await db.$transaction(
        termine.map((datum) =>
          db.event.create({
            data: {
              organisationId: organisation.id,
              titel,
              datum,
              vorlaufMinuten,
              serieId: serie.id,
              slots: { create: slots },
            },
          }),
        ),
      )
    }
  } catch {
    return { error: 'Fehler beim Speichern. Bitte erneut versuchen.' }
  }

  revalidatePath(`/admin/${orgSlug}/events`)
  revalidatePath(`/admin/${orgSlug}/umfragen/neu`)
  redirect(`/admin/${orgSlug}/events`)
}

export async function updateEvent(
  orgSlug: string,
  id: string,
  _prevState: EventFormState,
  formData: FormData,
): Promise<EventFormState> {
  const { organisation } = await requireOrgAdmin(orgSlug)
  const existing = await db.event.findFirst({
    where: { id, organisationId: organisation.id },
    select: { id: true },
  })
  if (!existing) return { error: 'Event nicht gefunden.' }

  const rollen = await db.rolle.findMany({
    where: { organisationId: organisation.id },
    select: { id: true },
  })

  const titel = (formData.get('titel') as string)?.trim() || organisation.standardEventTitel
  const datum = leseDatum(formData, organisation.standardUhrzeit)
  const slots = leseSlots(
    formData,
    rollen.map((r) => r.id),
  )
  const vorlaufMinuten = leseVorlauf(formData, organisation.standardVorlaufMinuten)

  if (!datum) return { error: 'Datum ist erforderlich.' }
  if (slots.length === 0) return { error: 'Mindestens eine Rolle muss benötigt werden.' }

  try {
    await db.event.update({
      where: { id: existing.id },
      data: {
        titel,
        datum,
        vorlaufMinuten,
        slots: { deleteMany: {}, create: slots },
      },
    })
  } catch {
    return { error: 'Fehler beim Speichern. Bitte erneut versuchen.' }
  }

  revalidatePath(`/admin/${orgSlug}/events`)
  revalidatePath(`/admin/${orgSlug}/umfragen/neu`)
  redirect(`/admin/${orgSlug}/events`)
}

export async function deleteEvent(orgSlug: string, id: string) {
  const { organisation } = await requireOrgAdmin(orgSlug)
  await db.event.deleteMany({ where: { id, organisationId: organisation.id } })
  revalidatePath(`/admin/${orgSlug}/events`)
  revalidatePath(`/admin/${orgSlug}/umfragen/neu`)
}

// ---------------------------------------------------------------------------
// Quarterly event pre-generation (default: Sundays, configurable weekday)
// ---------------------------------------------------------------------------

function naechstesQuartal(jetzt: Date) {
  const { jahr, monat } = utcZuBerlinWandzeit(jetzt)
  const aktuellesQuartal = Math.floor((monat - 1) / 3)
  let naechstesIndex = aktuellesQuartal + 1
  let zielJahr = jahr
  if (naechstesIndex > 3) {
    naechstesIndex = 0
    zielJahr += 1
  }
  const startMonat = naechstesIndex * 3 + 1
  const endMonat = startMonat + 2
  const endTag = new Date(Date.UTC(zielJahr, endMonat, 0)).getUTCDate()
  return { startJahr: zielJahr, startMonat, endJahr: zielJahr, endMonat, endTag }
}

function alleWochentageImBereich(
  startJahr: number,
  startMonat: number,
  startTag: number,
  endJahr: number,
  endMonat: number,
  endTag: number,
  zielWochentag: number, // 0 = Sunday ... 6 = Saturday
): { jahr: number; monat: number; tag: number }[] {
  const tage: { jahr: number; monat: number; tag: number }[] = []
  const startMs = Date.UTC(startJahr, startMonat - 1, startTag)
  const endMs = Date.UTC(endJahr, endMonat - 1, endTag)
  const startWochentag = new Date(startMs).getUTCDay()
  const versatzTage = (zielWochentag - startWochentag + 7) % 7
  let cursor = startMs + versatzTage * 24 * 60 * 60 * 1000
  while (cursor <= endMs) {
    const d = new Date(cursor)
    tage.push({ jahr: d.getUTCFullYear(), monat: d.getUTCMonth() + 1, tag: d.getUTCDate() })
    cursor += 7 * 24 * 60 * 60 * 1000
  }
  return tage
}

export type QuartalsGenerierungResult = {
  erstellt: number
  uebersprungen: number
  quartalLabel: string
  error?: string
}

export async function generiereQuartalstermine(
  orgSlug: string,
  _prevState: QuartalsGenerierungResult | null,
  formData: FormData,
): Promise<QuartalsGenerierungResult> {
  const { organisation } = await requireOrgAdmin(orgSlug)
  const aktiveRollen = await db.rolle.findMany({
    where: { organisationId: organisation.id, aktiv: true, standardAnzahl: { gt: 0 } },
    orderBy: { sortierung: 'asc' },
  })

  const jetzt = new Date()
  const { startJahr, startMonat, endJahr, endMonat, endTag } = naechstesQuartal(jetzt)
  const quartalNummer = Math.floor((startMonat - 1) / 3) + 1
  const quartalLabel = `Q${quartalNummer} ${startJahr}`

  if (aktiveRollen.length === 0) {
    return {
      erstellt: 0,
      uebersprungen: 0,
      quartalLabel,
      error: 'Bitte zuerst unter „Rollen“ mindestens eine aktive Rolle mit Standard-Anzahl > 0 anlegen.',
    }
  }

  const zeitRoh = ((formData.get('zeit') as string) || organisation.standardUhrzeit).trim()
  const [stunde, minute] = zeitRoh.split(':').map(Number)
  const beginnStunde = isNaN(stunde) ? 10 : stunde
  const beginnMinute = isNaN(minute) ? 0 : minute
  const vorlaufMinuten = leseVorlauf(formData, organisation.standardVorlaufMinuten)
  const wochentagRoh = parseInt((formData.get('wochentag') as string) ?? '0', 10)
  const wochentag = !isNaN(wochentagRoh) && wochentagRoh >= 0 && wochentagRoh <= 6 ? wochentagRoh : 0
  const titel = ((formData.get('titel') as string) || organisation.standardEventTitel).trim()

  const tage = alleWochentageImBereich(startJahr, startMonat, 1, endJahr, endMonat, endTag, wochentag)

  const bereichStart = berlinWandzeitZuUTC(startJahr, startMonat, 1, 0, 0)
  const bereichEnde = berlinWandzeitZuUTC(endJahr, endMonat, endTag, 23, 59)
  const vorhandene = await db.event.findMany({
    where: { organisationId: organisation.id, datum: { gte: bereichStart, lte: bereichEnde } },
    select: { datum: true },
  })
  const belegteTage = new Set(vorhandene.map((e) => berlinDatumSchluessel(e.datum)))
  const p2 = (n: number) => String(n).padStart(2, '0')

  const neueTermine = tage.filter(
    (s) => !belegteTage.has(`${s.jahr}-${p2(s.monat)}-${p2(s.tag)}`),
  )

  if (neueTermine.length > 0) {
    const serie = await db.eventSerie.create({
      data: {
        organisationId: organisation.id,
        titel,
        rrule: `FREQ=WEEKLY;BYDAY=${WOCHENTAG_RRULE[wochentag]}`,
      },
    })
    await db.$transaction(
      neueTermine.map((s) =>
        db.event.create({
          data: {
            organisationId: organisation.id,
            titel,
            datum: berlinWandzeitZuUTC(s.jahr, s.monat, s.tag, beginnStunde, beginnMinute),
            vorlaufMinuten,
            serieId: serie.id,
            slots: {
              create: aktiveRollen.map((r) => ({ rolleId: r.id, anzahl: r.standardAnzahl })),
            },
          },
        }),
      ),
    )
    revalidatePath(`/admin/${orgSlug}/events`)
    revalidatePath(`/admin/${orgSlug}/umfragen/neu`)
  }

  return {
    erstellt: neueTermine.length,
    uebersprungen: tage.length - neueTermine.length,
    quartalLabel,
  }
}
