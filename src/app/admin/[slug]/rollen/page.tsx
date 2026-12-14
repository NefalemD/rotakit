import { db } from '@/lib/db/client'
import { requireOrgAdmin } from '@/lib/auth/org-context'
import { createRolle, toggleRolleAktiv } from '@/lib/actions/rollen'
import { getRollenFarbStil } from '@/lib/rollen-farben'
import { RollenCreateForm } from '@/components/admin/rollen-create-form'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'

export default async function RollenPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const { organisation } = await requireOrgAdmin(slug)

  const rollen = await db.rolle.findMany({
    where: { organisationId: organisation.id },
    orderBy: [{ aktiv: 'desc' }, { sortierung: 'asc' }, { name: 'asc' }],
    include: {
      _count: { select: { qualifikationen: true, zuteilungen: true } },
    },
  })

  return (
    <div className="p-6 md:p-8 max-w-4xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Rollen</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Definiere die Aufgaben und Positionen für euer Team (z. B. Ton, Beamer, Ordner, Kaffee).
        </p>
      </div>

      <div className="rounded-xl border bg-card divide-y">
        {rollen.length === 0 ? (
          <p className="p-6 text-sm text-muted-foreground">Noch keine Rollen angelegt.</p>
        ) : (
          rollen.map((r) => {
            const stil = getRollenFarbStil(r.farbe)
            return (
              <div key={r.id} className="flex flex-wrap items-center justify-between gap-4 p-4">
                <div className="flex items-center gap-3">
                  <Badge variant="outline" className={stil.badgeClass}>
                    {r.name}
                  </Badge>
                  <span className="text-xs text-muted-foreground">
                    Standard: {r.standardAnzahl}× pro Event · {r._count.qualifikationen} qualifiziert
                  </span>
                  {!r.aktiv && (
                    <Badge variant="secondary" className="text-xs">
                      Archiviert
                    </Badge>
                  )}
                </div>

                <form action={toggleRolleAktiv.bind(null, slug, r.id, r.aktiv)}>
                  <Button type="submit" variant="ghost" size="sm">
                    {r.aktiv ? 'Archivieren' : 'Reaktivieren'}
                  </Button>
                </form>
              </div>
            )
          })
        )}
      </div>

      <div className="rounded-xl border bg-card p-6 space-y-4">
        <h2 className="text-base font-semibold">Neue Rolle hinzufügen</h2>
        <RollenCreateForm action={createRolle.bind(null, slug)} />
      </div>
    </div>
  )
}
