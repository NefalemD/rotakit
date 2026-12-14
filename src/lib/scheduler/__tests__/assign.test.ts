import { describe, it, expect } from 'vitest'
import { assign } from '../assign'
import type { SchedulerInput, SchedulerPerson, SchedulerEvent } from '../types'

const ROLLE_TON = 'rolle_ton'
const ROLLE_BEAMER = 'rolle_beamer'
const ROLLE_ORDNER = 'rolle_ordner'

const sunday = (weeksFromNow: number): Date => {
  const d = new Date('2026-05-17T11:00:00Z')
  d.setDate(d.getDate() + weeksFromNow * 7)
  return d
}

const event = (id: string, datum: Date): SchedulerEvent => ({
  id,
  datum,
  slots: [
    { rolleId: ROLLE_TON, anzahl: 1 },
    { rolleId: ROLLE_BEAMER, anzahl: 1 },
  ],
})

const alice: SchedulerPerson = { id: 'alice', qualifikationen: [ROLLE_TON, ROLLE_BEAMER], praeferenzRolleId: ROLLE_TON }
const bob: SchedulerPerson = { id: 'bob', qualifikationen: [ROLLE_TON, ROLLE_BEAMER], praeferenzRolleId: ROLLE_BEAMER }
const charlie: SchedulerPerson = { id: 'charlie', qualifikationen: [ROLLE_TON], praeferenzRolleId: null }

describe('Scheduler: Grundfunktion', () => {
  it('weist Personen gemäß Rollenpräferenz zu', () => {
    const input: SchedulerInput = {
      events: [event('e1', sunday(0))],
      persons: [alice, bob],
      availabilities: [
        { personId: 'alice', eventId: 'e1', status: 'JA' },
        { personId: 'bob', eventId: 'e1', status: 'JA' },
      ],
      history: [],
    }

    const { assignments, warnings } = assign(input)

    expect(warnings).toHaveLength(0)
    expect(assignments).toHaveLength(2)

    const tonAssignment = assignments.find((a) => a.rolleId === ROLLE_TON)
    const beamerAssignment = assignments.find((a) => a.rolleId === ROLLE_BEAMER)

    expect(tonAssignment?.personId).toBe('alice')
    expect(beamerAssignment?.personId).toBe('bob')
    expect(tonAssignment?.status).toBe('VORSCHLAG_AUTO')
  })

  it('gibt Warning und keine Zuteilung wenn kein Qualifizierter vorhanden', () => {
    const input: SchedulerInput = {
      events: [event('e1', sunday(0))],
      persons: [charlie],
      availabilities: [{ personId: 'charlie', eventId: 'e1', status: 'JA' }],
      history: [],
    }

    const { assignments, warnings } = assign(input)

    const beamerAssignment = assignments.find((a) => a.rolleId === ROLLE_BEAMER)
    const beamerWarning = warnings.find((w) => w.rolleId === ROLLE_BEAMER)

    expect(beamerAssignment).toBeUndefined()
    expect(beamerWarning).toBeDefined()
  })

  it('besetzt flexible Rollen mit anzahl > 1 ohne Doppelbelegung derselben Person', () => {
    const dave: SchedulerPerson = { id: 'dave', qualifikationen: [ROLLE_ORDNER], praeferenzRolleId: null }
    const eva: SchedulerPerson = { id: 'eva', qualifikationen: [ROLLE_ORDNER], praeferenzRolleId: null }
    const multiSlotEvent: SchedulerEvent = {
      id: 'e1',
      datum: sunday(0),
      slots: [{ rolleId: ROLLE_ORDNER, anzahl: 2 }],
    }

    const { assignments, warnings } = assign({
      events: [multiSlotEvent],
      persons: [dave, eva],
      availabilities: [
        { personId: 'dave', eventId: 'e1', status: 'JA' },
        { personId: 'eva', eventId: 'e1', status: 'JA' },
      ],
      history: [],
    })

    expect(warnings).toHaveLength(0)
    expect(assignments).toHaveLength(2)
    expect(new Set(assignments.map((a) => a.personId)).size).toBe(2)
  })
})

