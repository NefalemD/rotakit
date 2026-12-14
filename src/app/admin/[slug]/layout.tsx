import { connection } from 'next/server'
import { AdminSidebar } from '@/components/admin/sidebar'
import { requireOrgAdmin } from '@/lib/auth/org-context'

export default async function OrgAdminLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ slug: string }>
}) {
  await connection()
  const { slug } = await params
  const { organisation, alleOrganisationen } = await requireOrgAdmin(slug)

  return (
    <div className="flex h-screen flex-col overflow-hidden md:flex-row">
      <AdminSidebar
        orgSlug={organisation.slug}
        orgName={organisation.name}
        hatMehrereOrgs={alleOrganisationen.length > 1}
      />
      <main className="flex min-w-0 flex-1 flex-col overflow-y-auto bg-muted/40">
        {children}
      </main>
    </div>
  )
}
