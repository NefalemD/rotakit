import { notFound } from 'next/navigation'
import { db } from '@/lib/db/client'
import { getRollenFarbStil } from '@/lib/rollen-farben'
import {
  deFormat,
  berlinMonatSchluessel,
  berlinTagNummer,
  berlinMonatNummer,
} from '@/lib/datum'

const monatFormat = deFormat({ month: 'long', year: 'numeric' })
const wochentag = deFormat({ weekday: 'short' })
const zeitFormat = deFormat({ hour: '2-digit', minute: '2-digit' })

export default async function TeamUebersichtPage(props: {
  params: Promise<{ shareToken: string }>
}) {
  const { shareToken } = await props.params

  const teamLink = await db.teamLink.findUnique({
    where: { token: shareToken },
    include: { organisation: true },
  })
  if (!teamLink) notFound()

  const jetzt = new Date()

  const events = await db.event.findMany({
    where: {
      organisationId: teamLink.organisationId,
      datum: { gte: jetzt },
      zuteilungen: {
        some: { status: { in: ['BESTAETIGT', 'MANUELL_GEAENDERT', 'VORSCHLAG_AUTO'] } },
      },
    },
    include: {
      zuteilungen: {
        where: { status: { in: ['BESTAETIGT', 'MANUELL_GEAENDERT', 'VORSCHLAG_AUTO'] } },
        include: { person: true, rolle: true },
        orderBy: { rolle: { sortierung: 'asc' } },
      },
    },
    orderBy: { datum: 'asc' },
  })

  const nachMonat = new Map<string, typeof events>()
  for (const event of events) {
    const key = berlinMonatSchluessel(event.datum)
    if (!nachMonat.has(key)) nachMonat.set(key, [])
    nachMonat.get(key)!.push(event)
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-2xl mx-auto p-4 sm:p-8 space-y-8">
        <div className="space-y-1">
          <p className="text-xs text-muted-foreground uppercase tracking-wide font-medium">
            {teamLink.organisation.name}
          </p>
          <h1 className="text-2xl font-bold">Dienstplan</h1>
          <p className="text-sm text-muted-foreground">Alle kommenden Dienste im Überblick</p>
        </div>

        {nachMonat.size === 0 ? (
          <div className="rounded-xl border bg-card px-6 py-12 text-center text-muted-foreground space-y-2">
            <p className="text-3xl">📅</p>
            <p className="text-sm">Noch keine Dienste geplant.</p>
          </div>
        ) : (
          <div className="space-y-8">
            {[...nachMonat.entries()].map(([key, monatsEvents]) => (
              <div key={key} className="space-y-2">
                <h2 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                  {monatFormat.format(monatsEvents[0].datum)}
                </h2>
                <div className="space-y-2">
                  {monatsEvents.map((event) => {
                    const istVorschlag = event.zuteilungen.every(
                      (z) => z.status === 'VORSCHLAG_AUTO',
                    )
                    return (
                      <div
                        key={event.id}
                        className="rounded-xl border bg-card px-4 py-3 flex items-center gap-4"
                      >
                        <div className="text-center w-12 shrink-0">
                          <p className="text-xs text-muted-foreground">
                            {wochentag.format(event.datum)}
                          </p>
                          <p className="text-lg font-bold leading-tight">
                            {berlinTagNummer(event.datum)}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {String(berlinMonatNummer(event.datum)).padStart(2, '0')}.
                          </p>
                        </div>

                        <div className="w-px h-10 bg-border shrink-0" />

                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-sm">{event.titel}</p>
                          <p className="text-xs text-muted-foreground">
                            {zeitFormat.format(event.datum)} Uhr
                            {istVorschlag && (
                              <span className="ml-2 text-amber-600">(vorläufig)</span>
                            )}
                          </p>
                        </div>

                        <div className="flex flex-col gap-1 items-end shrink-0">
                          {event.zuteilungen.length === 0 ? (
                            <span className="text-xs text-muted-foreground italic">–</span>
                          ) : (
                            event.zuteilungen.map((z) => {
                              const stil = getRollenFarbStil(z.rolle.farbe)
                              return (
                                <span
                                  key={z.id}
                                  className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium ${stil.badgeClass}`}
                                >
                                  <span className="opacity-75">{z.rolle.name}:</span>
                                  {z.person.name.split(' ')[0]}
                                </span>
                              )
                            })
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        <p className="text-xs text-muted-foreground text-center pb-4">
          {teamLink.organisation.name} · erstellt mit RotaKit
        </p>
      </div>
    </div>
  )
}
