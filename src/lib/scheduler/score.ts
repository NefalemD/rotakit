import type { RolleId, HistoryEntry } from './types'

const RECENT_DAYS = 14

export interface ScoreInput {
  personId: string
  rolleId: RolleId
  eventDatum: Date
  praeferenzRolleId: RolleId | null
  rollePraeferenzForEvent?: RolleId | null
  history: HistoryEntry[]
}

export function scoreCandidate(input: ScoreInput): number {
  const { personId, rolleId, eventDatum, praeferenzRolleId, rollePraeferenzForEvent, history } = input

  const personHistory = history.filter((h) => h.personId === personId)

  const recentCutoff = new Date(eventDatum)
  recentCutoff.setDate(recentCutoff.getDate() - RECENT_DAYS)
  const recentCount = personHistory.filter(
    (h) => h.datum >= recentCutoff && h.datum < eventDatum,
  ).length

  const totalCount = personHistory.filter((h) => h.datum < eventDatum).length

  let score = 0
  score -= recentCount * 60 // strong penalty for back-to-back assignments
  score -= totalCount * 10  // softer penalty for total load (fairness)

  if (praeferenzRolleId && praeferenzRolleId === rolleId) score += 30
  if (rollePraeferenzForEvent && rollePraeferenzForEvent === rolleId) score += 20

  return score
}
