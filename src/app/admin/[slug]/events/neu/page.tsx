import Link from 'next/link'
import { db } from '@/lib/db/client'
import { requireOrgAdmin } from '@/lib/auth/org-context'
import { createEvent } from '@/lib/actions/events'
import { EventForm } from '@/components/admin/event-form'

export default async function NeuesEventPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const { organisation } = await requireOrgAdmin(slug)

  const rollen = await db.rolle.findMany({
    where: { organisationId: organisation.id, aktiv: true },
    orderBy: [{ sortierung: 'asc' }, { name: 'asc' }],
    select: { id: true, name: true, standardAnzahl: true },
  })

  const defaultSlots: Record<string, number> = {}
  for (const r of rollen) defaultSlots[r.id] = r.standardAnzahl

  return (
    <div className="p-6 space-y-6">
      <div>
        <Link href={`/admin/${slug}/events`} className="text-sm text-muted-foreground hover:text-foreground">
          ← Zurück zu Events
        </Link>
        <h1 className="text-xl font-semibold mt-2">Neues Event</h1>
      </div>
      <EventForm
        action={createEvent.bind(null, slug)}
        rollen={rollen}
        mode="create"
        defaultValues={{
          titel: organisation.standardEventTitel,
          zeit: organisation.standardUhrzeit,
          vorlaufMinuten: organisation.standardVorlaufMinuten,
          slots: defaultSlots,
        }}
      />
    </div>
  )
}
