import Link from 'next/link'
import { redirect } from 'next/navigation'
import { connection } from 'next/server'
import { requireAdminUser } from '@/lib/auth/org-context'

export default async function AdminIndexPage() {
  await connection()
  const adminUser = await requireAdminUser('/admin')

  if (adminUser.mitgliedschaften.length === 0) {
    redirect('/start')
  }

  if (adminUser.mitgliedschaften.length === 1) {
    redirect(`/admin/${adminUser.mitgliedschaften[0].organisation.slug}`)
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-1">
          <p className="text-xs text-muted-foreground uppercase tracking-wide font-medium">
            RotaKit
          </p>
          <h1 className="text-2xl font-bold">Team auswählen</h1>
        </div>
        <div className="rounded-xl border bg-card divide-y">
          {adminUser.mitgliedschaften.map((m) => (
            <Link
              key={m.organisation.id}
              href={`/admin/${m.organisation.slug}`}
              className="flex items-center justify-between p-4 hover:bg-muted/50 transition-colors"
            >
              <div>
                <p className="font-medium">{m.organisation.name}</p>
                <p className="text-xs text-muted-foreground">/{m.organisation.slug}</p>
              </div>
              <span className="text-xs text-muted-foreground">Öffnen →</span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}
