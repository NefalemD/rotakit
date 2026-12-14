import { notFound } from 'next/navigation'
import { db } from '@/lib/db/client'
import { speichereVerfuegbarkeiten } from '@/lib/actions/umfragen'
import { UmfrageFormular } from '@/components/umfrage-formular'
import { deFormat } from '@/lib/datum'

const datumFormat = deFormat({
  weekday: 'long',
  day: '2-digit',
  month: 'long',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

const deadlineFormat = deFormat({
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
})

export default async function UmfragePage(props: {
  params: Promise<{ umfragerundId: string; token: string }>
}) {
  const { umfragerundId, token } = await props.params

  const magicToken = await db.magicLinkToken.findUnique({
    where: { token },
    include: { person: { include: { organisation: true } } },
  })

  if (!magicToken || magicToken.ablaufZeit < new Date()) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="max-w-sm w-full rounded-xl border bg-card p-8 text-center space-y-3">
          <p className="text-muted-foreground text-4xl">🔒</p>
          <h1 className="font-semibold">Link ungültig</h1>
          <p className="text-sm text-muted-foreground">
            Dieser Umfrage-Link ist abgelaufen oder ungültig. Bitte wende dich an deinen Admin.
          </p>
        </div>
      </div>
    )
  }

  const runde = await db.umfragerunde.findFirst({
    where: { id: umfragerundId, organisationId: magicToken.person.organisationId },
    include: {
      events: {
        include: { event: { include: { slots: true } } },
        orderBy: { event: { datum: 'asc' } },
      },
    },
  })

  if (!runde) notFound()

  const eventIds = runde.events.map((ue) => ue.eventId)
  const vorhandene = await db.verfuegbarkeit.findMany({
    where: { personId: magicToken.personId, eventId: { in: eventIds } },
  })
  const antwortMap: Record<string, 'JA' | 'NEIN' | 'VIELLEICHT'> = {}
  for (const v of vorhandene) {
    antwortMap[v.eventId] = v.status as 'JA' | 'NEIN' | 'VIELLEICHT'
  }

  const events = runde.events.map(({ event }) => ({
    id: event.id,
    titel: event.titel,
    datumFormatiert: datumFormat.format(event.datum),
    antwort: antwortMap[event.id],
  }))

  const isOffen = runde.status === 'OFFEN'
  const action = speichereVerfuegbarkeiten.bind(null, token, umfragerundId)

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-2xl mx-auto p-4 sm:p-8 space-y-6">
        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <p className="text-xs text-muted-foreground uppercase tracking-wide font-medium">
              {magicToken.person.organisation.name} · Dienstplanung
            </p>
            <a
              href={`/dienste/${token}`}
              className="text-xs text-muted-foreground hover:text-foreground underline underline-offset-2"
            >
              Meine Dienste →
            </a>
          </div>
          <h1 className="text-2xl font-bold">{runde.name}</h1>
          <p className="text-sm text-muted-foreground">
            {events.length} {events.length === 1 ? 'Termin' : 'Termine'} ·{' '}
            {isOffen ? (
              <span className="text-green-700 font-medium">Umfrage offen</span>
            ) : (
              <span>Umfrage geschlossen</span>
            )}
          </p>
        </div>

        <UmfrageFormular
          action={action}
          events={events}
          personName={magicToken.person.name}
          deadline={deadlineFormat.format(runde.deadlineAt)}
          isOffen={isOffen}
        />
      </div>
    </div>
  )
}
