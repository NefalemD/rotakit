import Link from 'next/link'
import { db } from '@/lib/db/client'
import { requireOrgAdmin } from '@/lib/auth/org-context'
import { toggleAktiv } from '@/lib/actions/personen'
import { getRollenFarbStil } from '@/lib/rollen-farben'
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

export default async function PersonenPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const { organisation } = await requireOrgAdmin(slug)

  const personen = await db.person.findMany({
    where: { organisationId: organisation.id },
    include: {
      qualifikationen: { include: { rolle: true } },
      praeferenzRolle: true,
    },
    orderBy: { name: 'asc' },
  })

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Personen</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {personen.filter((p) => p.aktiv).length} aktive Teammitglieder
          </p>
        </div>
        <Link href={`/admin/${slug}/personen/neu`} className={buttonVariants()}>
          + Neue Person
        </Link>
      </div>

      {personen.length === 0 ? (
        <div className="rounded-lg border border-dashed p-12 text-center text-muted-foreground">
          <p className="text-sm">Noch keine Personen angelegt.</p>
          <Link
            href={`/admin/${slug}/personen/neu`}
            className={cn(buttonVariants({ variant: 'outline' }), 'mt-4 inline-flex')}
          >
            Erste Person anlegen
          </Link>
        </div>
      ) : (
        <div className="rounded-lg border bg-card overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>E-Mail</TableHead>
                <TableHead>Rollen</TableHead>
                <TableHead>Präferenz</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Aktionen</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {personen.map((person) => (
                <TableRow key={person.id} className={!person.aktiv ? 'opacity-50' : ''}>
                  <TableCell className="font-medium">{person.name}</TableCell>
                  <TableCell className="text-muted-foreground">{person.email}</TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1.5">
                      {person.qualifikationen.map((q) => {
                        const stil = getRollenFarbStil(q.rolle.farbe)
                        return (
                          <Badge key={q.rolleId} variant="outline" className={stil.badgeClass}>
                            {q.rolle.name}
                          </Badge>
                        )
                      })}
                    </div>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {person.praeferenzRolle?.name ?? '–'}
                  </TableCell>
                  <TableCell>
                    <Badge variant={person.aktiv ? 'default' : 'outline'}>
                      {person.aktiv ? 'Aktiv' : 'Inaktiv'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Link
                        href={`/admin/${slug}/personen/${person.id}`}
                        className={buttonVariants({ variant: 'ghost', size: 'sm' })}
                      >
                        Bearbeiten
                      </Link>
                      <form
                        action={async () => {
                          'use server'
                          await toggleAktiv(slug, person.id, person.aktiv)
                        }}
                      >
                        <Button type="submit" variant="ghost" size="sm">
                          {person.aktiv ? 'Deaktivieren' : 'Wiederherstellen'}
                        </Button>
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