describe('Scheduler: Fairness', () => {
  it('bevorzugt Person mit weniger bisherigen Diensten', () => {
    const history = [
      { personId: 'alice', datum: sunday(-8), rolleId: ROLLE_TON },
      { personId: 'alice', datum: sunday(-7), rolleId: ROLLE_TON },
      { personId: 'alice', datum: sunday(-6), rolleId: ROLLE_TON },
    ]

    const input: SchedulerInput = {
      events: [event('e1', sunday(0))],
      persons: [alice, bob],
      availabilities: [
        { personId: 'alice', eventId: 'e1', status: 'JA' },
        { personId: 'bob', eventId: 'e1', status: 'JA' },
      ],
      history,
    }

    const { assignments } = assign(input)

    const beamer = assignments.find((a) => a.rolleId === ROLLE_BEAMER)
    expect(beamer?.personId).toBe('bob')
  })

  it('verhindert direkt aufeinanderfolgende Dienste (back-to-back)', () => {
    const history = [{ personId: 'alice', datum: sunday(-1), rolleId: ROLLE_TON }]

    const input: SchedulerInput = {
      events: [event('e1', sunday(0))],
      persons: [alice, charlie],
      availabilities: [
        { personId: 'alice', eventId: 'e1', status: 'JA' },
        { personId: 'charlie', eventId: 'e1', status: 'JA' },
      ],
      history,
    }

    const { assignments } = assign(input)

    const ton = assignments.find((a) => a.rolleId === ROLLE_TON)
    expect(ton?.personId).toBe('charlie')
  })

  it('verteilt Dienste fair über mehrere Events', () => {
    const events = [
      event('e1', sunday(0)),
      event('e2', sunday(1)),
      event('e3', sunday(2)),
      event('e4', sunday(3)),
    ]
    const availabilities = events.flatMap((e) => [
      { personId: 'alice', eventId: e.id, status: 'JA' as const },
      { personId: 'bob', eventId: e.id, status: 'JA' as const },
    ])

    const { assignments } = assign({ events, persons: [alice, bob], availabilities, history: [] })

    const aliceCount = assignments.filter((a) => a.personId === 'alice').length
    const bobCount = assignments.filter((a) => a.personId === 'bob').length

    expect(aliceCount).toBeGreaterThanOrEqual(3)
    expect(bobCount).toBeGreaterThanOrEqual(3)
  })
})

describe('Scheduler: Fallback-Logik', () => {
  it('fällt auf VIELLEICHT zurück wenn kein JA vorhanden', () => {
    const beamerOnly: SchedulerEvent = {
      id: 'e1',
      datum: sunday(0),
      slots: [{ rolleId: ROLLE_BEAMER, anzahl: 1 }],
    }

    const { assignments, warnings } = assign({
      events: [beamerOnly],
      persons: [alice, bob],
      availabilities: [
        { personId: 'alice', eventId: 'e1', status: 'NEIN' },
        { personId: 'bob', eventId: 'e1', status: 'VIELLEICHT' },
      ],
      history: [],
    })

    const beamer = assignments.find((a) => a.rolleId === ROLLE_BEAMER)
    expect(beamer?.personId).toBe('bob')
    expect(beamer?.status).toBe('VORSCHLAG_AUTO')
    expect(warnings).toHaveLength(0)
  })

  it('gibt VORSCHLAG_BACKUP wenn niemand JA oder Vielleicht gesagt hat', () => {
    const history = Array.from({ length: 5 }, (_, i) => ({
      personId: 'alice',
      datum: sunday(-10 + i),
      rolleId: ROLLE_TON,
    }))
    history.push({ personId: 'bob', datum: sunday(-5), rolleId: ROLLE_TON })

    const { assignments, warnings } = assign({
      events: [event('e1', sunday(0))],
      persons: [alice, bob],
      availabilities: [
        { personId: 'alice', eventId: 'e1', status: 'NEIN' },
        { personId: 'bob', eventId: 'e1', status: 'NEIN' },
      ],
      history,
    })

    const ton = assignments.find((a) => a.rolleId === ROLLE_TON)
    expect(ton?.status).toBe('VORSCHLAG_BACKUP')
    expect(ton?.personId).toBe('bob')
    expect(warnings.some((w) => w.rolleId === ROLLE_TON)).toBe(true)
  })

  it('berücksichtigt event-spezifische Rollenpräferenz der Antwort', () => {
    const { assignments } = assign({
      events: [event('e1', sunday(0))],
      persons: [alice, bob],
      availabilities: [
        { personId: 'alice', eventId: 'e1', status: 'JA' },
        { personId: 'bob', eventId: 'e1', status: 'JA', rollePraeferenzId: ROLLE_BEAMER },
      ],
      history: [],
    })

    const beamer = assignments.find((a) => a.rolleId === ROLLE_BEAMER)
    expect(beamer?.personId).toBe('bob')
  })
})
