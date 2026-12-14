import Link from 'next/link'
import { notFound } from 'next/navigation'
import { db } from '@/lib/db/client'
import { requireOrgAdmin } from '@/lib/auth/org-context'
import { updatePerson } from '@/lib/actions/personen'
import { PersonForm } from '@/components/admin/person-form'

export default async function EditPersonPage({
  params,
}: {
  params: Promise<{ slug: string; id: string }>
}) {
  const { slug, id } = await params
  const { organisation } = await requireOrgAdmin(slug)

  const [person, rollen] = await Promise.all([
    db.person.findFirst({
      where: { id, organisationId: organisation.id },
      include: { qualifikationen: true },
    }),
    db.rolle.findMany({
      where: { organisationId: organisation.id, aktiv: true },
      orderBy: [{ sortierung: 'asc' }, { name: 'asc' }],
      select: { id: true, name: true },
    }),
  ])

  if (!person) notFound()

  const action = updatePerson.bind(null, slug, person.id)

  return (
    <div className="p-6 space-y-6">
      <div>
        <Link href={`/admin/${slug}/personen`} className="text-sm text-muted-foreground hover:text-foreground">
          ← Zurück zu Personen
        </Link>
        <h1 className="text-xl font-semibold mt-2">{person.name} bearbeiten</h1>
      </div>
      <PersonForm
        action={action}
        rollen={rollen}
        defaultValues={{
          name: person.name,
          email: person.email,
          praeferenzRolleId: person.praeferenzRolleId,
          qualifikationen: person.qualifikationen.map((q) => q.rolleId),
        }}
      />
    </div>
  )
}
