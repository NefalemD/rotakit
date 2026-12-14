import Link from 'next/link'
import { headers } from 'next/headers'
import { db } from '@/lib/db/client'
import { requireOrgAdmin } from '@/lib/auth/org-context'
import { generiereTeamLink, widerrufeTeamLink } from '@/lib/actions/team-link'
import { TeamLinkPanel } from '@/components/admin/team-link-panel'
import { buttonVariants } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { deFormat } from '@/lib/datum'

const STATUS_LABEL: Record<string, string> = {
  ENTWURF: 'Entwurf',
  OFFEN: 'Offen',
  GESCHLOSSEN: 'Geschlossen',
  ABGESCHLOSSEN: 'Abgeschlossen',
}

const datumFormat = deFormat({ day: '2-digit', month: '2-digit', year: 'numeric' })

export default async function PlanungPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const { organisation } = await requireOrgAdmin(slug)

  const [runden, teamLink, headersList] = await Promise.all([
    db.umfragerunde.findMany({
      where: {
        organisationId: organisation.id,
        status: { in: ['OFFEN', 'GESCHLOSSEN', 'ABGESCHLOSSEN'] },
      },
      include: {
        _count: { select: { events: true } },
        events: {
          include: { event: { include: { zuteilungen: true } } },
        },
      },
      orderBy: { createdAt: 'desc' },
    }),
    db.teamLink.findUnique({ where: { organisationId: organisation.id } }),
    headers(),
  ])

  const host = headersList.get('host') ?? 'localhost:3000'
  const proto = host.includes('localhost') ? 'http' : 'https'
  const teamUrl = teamLink ? `${proto}://${host}/team/${teamLink.token}` : null

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-xl font-semibold">Planung</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Automatische Zuteilung auf Basis der Umfrage-Antworten.
        </p>
      </div>

      {runden.length === 0 ? (
        <div className="rounded-lg border border-dashed p-12 text-center text-muted-foreground">
          <p className="text-sm">Keine Umfragerunden verfügbar.</p>
          <p className="text-xs mt-1">
            Bitte zuerst eine Umfrage öffnen und Antworten sammeln.
          </p>
          <Link
            href={`/admin/${slug}/umfragen`}
            className="mt-4 inline-flex text-sm underline hover:text-foreground"
          >
            Zu den Umfragen →
          </Link>
        </div>
      ) : (
        <div className="rounded-lg border bg-card overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Umfragerunde</TableHead>
                <TableHead>Deadline</TableHead>
                <TableHead>Events</TableHead>
                <TableHead>Geplant</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Aktion</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {runden.map((runde) => {
                const totalEvents = runde.events.length
                const geplanteEvents = runde.events.filter(
                  ({ event }) => event.zuteilungen.length > 0,
                ).length

                return (
                  <TableRow key={runde.id}>
                    <TableCell className="font-medium">{runde.name}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {datumFormat.format(runde.deadlineAt)}
                    </TableCell>
                    <TableCell className="text-muted-foreground">{totalEvents}</TableCell>
                    <TableCell>
                      <span
                        className={
                          geplanteEvents === totalEvents && totalEvents > 0
                            ? 'text-green-700 font-medium'
                            : 'text-muted-foreground'
                        }
                      >
                        {geplanteEvents}/{totalEvents}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Badge variant={runde.status === 'OFFEN' ? 'default' : 'secondary'}>
                        {STATUS_LABEL[runde.status]}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Link
                        href={`/admin/${slug}/planung/${runde.id}`}
                        className={buttonVariants({ variant: 'ghost', size: 'sm' })}
                      >
                        {geplanteEvents > 0 ? 'Planung anzeigen' : 'Planung starten'}
                      </Link>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      )}

      <TeamLinkPanel
        teamUrl={teamUrl}
        generiereAction={generiereTeamLink.bind(null, slug)}
        widerrufeAction={widerrufeTeamLink.bind(null, slug)}
      />
    </div>
  )
}
