import Link from 'next/link'
import { notFound } from 'next/navigation'
import { headers } from 'next/headers'
import { db } from '@/lib/db/client'
import { requireOrgAdmin } from '@/lib/auth/org-context'
import {
  setUmfragestatus,
  deleteUmfragerunde,
  generiereLinks,
  aktualisiereUmfragerundEvents,
} from '@/lib/actions/umfragen'
import { sendeUmfrageEinladungen } from '@/lib/actions/email'
import { getRollenFarbStil } from '@/lib/rollen-farben'
import { EmailButton } from '@/components/admin/email-button'
import { ConfirmButton } from '@/components/admin/confirm-button'
import { UmfragrundEventsEditor } from '@/components/admin/umfragrund-events-editor'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { cn } from '@/lib/utils'
import { deFormat } from '@/lib/datum'

const STATUS_LABEL: Record<string, string> = {
  ENTWURF: 'Entwurf',
  OFFEN: 'Offen',
  GESCHLOSSEN: 'Geschlossen',
  ABGESCHLOSSEN: 'Abgeschlossen',
}
const STATUS_VARIANT: Record<string, 'default' | 'secondary' | 'outline'> = {
  ENTWURF: 'outline',
  OFFEN: 'default',
  GESCHLOSSEN: 'secondary',
  ABGESCHLOSSEN: 'secondary',
}
const ANTWORT_LABEL: Record<string, string> = { JA: 'Ja', NEIN: 'Nein', VIELLEICHT: '?' }
const ANTWORT_CLASS: Record<string, string> = {
  JA: 'bg-green-100 text-green-800',
  NEIN: 'bg-red-100 text-red-700',
  VIELLEICHT: 'bg-yellow-100 text-yellow-800',
}

const datumFormat = deFormat({ weekday: 'short', day: '2-digit', month: '2-digit' })
const datumLangFormat = deFormat({ day: '2-digit', month: '2-digit', year: 'numeric' })
const zeitFormat = deFormat({ hour: '2-digit', minute: '2-digit' })

