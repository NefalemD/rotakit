import Link from 'next/link'
import { db } from '@/lib/db/client'
import { requireOrgAdmin } from '@/lib/auth/org-context'
import { createPerson } from '@/lib/actions/personen'
import { PersonForm } from '@/components/admin/person-form'

export default async function NeuePersonPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const { organisation } = await requireOrgAdmin(slug)

  const rollen = await db.rolle.findMany({
    where: { organisationId: organisation.id, aktiv: true },
    orderBy: [{ sortierung: 'asc' }, { name: 'asc' }],
    select: { id: true, name: true },
  })

  return (
    <div className="p-6 space-y-6">
      <div>
        <Link href={`/admin/${slug}/personen`} className="text-sm text-muted-foreground hover:text-foreground">
          ← Zurück zu Personen
        </Link>
        <h1 className="text-xl font-semibold mt-2">Neue Person anlegen</h1>
      </div>
      <PersonForm action={createPerson.bind(null, slug)} rollen={rollen} />
    </div>
  )
}
