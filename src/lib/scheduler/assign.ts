import type {
  SchedulerInput,
  SchedulerResult,
  ProposedAssignment,
  SchedulerWarning,
  RolleId,
  HistoryEntry,
  SchedulerPerson,
  SchedulerAvailability,
} from './types'
import { scoreCandidate } from './score'

export function assign(input: SchedulerInput): SchedulerResult {
  const { events, persons, availabilities, history } = input

  const assignments: ProposedAssignment[] = []
  const warnings: SchedulerWarning[] = []

  // Grows during the run so back-to-back assignments are detected within the same batch
  const runningHistory: HistoryEntry[] = [...history]

  const sortedEvents = [...events].sort((a, b) => a.datum.getTime() - b.datum.getTime())

  for (const event of sortedEvents) {
    for (const slot of event.slots) {
      for (let i = 0; i < slot.anzahl; i++) {
        const assignedThisEvent = assignments
          .filter((a) => a.eventId === event.id)
          .map((a) => a.personId)

        const result = fillSlot({
          event,
          rolleId: slot.rolleId,
          persons,
          availabilities,
          runningHistory,
          alreadyAssignedPersonIds: assignedThisEvent,
        })

        if (result.assignment) {
          assignments.push(result.assignment)
          runningHistory.push({
            personId: result.assignment.personId,
            datum: event.datum,
            rolleId: result.assignment.rolleId,
          })
        }

        if (result.warning) {
          warnings.push(result.warning)
        }
      }
    }
  }

  return { assignments, warnings }
}

function fillSlot(params: {
  event: { id: string; datum: Date }
  rolleId: RolleId
  persons: SchedulerPerson[]
  availabilities: SchedulerAvailability[]
  runningHistory: HistoryEntry[]
  alreadyAssignedPersonIds: string[]
}): { assignment: ProposedAssignment | null; warning: SchedulerWarning | null } {
  const { event, rolleId, persons, availabilities, runningHistory, alreadyAssignedPersonIds } = params

  const qualified = persons.filter(
    (p) => p.qualifikationen.includes(rolleId) && !alreadyAssignedPersonIds.includes(p.id),
  )

  const availMap = new Map<string, SchedulerAvailability>(
    availabilities.filter((a) => a.eventId === event.id).map((a) => [a.personId, a]),
  )

  // Phase 1: everyone who answered JA
  const jaCandidates = qualified.filter((p) => availMap.get(p.id)?.status === 'JA')
  if (jaCandidates.length > 0) {
    const best = pickBest(jaCandidates, event, rolleId, availMap, runningHistory)
    return {
      assignment: { eventId: event.id, personId: best.id, rolleId, status: 'VORSCHLAG_AUTO' },
      warning: null,
    }
  }

  // Phase 2: everyone who answered VIELLEICHT (when no JA is available)
  const vielleichtCandidates = qualified.filter(
    (p) => availMap.get(p.id)?.status === 'VIELLEICHT',
  )
  if (vielleichtCandidates.length > 0) {
    const best = pickBest(vielleichtCandidates, event, rolleId, availMap, runningHistory)
    return {
      assignment: { eventId: event.id, personId: best.id, rolleId, status: 'VORSCHLAG_AUTO' },
      warning: null,
    }
  }

  // Phase 3: no JA/VIELLEICHT -> VORSCHLAG_BACKUP (person with fewest assignments)
  // Admin must ask this person manually; final decision remains with the admin
  if (qualified.length > 0) {
    const best = pickLeastBusy(qualified, runningHistory)
    return {
      assignment: { eventId: event.id, personId: best.id, rolleId, status: 'VORSCHLAG_BACKUP' },
      warning: {
        eventId: event.id,
        rolleId,
        message: `Kein JA/Vielleicht für Rolle ${rolleId}. Vorschlag (wenigste Dienste): Person ${best.id}`,
      },
    }
  }

  // No qualified person found
  return {
    assignment: null,
    warning: {
      eventId: event.id,
      rolleId,
      message: `Keine qualifizierte Person für Rolle ${rolleId} vorhanden.`,
    },
  }
}

function pickBest(
  candidates: SchedulerPerson[],
  event: { id: string; datum: Date },
  rolleId: RolleId,
  availMap: Map<string, SchedulerAvailability>,
  history: HistoryEntry[],
): SchedulerPerson {
  return candidates.reduce((best, person) => {
    const score = scoreCandidate({
      personId: person.id,
      rolleId,
      eventDatum: event.datum,
      praeferenzRolleId: person.praeferenzRolleId,
      rollePraeferenzForEvent: availMap.get(person.id)?.rollePraeferenzId,
      history,
    })
    const scoreBest = scoreCandidate({
      personId: best.id,
      rolleId,
      eventDatum: event.datum,
      praeferenzRolleId: best.praeferenzRolleId,
      rollePraeferenzForEvent: availMap.get(best.id)?.rollePraeferenzId,
      history,
    })
    return score > scoreBest ? person : best
  })
}

function pickLeastBusy(candidates: SchedulerPerson[], history: HistoryEntry[]): SchedulerPerson {
  return candidates.reduce((best, person) => {
    const count = history.filter((h) => h.personId === person.id).length
    const bestCount = history.filter((h) => h.personId === best.id).length
    return count < bestCount ? person : best
  })
}
