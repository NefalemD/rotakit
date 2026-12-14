import Link from 'next/link'
import { db } from '@/lib/db/client'
import { requireOrgAdmin } from '@/lib/auth/org-context'
import { deleteEvent, generiereQuartalstermine } from '@/lib/actions/events'
import { getRollenFarbStil } from '@/lib/rollen-farben'
import { QuartalsButton } from '@/components/admin/quartal-button'
import { Button, buttonVariants } from '@/components/ui/button'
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

const datumFormat = deFormat({
  weekday: 'short',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
})
const zeitFormat = deFormat({
  hour: '2-digit',
  minute: '2-digit',
})

export default async function EventsPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const { organisation } = await requireOrgAdmin(slug)

  const events = await db.event.findMany({
    where: { organisationId: organisation.id },
    include: { slots: { include: { rolle: true } } },
    orderBy: { datum: 'asc' },
  })

  const jetzt = new Date()
  const kommende = events.filter((e) => e.datum >= jetzt).length

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">Events</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {kommende} kommende {kommende === 1 ? 'Veranstaltung' : 'Veranstaltungen'}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <QuartalsButton
            action={generiereQuartalstermine.bind(null, slug)}
            standardTitel={organisation.standardEventTitel}
            standardUhrzeit={organisation.standardUhrzeit}
            standardVorlaufMinuten={organisation.standardVorlaufMinuten}
          />
          <Link href={`/admin/${slug}/events/neu`} className={buttonVariants()}>
            + Neues Event
          </Link>
        </div>
      </div>

      <div className="rounded-lg border border-dashed bg-card px-4 py-3 text-sm text-muted-foreground">
        <p>
          <strong className="font-medium text-foreground">Events sind die Termine</strong>, für
          die euer Team gebraucht wird.
        </p>
        <p className="mt-1.5">
          Events anlegen → in eine{' '}
          <Link href={`/admin/${slug}/umfragen`} className="underline underline-offset-2">
            Umfrage
          </Link>{' '}
          packen → Team trägt Verfügbarkeit ein →{' '}
          <Link href={`/admin/${slug}/planung`} className="underline underline-offset-2">
            Planung
          </Link>{' '}
          verteilt die Dienste.
        </p>
      </div>

      {events.length === 0 ? (
        <div className="rounded-lg border border-dashed p-12 text-center text-muted-foreground">
          <p className="text-sm">Noch keine Events angelegt.</p>
          <Link
            href={`/admin/${slug}/events/neu`}
            className={cn(buttonVariants({ variant: 'outline' }), 'mt-4 inline-flex')}
          >
            Erstes Event anlegen
          </Link>
        </div>
      ) : (
        <div className="rounded-lg border bg-card overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Datum</TableHead>
                <TableHead>Beginn</TableHead>
                <TableHead>Titel</TableHead>
                <TableHead>Bedarf</TableHead>
                <TableHead className="text-right">Aktionen</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {events.map((event) => {
                const vergangen = event.datum < jetzt
                return (
                  <TableRow key={event.id} className={vergangen ? 'opacity-50' : ''}>
                    <TableCell className="font-medium whitespace-nowrap">
                      {datumFormat.format(event.datum)}
                    </TableCell>
                    <TableCell className="text-muted-foreground whitespace-nowrap">
                      {zeitFormat.format(event.datum)}
                      <span
                        className="block text-xs text-muted-foreground/75"
                        title="Nur im Kalender-Export (.ics) beginnt der Termin entsprechend früher."
                      >
                        Kalender {event.vorlaufMinuten} Min. früher
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className="flex items-center gap-2">
                        {event.titel}
                        {event.serieId && (
                          <Badge variant="outline" className="text-xs font-normal">
                            Serie
                          </Badge>
                        )}
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1.5">
                        {event.slots.map((s) => {
                          const stil = getRollenFarbStil(s.rolle.farbe)
                          return (
                            <Badge key={s.id} variant="outline" className={stil.badgeClass}>
                              {s.rolle.name} ×{s.anzahl}
                            </Badge>
                          )
                        })}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Link
                          href={`/admin/${slug}/events/${event.id}`}
                          className={buttonVariants({ variant: 'ghost', size: 'sm' })}
                        >
                          Bearbeiten
                        </Link>
                        <form
                          action={async () => {
                            'use server'
                            await deleteEvent(slug, event.id)
                          }}
                        >
                          <Button type="submit" variant="ghost" size="sm">
                            Löschen
                          </Button>
                        </form>
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  )
}
