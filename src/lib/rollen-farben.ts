export type RollenFarbe = 'blue' | 'violet' | 'emerald' | 'amber' | 'rose' | 'slate'

export interface RollenFarbStil {
  id: RollenFarbe
  label: string
  badgeClass: string
  dotClass: string
  emailBg: string
  emailText: string
}

export const ROLLEN_FARBEN: Record<RollenFarbe, RollenFarbStil> = {
  blue: {
    id: 'blue',
    label: 'Blau',
    badgeClass: 'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-950/60 dark:text-blue-200 dark:border-blue-800',
    dotClass: 'bg-blue-500',
    emailBg: '#dbeafe',
    emailText: '#1e40af',
  },
  violet: {
    id: 'violet',
    label: 'Violett',
    badgeClass: 'bg-violet-100 text-violet-800 border-violet-200 dark:bg-violet-950/60 dark:text-violet-200 dark:border-violet-800',
    dotClass: 'bg-violet-500',
    emailBg: '#ede9fe',
    emailText: '#6d28d9',
  },
  emerald: {
    id: 'emerald',
    label: 'Smaragd',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-800',
    dotClass: 'bg-emerald-500',
    emailBg: '#d1fae5',
    emailText: '#065f46',
  },
  amber: {
    id: 'amber',
    label: 'Bernstein',
    badgeClass: 'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-800',
    dotClass: 'bg-amber-500',
    emailBg: '#fef3c7',
    emailText: '#92400e',
  },
  rose: {
    id: 'rose',
    label: 'Rosé',
    badgeClass: 'bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-200 dark:border-rose-800',
    dotClass: 'bg-rose-500',
    emailBg: '#ffe4e6',
    emailText: '#9f1239',
  },
  slate: {
    id: 'slate',
    label: 'Schiefer',
    badgeClass: 'bg-slate-100 text-slate-800 border-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700',
    dotClass: 'bg-slate-500',
    emailBg: '#f1f5f9',
    emailText: '#334155',
  },
}

export const ROLLEN_FARBEN_LISTE: RollenFarbStil[] = Object.values(ROLLEN_FARBEN)

export function getRollenFarbStil(farbe: string | null | undefined): RollenFarbStil {
  if (farbe && farbe in ROLLEN_FARBEN) {
    return ROLLEN_FARBEN[farbe as RollenFarbe]
  }
  return ROLLEN_FARBEN.slate
}
