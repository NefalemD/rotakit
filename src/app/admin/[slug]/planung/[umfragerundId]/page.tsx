import Link from 'next/link'
import { notFound } from 'next/navigation'
import { db } from '@/lib/db/client'
import { requireOrgAdmin } from '@/lib/auth/org-context'
import {
  startePlanung,
  bestaetigeZuteilung,
  bestaetigeAlleAuto,
  setzePerson,
  loescheZuteilung,
} from '@/lib/actions/planung'
import { sendeDienstErinnerungen } from '@/lib/actions/email'
import { getRollenFarbStil } from '@/lib/rollen-farben'
import { EmailButton } from '@/components/admin/email-button'
import { Button, buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { deFormat } from '@/lib/datum'

const STATUS_INFO: Record<string, { label: string; klasse: string }> = {
  VORSCHLAG_AUTO: { label: 'Automatisch', klasse: 'bg-zinc-100 text-zinc-600' },
  VORSCHLAG_BACKUP: { label: 'Backup ⚠', klasse: 'bg-yellow-100 text-yellow-800' },
  BESTAETIGT: { label: 'Bestätigt', klasse: 'bg-green-100 text-green-800' },
  MANUELL_GEAENDERT: { label: 'Manuell', klasse: 'bg-blue-100 text-blue-800' },
}

const datumFormat = deFormat({ weekday: 'short', day: '2-digit', month: '2-digit' })

export default async function PlanungsDetailPage({
  params,
}: {
  params: Promise<{ slug: string; umfragerundId: string }>
}) {
  const { slug, umfragerundId } = await params
  const { organisation } = await requireOrgAdmin(slug)

  const runde = await db.umfragerunde.findFirst({
    where: { id: umfragerundId, organisationId: organisation.id },
    include: {
      events: {
        include: {
          event: {
            include: {
              slots: {
                include: { rolle: true },
                orderBy: { rolle: { sortierung: 'asc' } },
              },
              zuteilungen: { include: { person: true, rolle: true } },
            },
          },
        },
        orderBy: { event: { datum: 'asc' } },
      },
    },
  })
  if (!runde) notFound()

  const personen = await db.person.findMany({
    where: { organisationId: organisation.id, aktiv: true },
    include: { qualifikationen: true },
    orderBy: { name: 'asc' },
  })

  const eventIds = runde.events.map((ue) => ue.eventId)
  const verfuegbarkeiten = await db.verfuegbarkeit.findMany({
    where: { eventId: { in: eventIds } },
  })
  const antworten = new Map<string, Map<string, string>>()
  for (const v of verfuegbarkeiten) {
    if (!antworten.has(v.eventId)) antworten.set(v.eventId, new Map())
    antworten.get(v.eventId)!.set(v.personId, v.status)
  }

  const alleEvents = runde.events
  const geplanteSlots = alleEvents.flatMap((ue) => ue.event.zuteilungen)
  const autoVorschlaege = geplanteSlots.filter((z) => z.status === 'VORSCHLAG_AUTO').length
  const backupVorschlaege = geplanteSlots.filter((z) => z.status === 'VORSCHLAG_BACKUP').length
  const bestaetigt = geplanteSlots.filter(
    (z) => z.status === 'BESTAETIGT' || z.status === 'MANUELL_GEAENDERT',
  ).length

  const startAction = async () => {
    'use server'
    await startePlanung(slug, umfragerundId)
  }

  const bestaetigeAlleAction = async () => {
    'use server'
    await bestaetigeAlleAuto(slug, umfragerundId)
  }

  return (
    <div className="p-6 space-y-8">
      <div>
        <Link href={`/admin/${slug}/planung`} className="text-sm text-muted-foreground hover:text-foreground">
          ← Zurück zur Planung
        </Link>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h1 className="text-xl font-semibold">{runde.name}</h1>
          <Link
            href={`/admin/${slug}/umfragen/${umfragerundId}`}
            className={buttonVariants({ variant: 'outline', size: 'sm' })}
          >
            Umfrage-Ergebnisse ansehen →
          </Link>
        </div>
      </div>

      <div className="flex flex-wrap gap-3 items-center">
        <form action={startAction}>
          <Button type="submit">
            {geplanteSlots.length === 0 ? '▶ Planung starten' : '↺ Planung neu starten'}
          </Button>
        </form>
        {autoVorschlaege > 0 && (
          <form action={bestaetigeAlleAction}>
            <Button type="submit" variant="outline">
              ✓ Alle Automatischen bestätigen ({autoVorschlaege})
            </Button>
          </form>
        )}
        {bestaetigt > 0 && (
          <EmailButton
            action={sendeDienstErinnerungen.bind(null, slug, umfragerundId)}
            label="Dienstplan per E-Mail senden"
          />
        )}
      </div>

      {geplanteSlots.length > 0 && (
        <div className="flex gap-3 flex-wrap">
          {bestaetigt > 0 && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-green-100 px-3 py-1 text-xs font-medium text-green-800">
              ✓ {bestaetigt} bestätigt
            </span>
          )}
          {autoVorschlaege > 0 && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-zinc-100 px-3 py-1 text-xs font-medium text-zinc-600">
              ◌ {autoVorschlaege} automatisch
            </span>
          )}
          {backupVorschlaege > 0 && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-yellow-100 px-3 py-1 text-xs font-medium text-yellow-800">
              ⚠ {backupVorschlaege} ohne Zusage
            </span>
          )}
        </div>
      )}

      {geplanteSlots.length === 0 && alleEvents.length > 0 && (
        <p className="text-sm text-muted-foreground italic">
          Noch keine Planung gestartet. Klicke auf „Planung starten“, um den Scheduler zu starten.
        </p>
      )}

      <div className="space-y-4">
        {alleEvents.map(({ event }) => (
          <div key={event.id} className="rounded-xl border bg-card overflow-hidden">
            <div className="px-4 py-2.5 bg-muted/50 border-b flex items-center gap-3">
              <span className="text-sm font-medium text-muted-foreground w-24 shrink-0">
                {datumFormat.format(event.datum)}
              </span>
              <span className="font-semibold text-sm">{event.titel}</span>
            </div>

            <div className="divide-y">
              {event.slots.flatMap((slot) => {
                const zuteilungenFuerRolle = event.zuteilungen.filter(
                  (z) => z.rolleId === slot.rolleId,
                )
                const zeilenAnzahl = Math.max(slot.anzahl, zuteilungenFuerRolle.length)
                const qualifizierte = personen.filter((p) =>
                  p.qualifikationen.some((q) => q.rolleId === slot.rolleId),
                )

                return Array.from({ length: zeilenAnzahl }, (_, idx) => {
                  const z = zuteilungenFuerRolle[idx] ?? null
                  const label = zeilenAnzahl > 1 ? `${slot.rolle.name} #${idx + 1}` : slot.rolle.name
                  return (
                    <SlotZeile
                      key={`${slot.id}-${idx}`}
                      orgSlug={slug}
                      label={label}
                      rolleId={slot.rolleId}
                      eventId={event.id}
                      umfragerundId={umfragerundId}
                      zuteilung={z}
                      qualifiziertePersonen={qualifizierte}
                      antwortenFuerEvent={antworten.get(event.id) ?? new Map()}
                    />
                  )
                })
              })}
            </div>
          </div>
        ))}
      </div>

      {geplanteSlots.length > 0 && (
        <div className="space-y-3">
          <h2 className="font-medium text-sm text-muted-foreground uppercase tracking-wide">
            Dienstplan-Übersicht
          </h2>
          <div className="rounded-xl border bg-card overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/50">
                  <th className="px-4 py-2.5 text-left font-medium text-muted-foreground whitespace-nowrap w-36">
                    Person
                  </th>
                  {alleEvents.map(({ event }) => (
                    <th
                      key={event.id}
                      className="px-3 py-2.5 text-center font-medium text-muted-foreground whitespace-nowrap"
                    >
                      {datumFormat.format(event.datum)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y">
                {personen
                  .filter((p) =>
                    alleEvents.some(({ event }) =>
                      event.zuteilungen.some((z) => z.personId === p.id),
                    ),
                  )
                  .map((person) => (
                    <tr key={person.id} className="hover:bg-muted/30">
                      <td className="px-4 py-2.5 font-medium whitespace-nowrap">{person.name}</td>
                      {alleEvents.map(({ event }) => {
                        const z = event.zuteilungen.find((item) => item.personId === person.id)
                        const stil = z ? getRollenFarbStil(z.rolle.farbe) : null
                        return (
                          <td key={event.id} className="px-3 py-2.5 text-center">
                            {z && stil ? (
                              <span
                                className={cn(
                                  'inline-flex items-center rounded border px-2 py-0.5 text-xs font-semibold',
                                  stil.badgeClass,
                                  z.status === 'VORSCHLAG_BACKUP' && 'opacity-60',
                                )}
                              >
                                {z.rolle.name}
                              </span>
                            ) : (
                              <span className="text-muted-foreground/30">–</span>
                            )}
                          </td>
                        )
                      })}
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}

type ZuteilungRow = {
  id: string
  status: string
  person: { id: string; name: string }
}

const ANTWORT_RANG: Record<string, number> = { JA: 0, VIELLEICHT: 1 }
const ANTWORT_STIL: Record<string, { label: string; klasse: string }> = {
  JA: { label: 'Ja', klasse: 'bg-green-100 text-green-800' },
  VIELLEICHT: { label: '?', klasse: 'bg-yellow-100 text-yellow-800' },
}

async function SlotZeile(props: {
  orgSlug: string
  label: string
  rolleId: string
  eventId: string
  umfragerundId: string
  zuteilung: ZuteilungRow | null
  qualifiziertePersonen: { id: string; name: string }[]
  antwortenFuerEvent: Map<string, string>
}) {
  const {
    orgSlug,
    label,
    rolleId,
    eventId,
    umfragerundId,
    zuteilung,
    qualifiziertePersonen,
    antwortenFuerEvent,
  } = props

  const kandidaten = qualifiziertePersonen
    .map((p) => ({ person: p, antwort: antwortenFuerEvent.get(p.id) }))
    .filter(
      (k) =>
        (k.antwort === 'JA' || k.antwort === 'VIELLEICHT') &&
        k.person.id !== zuteilung?.person.id,
    )
    .sort(
      (a, b) =>
        ANTWORT_RANG[a.antwort!] - ANTWORT_RANG[b.antwort!] ||
        a.person.name.localeCompare(b.person.name),
    )

  const antwortDerZugeteilten = zuteilung
    ? antwortenFuerEvent.get(zuteilung.person.id)
    : undefined

  const statusInfo = zuteilung ? STATUS_INFO[zuteilung.status] : null
  const istBestaetigt =
    zuteilung?.status === 'BESTAETIGT' || zuteilung?.status === 'MANUELL_GEAENDERT'

  const bestaetigeThisAction = zuteilung
    ? async () => {
        'use server'
        await bestaetigeZuteilung(orgSlug, zuteilung.id, umfragerundId)
      }
    : null

  const loescheThisAction = zuteilung
    ? async () => {
        'use server'
        await loescheZuteilung(orgSlug, zuteilung.id, umfragerundId)
      }
    : null

  const setzePersonBound = setzePerson.bind(null, orgSlug, eventId, rolleId, umfragerundId)

  return (
    <div className="px-4 py-3 space-y-2">
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground w-28 shrink-0 truncate">
          {label}
        </span>

        <div className="flex items-center gap-2 flex-1 min-w-0">
          {zuteilung ? (
            <>
              <span className={cn('font-medium text-sm', istBestaetigt ? 'text-green-700' : '')}>
                {zuteilung.person.name}
              </span>
              {statusInfo && (
                <span
                  className={cn(
                    'inline-flex items-center rounded px-1.5 py-0.5 text-xs font-medium',
                    statusInfo.klasse,
                  )}
                >
                  {statusInfo.label}
                </span>
              )}
              {antwortDerZugeteilten && ANTWORT_STIL[antwortDerZugeteilten] && (
                <span
                  className={cn(
                    'inline-flex items-center rounded px-1.5 py-0.5 text-xs font-medium',
                    ANTWORT_STIL[antwortDerZugeteilten].klasse,
                  )}
                >
                  Umfrage: {ANTWORT_STIL[antwortDerZugeteilten].label}
                </span>
              )}
            </>
          ) : (
            <span className="text-sm text-muted-foreground/50 italic">Nicht besetzt</span>
          )}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {zuteilung && !istBestaetigt && bestaetigeThisAction && (
            <form action={bestaetigeThisAction}>
              <Button type="submit" variant="outline" size="sm">
                ✓ Bestätigen
              </Button>
            </form>
          )}
          {zuteilung && loescheThisAction && (
            <form action={loescheThisAction}>
              <Button
                type="submit"
                variant="ghost"
                size="sm"
                className="text-red-500 hover:text-red-700 hover:bg-red-50"
              >
                ✕
              </Button>
            </form>
          )}
          <form action={setzePersonBound} className="flex items-center gap-1">
            {zuteilung && <input type="hidden" name="ersetzeZuteilungId" value={zuteilung.id} />}
            <select
              name="personId"
              defaultValue={zuteilung?.person.id ?? ''}
              className="h-7 rounded-md border border-input bg-transparent px-2 text-xs focus:outline-none focus:ring-2 focus:ring-ring"
            >
              <option value="">Person wählen…</option>
              {qualifiziertePersonen.map((p) => {
                const antwort = antwortenFuerEvent.get(p.id)
                const marker =
                  antwort === 'JA'
                    ? ' ✓ hat zugesagt'
                    : antwort === 'VIELLEICHT'
                      ? ' ? vielleicht'
                      : antwort === 'NEIN'
                        ? ' ✕ abgesagt'
                        : ' – keine Antwort'
                return (
                  <option key={p.id} value={p.id}>
                    {p.name}
                    {marker}
                  </option>
                )
              })}
            </select>
            <Button type="submit" variant="outline" size="sm">
              Setzen
            </Button>
          </form>
        </div>
      </div>

      {kandidaten.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 pl-0 sm:pl-[7.75rem]">
          <span className="text-xs text-muted-foreground">Weitere Kandidaten:</span>
          {kandidaten.map(({ person, antwort }) => (
            <span
              key={person.id}
              className={cn(
                'inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-xs',
                ANTWORT_STIL[antwort!].klasse,
              )}
            >
              {person.name}
              <span className="opacity-70">{ANTWORT_STIL[antwort!].label}</span>
            </span>
          ))}
        </div>
      )}
    </div>
  )
}
