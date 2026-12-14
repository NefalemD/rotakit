import { headers } from 'next/headers'
import { db } from '@/lib/db/client'
import { getRollenFarbStil } from '@/lib/rollen-farben'
import { deFormat, berlinMonatSchluessel, berlinTagNummer } from '@/lib/datum'

const wochentag = deFormat({ weekday: 'short' })
const tagFormat = deFormat({ day: '2-digit', month: '2-digit' })
const monatFormat = deFormat({ month: 'long', year: 'numeric' })
const zeitFormat = deFormat({ hour: '2-digit', minute: '2-digit' })

export default async function DienstePage(props: {
  params: Promise<{ token: string }>
}) {
  const { token } = await props.params

  const magicToken = await db.magicLinkToken.findUnique({
    where: { token },
    include: { person: { include: { organisation: true } } },
  })

  if (!magicToken || magicToken.ablaufZeit < new Date()) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="max-w-sm w-full rounded-xl border bg-card p-8 text-center space-y-3">
          <p className="text-4xl text-muted-foreground">🔒</p>
          <h1 className="font-semibold">Link ungültig</h1>
          <p className="text-sm text-muted-foreground">
            Dieser Link ist abgelaufen oder ungültig. Bitte wende dich an deinen Admin.
          </p>
        </div>
      </div>
    )
  }

  const orgName = magicToken.person.organisation.name
  const headersList = await headers()
  const host = headersList.get('host') ?? 'localhost:3000'
  const proto = host.includes('localhost') ? 'http' : 'https'
  const kalenderUrl = `${proto}://${host}/api/dienste/${token}/kalender`
  const webcalUrl = kalenderUrl.replace(/^https?/, 'webcal')

  const jetzt = new Date()

  const [kommende, vergangene] = await Promise.all([
    db.zuteilung.findMany({
      where: {
        personId: magicToken.personId,
        status: { in: ['BESTAETIGT', 'MANUELL_GEAENDERT'] },
        event: { datum: { gte: jetzt } },
      },
      include: { event: true, rolle: true },
      orderBy: { event: { datum: 'asc' } },
    }),
    db.zuteilung.findMany({
      where: {
        personId: magicToken.personId,
        status: { in: ['BESTAETIGT', 'MANUELL_GEAENDERT'] },
        event: { datum: { lt: jetzt } },
      },
      include: { event: true, rolle: true },
      orderBy: { event: { datum: 'desc' } },
      take: 10,
    }),
  ])

  function gruppiereNachMonat(zuteilungen: typeof kommende): Map<string, typeof kommende> {
    const map = new Map<string, typeof kommende>()
    for (const z of zuteilungen) {
      const key = berlinMonatSchluessel(z.event.datum)
      if (!map.has(key)) map.set(key, [])
      map.get(key)!.push(z)
    }
    return map
  }

  const kommendeNachMonat = gruppiereNachMonat(kommende)

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-xl mx-auto p-4 sm:p-8 space-y-8">
        <div className="space-y-1">
          <p className="text-xs text-muted-foreground uppercase tracking-wide font-medium">
            {orgName} · Dienstplanung
          </p>
          <h1 className="text-2xl font-bold">Meine Dienste</h1>
          <p className="text-sm text-muted-foreground">
            {magicToken.person.name} ·{' '}
            {kommende.length === 0
              ? 'Noch keine kommenden Einsätze'
              : `${kommende.length} kommende ${kommende.length === 1 ? 'Einsatz' : 'Einsätze'}`}
          </p>

          <div className="flex gap-2 flex-wrap pt-1">
            <a
              href={webcalUrl}
              className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium text-muted-foreground hover:bg-muted transition-colors"
            >
              📅 Kalender abonnieren
            </a>
            <a
              href={kalenderUrl}
              download="meine-dienste.ics"
              className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium text-muted-foreground hover:bg-muted transition-colors"
            >
              ↓ .ics herunterladen
            </a>
          </div>
          <p className="text-xs text-muted-foreground pt-1">
            Unten steht der Beginn der Veranstaltung. Im Kalender beginnt der Termin beim
            Dienstbeginn, also entsprechend früher.
          </p>
        </div>

        {kommendeNachMonat.size === 0 ? (
          <div className="rounded-xl border bg-card px-6 py-10 text-center text-muted-foreground space-y-2">
            <p className="text-3xl">📅</p>
            <p className="text-sm">Keine kommenden Einsätze geplant.</p>
          </div>
        ) : (
          <div className="space-y-6">
            {[...kommendeNachMonat.entries()].map(([monatKey, einsaetze]) => (
              <div key={monatKey} className="space-y-2">
                <h2 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                  {monatFormat.format(einsaetze[0].event.datum)}
                </h2>
                <div className="space-y-2">
                  {einsaetze.map((z) => {
                    const stil = getRollenFarbStil(z.rolle.farbe)
                    return (
                      <div
                        key={z.id}
                        className="rounded-xl border bg-card px-4 py-3 flex items-center gap-4"
                      >
                        <div className="text-center w-12 shrink-0">
                          <p className="text-xs text-muted-foreground">
                            {wochentag.format(z.event.datum)}
                          </p>
                          <p className="text-lg font-bold leading-tight">
                            {berlinTagNummer(z.event.datum)}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {tagFormat.format(z.event.datum).split('.')[1]}.
                          </p>
                        </div>
                        <div className="w-px h-10 bg-border shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-sm">{z.event.titel}</p>
                          <p className="text-xs text-muted-foreground">
                            {zeitFormat.format(z.event.datum)} Uhr
                          </p>
                        </div>
                        <span
                          className={`inline-flex items-center rounded-lg border px-2.5 py-1 text-xs font-semibold shrink-0 ${stil.badgeClass}`}
                        >
                          {z.rolle.name}
                        </span>
                      </div>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        {vergangene.length > 0 && (
          <details className="group">
            <summary className="cursor-pointer text-xs text-muted-foreground hover:text-foreground list-none flex items-center gap-1">
              <span className="group-open:rotate-90 transition-transform inline-block">›</span>
              Vergangene Dienste ({vergangene.length})
            </summary>
            <div className="mt-3 space-y-2">
              {vergangene.map((z) => {
                const stil = getRollenFarbStil(z.rolle.farbe)
                return (
                  <div
                    key={z.id}
                    className="rounded-xl border bg-card px-4 py-3 flex items-center gap-4 opacity-50"
                  >
                    <div className="text-center w-12 shrink-0">
                      <p className="text-xs text-muted-foreground">
                        {wochentag.format(z.event.datum)}
                      </p>
                      <p className="text-lg font-bold leading-tight">
                        {berlinTagNummer(z.event.datum)}
                      </p>
                    </div>
                    <div className="w-px h-10 bg-border shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm">{z.event.titel}</p>
                      <p className="text-xs text-muted-foreground">
                        {tagFormat.format(z.event.datum)}
                      </p>
                    </div>
                    <span
                      className={`inline-flex items-center rounded-lg border px-2.5 py-1 text-xs font-semibold shrink-0 ${stil.badgeClass}`}
                    >
                      {z.rolle.name}
                    </span>
                  </div>
                )
              })}
            </div>
          </details>
        )}
      </div>
    </div>
  )
}
