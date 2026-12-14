import type { RollenFarbe } from './rollen-farben'

export type OrgVorlageId = 'kirche-technik' | 'kirche-gottesdienst' | 'verein-ehrenamt'

export interface OrgVorlageRolle {
  name: string
  farbe: RollenFarbe
  standardAnzahl: number
}

export interface OrgVorlage {
  id: OrgVorlageId
  titel: string
  beschreibung: string
  standardEventTitel: string
  standardUhrzeit: string
  standardVorlaufMinuten: number
  rollen: OrgVorlageRolle[]
}

export const ORG_VORLAGEN: Record<OrgVorlageId, OrgVorlage> = {
  'kirche-technik': {
    id: 'kirche-technik',
    titel: 'Technik-Team (Kirchengemeinde)',
    beschreibung: 'Für Ton, Beamer & Medientechnik im Gottesdienst.',
    standardEventTitel: 'Gottesdienst',
    standardUhrzeit: '11:00',
    standardVorlaufMinuten: 90,
    rollen: [
      { name: 'Ton', farbe: 'blue', standardAnzahl: 1 },
      { name: 'Beamer', farbe: 'violet', standardAnzahl: 1 },
    ],
  },
  'kirche-gottesdienst': {
    id: 'kirche-gottesdienst',
    titel: 'Gottesdienst-Team (Kirchengemeinde)',
    beschreibung: 'Für Begrüßung, Ordner, Technik & Gemeindekaffee.',
    standardEventTitel: 'Gottesdienst',
    standardUhrzeit: '10:00',
    standardVorlaufMinuten: 30,
    rollen: [
      { name: 'Ordner / Begrüßung', farbe: 'emerald', standardAnzahl: 2 },
      { name: 'Technik', farbe: 'blue', standardAnzahl: 1 },
      { name: 'Kaffee / Küche', farbe: 'amber', standardAnzahl: 2 },
    ],
  },
  'verein-ehrenamt': {
    id: 'verein-ehrenamt',
    titel: 'Verein / Ehrenamt',
    beschreibung: 'Für Veranstaltungen, Spieltage, Theke & Auf-/Abbau.',
    standardEventTitel: 'Veranstaltung',
    standardUhrzeit: '18:00',
    standardVorlaufMinuten: 45,
    rollen: [
      { name: 'Aufbau', farbe: 'blue', standardAnzahl: 2 },
      { name: 'Theke / Kasse', farbe: 'amber', standardAnzahl: 2 },
      { name: 'Abbau', farbe: 'slate', standardAnzahl: 2 },
    ],
  },
}

export const ORG_VORLAGEN_LISTE: OrgVorlage[] = [
  ORG_VORLAGEN['kirche-technik'],
  ORG_VORLAGEN['kirche-gottesdienst'],
  ORG_VORLAGEN['verein-ehrenamt'],
]

export function getOrgVorlage(id: string | null | undefined): OrgVorlage {
  if (id && id in ORG_VORLAGEN) {
    return ORG_VORLAGEN[id as OrgVorlageId]
  }
  return ORG_VORLAGEN['kirche-technik']
}

export function slugifyOrgName(name: string): string {
  const cleaned = name
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
  return cleaned || 'team'
}
