export type RolleId = string
export type VerfuegbarkeitStatus = 'JA' | 'VIELLEICHT' | 'NEIN'
export type ZuteilungStatus = 'VORSCHLAG_AUTO' | 'VORSCHLAG_BACKUP'

export interface SchedulerPerson {
  id: string
  qualifikationen: RolleId[]
  praeferenzRolleId: RolleId | null
}

export interface SchedulerSlot {
  rolleId: RolleId
  anzahl: number
}

export interface SchedulerEvent {
  id: string
  datum: Date
  slots: SchedulerSlot[]
}

export interface SchedulerAvailability {
  personId: string
  eventId: string
  status: VerfuegbarkeitStatus
  rollePraeferenzId?: RolleId | null
}

// Past assignments and assignments already made in this run — basis for fairness
export interface HistoryEntry {
  personId: string
  datum: Date
  rolleId: RolleId
}

export interface SchedulerInput {
  events: SchedulerEvent[]
  persons: SchedulerPerson[]
  availabilities: SchedulerAvailability[]
  history: HistoryEntry[]
}

export interface ProposedAssignment {
  eventId: string
  personId: string
  rolleId: RolleId
  status: ZuteilungStatus
}

export interface SchedulerWarning {
  eventId: string
  rolleId: RolleId
  message: string
}

export interface SchedulerResult {
  assignments: ProposedAssignment[]
  warnings: SchedulerWarning[]
}
