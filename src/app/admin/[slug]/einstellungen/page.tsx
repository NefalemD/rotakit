import { db } from '@/lib/db/client'
import { requireOrgAdmin } from '@/lib/auth/org-context'
import {
  updateOrganisationEinstellungen,
  einladeAdmin,
  entferneAdmin,
} from '@/lib/actions/einstellungen'
import {
  OrgEinstellungenForm,
  AdminEinladenForm,
} from '@/components/admin/einstellungen-forms'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { deFormat } from '@/lib/datum'

export default async function EinstellungenPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const { organisation, mitgliedschaft } = await requireOrgAdmin(slug)

  const admins = await db.adminMitgliedschaft.findMany({
    where: { organisationId: organisation.id },
    include: { adminUser: true },
    orderBy: { createdAt: 'asc' },
  })

  const datumFormat = deFormat({ day: '2-digit', month: '2-digit', year: 'numeric' })

  return (
    <div className="p-6 md:p-8 max-w-3xl space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Einstellungen</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Team-Standardwerte, Absender-Antwortadresse und Admin-Zugänge.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline">Plan: {organisation.plan}</Badge>
          {organisation.trialBis && organisation.plan === 'TRIAL' && (
            <span className="text-xs text-muted-foreground">
              Testphase bis {datumFormat.format(organisation.trialBis)}
            </span>
          )}
        </div>
      </div>

      <section className="rounded-xl border bg-card p-6 space-y-4">
        <h2 className="text-base font-semibold">Team & Standardwerte</h2>
        <OrgEinstellungenForm
          action={updateOrganisationEinstellungen.bind(null, slug)}
          defaultValues={{
            name: organisation.name,
            standardEventTitel: organisation.standardEventTitel,
            standardUhrzeit: organisation.standardUhrzeit,
            standardVorlaufMinuten: organisation.standardVorlaufMinuten,
            replyToEmail: organisation.replyToEmail ?? '',
          }}
        />
      </section>

      <section className="rounded-xl border bg-card p-6 space-y-5">
        <div>
          <h2 className="text-base font-semibold">Admins ({admins.length})</h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Alle Admins erhalten passwortlosen Zugang per Magic-Link.
          </p>
        </div>

        <div className="divide-y rounded-lg border">
          {admins.map((a) => (
            <div key={a.id} className="flex items-center justify-between gap-3 p-3 text-sm">
              <div>
                <p className="font-medium">{a.adminUser.name || a.adminUser.email}</p>
                <p className="text-xs text-muted-foreground">
                  {a.adminUser.email} · {a.rolle}
                </p>
              </div>
              {admins.length > 1 && a.id !== mitgliedschaft.id && (
                <form action={entferneAdmin.bind(null, slug, a.id)}>
                  <Button type="submit" variant="ghost" size="sm" className="text-red-600">
                    Entfernen
                  </Button>
                </form>
              )}
            </div>
          ))}
        </div>

        <AdminEinladenForm action={einladeAdmin.bind(null, slug)} />
      </section>
    </div>
  )
}
