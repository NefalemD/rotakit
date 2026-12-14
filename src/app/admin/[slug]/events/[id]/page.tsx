import Link from 'next/link'
import { notFound } from 'next/navigation'
import { db } from '@/lib/db/client'
import { requireOrgAdmin } from '@/lib/auth/org-context'
import { updateEvent } from '@/lib/actions/events'
import { berlinDatumSchluessel, berlinZeitSchluessel } from '@/lib/datum'
import { EventForm } from '@/components/admin/event-form'

export default async function EditEventPage({
  params,
}: {
  params: Promise<{ slug: string; id: string }>
}) {
  const { slug, id } = await params
  const { organisation } = await requireOrgAdmin(slug)

  const [event, rollen] = await Promise.all([
    db.event.findFirst({
      where: { id, organisationId: organisation.id },
      include: { slots: true },
    }),
    db.rolle.findMany({
      where: { organisationId: organisation.id, aktiv: true },
      orderBy: [{ sortierung: 'asc' }, { name: 'asc' }],
      select: { id: true, name: true, standardAnzahl: true },
    }),
  ])

  if (!event) notFound()

  const action = updateEvent.bind(null, slug, event.id)
  const datum = berlinDatumSchluessel(event.datum)
  const zeit = berlinZeitSchluessel(event.datum)

  const slotsMap: Record<string, number> = {}
  for (const r of rollen) slotsMap[r.id] = 0
  for (const s of event.slots) slotsMap[s.rolleId] = s.anzahl

  return (
    <div className="p-6 space-y-6">
      <div>
        <Link href={`/admin/${slug}/events`} className="text-sm text-muted-foreground hover:text-foreground">
          ← Zurück zu Events
        </Link>
        <h1 className="text-xl font-semibold mt-2">{event.titel} bearbeiten</h1>
      </div>
      <EventForm
        action={action}
        rollen={rollen}
        mode="edit"
        defaultValues={{
          titel: event.titel,
          datum,
          zeit,
          vorlaufMinuten: event.vorlaufMinuten,
          slots: slotsMap,
        }}
      />
    </div>
  )
}
