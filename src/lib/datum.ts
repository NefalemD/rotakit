// ---------------------------------------------------------------------------
// Timezone helpers
//
// All dates are stored as UTC timestamps, but always entered and displayed as
// German wall-clock time. Built-in Date methods (getHours, getFullYear, ...)
// depend on the server's local timezone (Berlin locally, UTC on Vercel).
// Without explicit conversion, displayed times in production would shift by
// 1-2 hours.
// ---------------------------------------------------------------------------

const ZEITZONE = 'Europe/Berlin'

/**
 * German date/time formatter with a hardcoded timezone.
 *
 * Always use this instead of `new Intl.DateTimeFormat('de-DE', ...)` so output
 * does not depend on the server timezone (UTC on Vercel).
 */
export function deFormat(options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  return new Intl.DateTimeFormat('de-DE', { timeZone: ZEITZONE, ...options })
}

/**
 * Converts calendar fields meant as wall-clock time in Europe/Berlin into the
 * matching UTC Date, handling DST transitions accurately.
 */
export function berlinWandzeitZuUTC(
  jahr: number,
  monat: number,
  tag: number,
  stunde: number,
  minute: number,
): Date {
  const naiv = new Date(Date.UTC(jahr, monat - 1, tag, stunde, minute))
  const versatz = berlinVersatzMs(naiv)
  return new Date(naiv.getTime() - versatz)
}

/** Breaks a Date into calendar fields as read in Europe/Berlin. */
export function utcZuBerlinWandzeit(d: Date): {
  jahr: number
  monat: number
  tag: number
  stunde: number
  minute: number
} {
  const teile = new Intl.DateTimeFormat('en-US', {
    timeZone: ZEITZONE,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).formatToParts(d)
  const wert = (typ: string) => Number(teile.find((t) => t.type === typ)?.value)
  return {
    jahr: wert('year'),
    monat: wert('month'),
    tag: wert('day'),
    stunde: wert('hour'),
    minute: wert('minute'),
  }
}

/** Calendar day in Berlin as "YYYY-MM-DD" — suitable as a comparison key. */
export function berlinDatumSchluessel(d: Date): string {
  const { jahr, monat, tag } = utcZuBerlinWandzeit(d)
  return `${jahr}-${p2(monat)}-${p2(tag)}`
}

/** Time in Berlin as "HH:MM" — suitable for <input type="time">. */
export function berlinZeitSchluessel(d: Date): string {
  const { stunde, minute } = utcZuBerlinWandzeit(d)
  return `${p2(stunde)}:${p2(minute)}`
}

function p2(n: number): string {
  return String(n).padStart(2, '0')
}

// Offset in milliseconds by which Berlin is ahead of UTC at the given instant.
function berlinVersatzMs(zeitpunkt: Date): number {
  const { jahr, monat, tag, stunde, minute } = utcZuBerlinWandzeit(zeitpunkt)
  const alsBerlinGelesen = Date.UTC(jahr, monat - 1, tag, stunde, minute)
  return alsBerlinGelesen - zeitpunkt.getTime()
}

/** Month in Berlin as "YYYY-MM" — suitable as a grouping key. */
export function berlinMonatSchluessel(d: Date): string {
  const { jahr, monat } = utcZuBerlinWandzeit(d)
  return `${jahr}-${p2(monat)}`
}

/** Day of month (1-31) as read in Berlin. */
export function berlinTagNummer(d: Date): number {
  return utcZuBerlinWandzeit(d).tag
}

/** Month (1-12) as read in Berlin. */
export function berlinMonatNummer(d: Date): number {
  return utcZuBerlinWandzeit(d).monat
}

/**
 * Shifts a timestamp by whole calendar days while preserving Berlin wall-clock
 * time across DST transitions (e.g. an 11:00 weekly series stays at 11:00).
 */
export function berlinPlusTage(d: Date, tage: number): Date {
  const { jahr, monat, tag, stunde, minute } = utcZuBerlinWandzeit(d)
  // Calendar-day arithmetic in UTC (no DST there), then re-interpreted as Berlin wall time.
  const verschoben = new Date(Date.UTC(jahr, monat - 1, tag) + tage * 86_400_000)
  return berlinWandzeitZuUTC(
    verschoben.getUTCFullYear(),
    verschoben.getUTCMonth() + 1,
    verschoben.getUTCDate(),
    stunde,
    minute,
  )
}

/**
 * Shifts a timestamp by whole months while preserving Berlin wall-clock time.
 * Clamps to the last day of the target month if the day overflows (e.g. 31st -> Feb).
 */
export function berlinPlusMonate(d: Date, monate: number): Date {
  const { jahr, monat, tag, stunde, minute } = utcZuBerlinWandzeit(d)
  const zielMonatGesamt = jahr * 12 + (monat - 1) + monate
  const zielJahr = Math.floor(zielMonatGesamt / 12)
  const zielMonat = (zielMonatGesamt % 12) + 1
  const letzterTag = new Date(Date.UTC(zielJahr, zielMonat, 0)).getUTCDate()
  return berlinWandzeitZuUTC(zielJahr, zielMonat, Math.min(tag, letzterTag), stunde, minute)
}

/**
 * End of the given calendar day in Berlin (23:59 local time) — for deadlines
 * entered as a date-only string ("YYYY-MM-DD").
 */
export function berlinTagesEnde(datumIso: string): Date | null {
  const [jahr, monat, tag] = datumIso.split('-').map(Number)
  if (!jahr || !monat || !tag) return null
  const d = berlinWandzeitZuUTC(jahr, monat, tag, 23, 59)
  return isNaN(d.getTime()) ? null : d
}
