import { db } from '@/lib/db/client'

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ token: string }> },
) {
  const { token } = await params

  const magicToken = await db.magicLinkToken.findUnique({
    where: { token },
    include: { person: { include: { organisation: true } } },
  })

  if (!magicToken || magicToken.ablaufZeit < new Date()) {
    return new Response('Token ungültig oder abgelaufen.', { status: 404 })
  }

  const zuteilungen = await db.zuteilung.findMany({
    where: {
      personId: magicToken.personId,
      status: { in: ['BESTAETIGT', 'MANUELL_GEAENDERT'] },
    },
    include: { event: true, rolle: true },
    orderBy: { event: { datum: 'asc' } },
  })

  function toIcsDate(date: Date): string {
    return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
  }

  function dienstBeginn(event: { datum: Date; vorlaufMinuten: number }): Date {
    return new Date(event.datum.getTime() - event.vorlaufMinuten * 60 * 1000)
  }

  function dienstEnde(event: { datum: Date }): Date {
    return new Date(event.datum.getTime() + 60 * 60 * 1000)
  }

  const zeitzone = magicToken.person.organisation.zeitzone || 'Europe/Berlin'
  const uhrzeitFormat = new Intl.DateTimeFormat('de-DE', {
    timeZone: zeitzone,
    hour: '2-digit',
    minute: '2-digit',
  })

  function fold(line: string): string {
    if (line.length <= 75) return line
    const chunks: string[] = []
    chunks.push(line.slice(0, 75))
    let i = 75
    while (i < line.length) {
      chunks.push(' ' + line.slice(i, i + 74))
      i += 74
    }
    return chunks.join('\r\n')
  }

  const vevents = zuteilungen
    .map((z) => {
      const rolle = z.rolle.name
      const beginnVeranstaltung = uhrzeitFormat.format(z.event.datum)
      const lines = [
        'BEGIN:VEVENT',
        fold(`UID:${z.id}@rotakit`),
        fold(`DTSTART:${toIcsDate(dienstBeginn(z.event))}`),
        fold(`DTEND:${toIcsDate(dienstEnde(z.event))}`),
        fold(`SUMMARY:${z.event.titel} (${rolle})`),
        fold(
          `DESCRIPTION:Deine Rolle: ${rolle}\\n${z.event.titel} beginnt um ${beginnVeranstaltung} Uhr.\\nDienstbeginn ${z.event.vorlaufMinuten} Minuten vorher.`,
        ),
        `DTSTAMP:${toIcsDate(new Date())}`,
        'END:VEVENT',
      ]
      return lines.join('\r\n')
    })
    .join('\r\n')

  const calName = `${magicToken.person.organisation.name} – ${magicToken.person.name}`

  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//RotaKit//DE',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    fold(`X-WR-CALNAME:${calName}`),
    `X-WR-TIMEZONE:${zeitzone}`,
    vevents,
    'END:VCALENDAR',
  ]
    .filter(Boolean)
    .join('\r\n')

  return new Response(ics, {
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': 'attachment; filename="meine-dienste.ics"',
      'Cache-Control': 'no-cache, no-store',
    },
  })
}
