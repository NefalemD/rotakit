import Link from 'next/link'
import { db } from '@/lib/db/client'
import { requireOrgAdmin } from '@/lib/auth/org-context'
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
import { cn } from '@/lib/utils'
import { deFormat } from '@/lib/datum'
import { deleteUmfragerundeAusListe } from '@/lib/actions/umfragen'
import { ConfirmButton } from '@/components/admin/confirm-button'

const STATUS_LABEL: Record<string, string> = {
  ENTWURF: 'Entwurf',
  OFFEN: 'Offen',
  GESCHLOSSEN: 'Geschlossen',
  ABGESCHLOSSEN: 'Abgeschlossen',
}

const STATUS_VARIANT: Record<string, 'default' | 'secondary' | 'outline' | 'destructive'> = {
  ENTWURF: 'outline',
  OFFEN: 'default',
  GESCHLOSSEN: 'secondary',
  ABGESCHLOSSEN: 'secondary',
}

const datumFormat = deFormat({ day: '2-digit', month: '2-digit', year: 'numeric' })

export default async function UmfragenPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const { organisation } = await requireOrgAdmin(slug)

  const runden = await db.umfragerunde.findMany({
    where: { organisationId: organisation.id },
    include: { _count: { select: { events: true } } },
    orderBy: { createdAt: 'desc' },
  })

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Umfragen</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {runden.filter((r) => r.status === 'OFFEN').length === 0
              ? 'Keine aktive Umfrage'
              : `${runden.filter((r) => r.status === 'OFFEN').length} aktive Umfrage`}
          </p>
        </div>
        <Link href={`/admin/${slug}/umfragen/neu`} className={buttonVariants()}>
          + Neue Umfragerunde
        </Link>
      </div>

      {runden.length === 0 ? (
        <div className="rounded-lg border border-dashed p-12 text-center text-muted-foreground">
          <p className="text-sm">Noch keine Umfragerunden angelegt.</p>
          <Link
            href={`/admin/${slug}/umfragen/neu`}
            className={cn(buttonVariants({ variant: 'outline' }), 'mt-4 inline-flex')}
          >
            Erste Runde anlegen
          </Link>
        </div>
      ) : (
        <div className="rounded-lg border bg-card overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Deadline</TableHead>
                <TableHead>Events</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Aktionen</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {runden.map((runde) => (
                <TableRow key={runde.id}>
                  <TableCell className="font-medium">{runde.name}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {datumFormat.format(runde.deadlineAt)}
                  </TableCell>
                  <TableCell className="text-muted-foreground">{runde._count.events}</TableCell>
                  <TableCell>
                    <Badge variant={STATUS_VARIANT[runde.status]}>
                      {STATUS_LABEL[runde.status]}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Link
                        href={`/admin/${slug}/umfragen/${runde.id}`}
                        className={buttonVariants({ variant: 'ghost', size: 'sm' })}
                      >
                        Verwalten
                      </Link>
                      <form
                        action={async () => {
                          'use server'
                          await deleteUmfragerundeAusListe(slug, runde.id)
                        }}
                      >
                        <ConfirmButton
                          variant="ghost"
                          size="sm"
                          frage={`Umfragerunde „${runde.name}“ wirklich löschen?\n\nDie Runde und die Zuordnung ihrer ${runde._count.events} Events werden entfernt. Events, abgegebene Antworten und bereits geplante Dienste bleiben erhalten.`}
                          label="Löschen"
                        />
                      </form>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  )
}