export default async function UmfragrundDetailPage({
  params,
}: {
  params: Promise<{ slug: string; id: string }>
}) {
  const { slug, id } = await params
  const { organisation } = await requireOrgAdmin(slug)

  const runde = await db.umfragerunde.findFirst({
    where: { id, organisationId: organisation.id },
    include: {
      events: {
        include: {
          event: { include: { slots: { include: { rolle: true } } } },
        },
        orderBy: { event: { datum: 'asc' } },
      },
    },
  })

  if (!runde) notFound()

  const personen = await db.person.findMany({
    where: { organisationId: organisation.id, aktiv: true },
    orderBy: { name: 'asc' },
  })

  const jetzt = new Date()
  const alleTokens = await db.magicLinkToken.findMany({
    where: {
      personId: { in: personen.map((p) => p.id) },
      ablaufZeit: { gt: jetzt },
    },
    orderBy: { createdAt: 'desc' },
  })
  const tokenPerPerson = new Map<string, string>()
  for (const t of alleTokens) {
    if (!tokenPerPerson.has(t.personId)) tokenPerPerson.set(t.personId, t.token)
  }

  const eventIds = runde.events.map((ue) => ue.eventId)
  const verfuegbarkeiten = await db.verfuegbarkeit.findMany({
    where: { eventId: { in: eventIds } },
  })
  const antworten: Record<string, Record<string, string>> = {}
  for (const v of verfuegbarkeiten) {
    if (!antworten[v.eventId]) antworten[v.eventId] = {}
    antworten[v.eventId][v.personId] = v.status
  }

  const headersList = await headers()
  const host = headersList.get('host') ?? 'localhost:3000'
  const proto = host.includes('localhost') ? 'http' : 'https'
  const baseUrl = `${proto}://${host}`
  const hatLinks = tokenPerPerson.size > 0

  const zuordenbareEvents = await db.event.findMany({
    where: {
      organisationId: organisation.id,
      OR: [{ datum: { gte: jetzt } }, { id: { in: eventIds } }],
    },
    include: { slots: { include: { rolle: true } } },
    orderBy: { datum: 'asc' },
  })

  const inRunde = new Set(eventIds)
  const eventOptionen = zuordenbareEvents.map((e) => ({
    id: e.id,
    titel: e.titel,
    datumFormatiert: datumFormat.format(e.datum),
    zeitFormatiert: zeitFormat.format(e.datum),
    inRunde: inRunde.has(e.id),
    neuerAlsRunde: e.createdAt > runde.createdAt,
    slots: e.slots.map((s) => ({ rolleName: s.rolle.name, anzahl: s.anzahl })),
  }))

  return (
    <div className="p-6 space-y-8">
      <div>
        <Link href={`/admin/${slug}/umfragen`} className="text-sm text-muted-foreground hover:text-foreground">
          ← Zurück zu Umfragen
        </Link>
        <div className="flex items-start justify-between mt-2">
          <div>
            <h1 className="text-xl font-semibold">{runde.name}</h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              Deadline: {datumLangFormat.format(runde.deadlineAt)}
            </p>
          </div>
          <Badge variant={STATUS_VARIANT[runde.status]}>{STATUS_LABEL[runde.status]}</Badge>
        </div>
      </div>

      <div className="flex gap-2 flex-wrap">
        {runde.status === 'ENTWURF' && (
          <form
            action={async () => {
              'use server'
              await setUmfragestatus(slug, id, 'OFFEN')
            }}
          >
            <Button type="submit">Umfrage öffnen</Button>
          </form>
        )}
        {runde.status === 'OFFEN' && (
          <form
            action={async () => {
              'use server'
              await setUmfragestatus(slug, id, 'GESCHLOSSEN')
            }}
          >
            <Button type="submit" variant="outline">
              Umfrage schließen
            </Button>
          </form>
        )}
        {runde.status === 'GESCHLOSSEN' && (
          <form
            action={async () => {
              'use server'
              await setUmfragestatus(slug, id, 'ABGESCHLOSSEN')
            }}
          >
            <Button type="submit" variant="outline">
              Abschließen
            </Button>
          </form>
        )}

        <form
          className="ml-auto"
          action={async () => {
            'use server'
            await deleteUmfragerunde(slug, id)
          }}
        >
          <ConfirmButton
            variant="destructive"
            frage={`Umfragerunde „${runde.name}“ wirklich löschen?`}
            label="Runde löschen"
          />
        </form>
      </div>

      <div className="space-y-3">
        <div className="flex items-center gap-3 flex-wrap">
          <h2 className="font-medium">Umfrage-Links</h2>
          <div className="flex items-center gap-2 ml-auto flex-wrap">
            <form
              action={async () => {
                'use server'
                await generiereLinks(slug, id)
              }}
            >
              <Button type="submit" variant="outline" size="sm">
                {hatLinks ? 'Links aktualisieren' : 'Links generieren'}
              </Button>
            </form>
            {hatLinks && (
              <EmailButton
                action={sendeUmfrageEinladungen.bind(null, slug, id)}
                label="Einladen — Umfrage per Mail senden"
              />
            )}
          </div>
        </div>

        {personen.length === 0 ? (
          <p className="text-sm text-muted-foreground italic">
            Keine aktiven Personen gefunden.{' '}
            <Link href={`/admin/${slug}/personen`} className="underline">
              Personen verwalten →
            </Link>
          </p>
        ) : hatLinks ? (
          <div className="rounded-lg border bg-card divide-y text-sm">
            {personen.map((person) => {
              const token = tokenPerPerson.get(person.id)
              if (!token) return null
              const url = `${baseUrl}/umfrage/${id}/${token}`
              return (
                <div key={person.id} className="flex items-center gap-3 px-4 py-2.5">
                  <span className="w-32 shrink-0 font-medium">{person.name}</span>
                  <a
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-muted-foreground hover:text-foreground truncate font-mono text-xs"
                  >
                    {url}
                  </a>
                </div>
              )
            })}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground italic">
            Noch keine Links generiert. Klicke auf „Links generieren“.
          </p>
        )}
      </div>

      <div className="space-y-3">
        <h2 className="font-medium">Events in dieser Runde ({runde.events.length})</h2>
        <UmfragrundEventsEditor
          action={aktualisiereUmfragerundEvents.bind(null, slug, id)}
          events={eventOptionen}
        />

        {runde.events.length === 0 ? (
          <p className="text-sm text-muted-foreground italic">Keine Events zugeordnet.</p>
        ) : (
          <div className="rounded-lg border bg-card divide-y text-sm">
            {runde.events.map(({ event }) => (
              <div key={event.id} className="flex items-center gap-3 px-4 py-2.5">
                <span className="w-28 shrink-0 text-muted-foreground">
                  {datumFormat.format(event.datum)}
                </span>
                <span className="w-14 shrink-0 text-muted-foreground">
                  {zeitFormat.format(event.datum)}
                </span>
                <span className="font-medium">{event.titel}</span>
                <span className="ml-auto flex flex-wrap gap-1.5">
                  {event.slots.map((s) => {
                    const stil = getRollenFarbStil(s.rolle.farbe)
                    return (
                      <Badge key={s.id} variant="outline" className={cn('text-xs font-normal', stil.badgeClass)}>
                        {s.rolle.name} ×{s.anzahl}
                      </Badge>
                    )
                  })}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {runde.events.length > 0 && personen.length > 0 && (
        <div className="space-y-3">
          <h2 className="font-medium">Antworten</h2>
          <div className="rounded-lg border bg-card overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-36">Datum</TableHead>
                  <TableHead>Veranstaltung</TableHead>
                  {personen.map((p) => (
                    <TableHead key={p.id} className="text-center whitespace-nowrap">
                      {p.name.split(' ')[0]}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {runde.events.map(({ event }) => (
                  <TableRow key={event.id}>
                    <TableCell className="text-muted-foreground whitespace-nowrap">
                      {datumFormat.format(event.datum)}
                    </TableCell>
                    <TableCell>{event.titel}</TableCell>
                    {personen.map((person) => {
                      const status = antworten[event.id]?.[person.id]
                      return (
                        <TableCell key={person.id} className="text-center">
                          {status ? (
                            <span
                              className={cn(
                                'inline-flex items-center justify-center rounded px-1.5 py-0.5 text-xs font-medium',
                                ANTWORT_CLASS[status],
                              )}
                            >
                              {ANTWORT_LABEL[status]}
                            </span>
                          ) : (
                            <span className="text-muted-foreground/40">–</span>
                          )}
                        </TableCell>
                      )
                    })}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      )}
    </div>
  )
}
