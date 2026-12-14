import Link from 'next/link'
import { db } from '@/lib/db/client'
import { requireOrgAdmin } from '@/lib/auth/org-context'
import { createUmfragerunde } from '@/lib/actions/umfragen'
import { UmfragrundForm } from '@/components/admin/umfragrund-form'
import { deFormat } from '@/lib/datum'

const datumFormat = deFormat({
  weekday: 'short',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

export default async function NeueUmfragerundePage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const { organisation } = await requireOrgAdmin(slug)

  const events = await db.event.findMany({
    where: { organisationId: organisation.id, datum: { gte: new Date() } },
    orderBy: { datum: 'asc' },
  })

  const eventOptionen = events.map((e) => ({
    id: e.id,
    titel: e.titel,
    datumFormatiert: datumFormat.format(e.datum),
  }))

  return (
    <div className="p-6 space-y-6">
      <div>
        <Link href={`/admin/${slug}/umfragen`} className="text-sm text-muted-foreground hover:text-foreground">
          ← Zurück zu Umfragen
        </Link>
        <h1 className="text-xl font-semibold mt-2">Neue Umfragerunde</h1>
      </div>
      <UmfragrundForm action={createUmfragerunde.bind(null, slug)} events={eventOptionen} />
    </div>
  )
}
