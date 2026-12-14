'use client'

import { useActionState, useState } from 'react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import type { VerfuegbarkeitsState } from '@/lib/actions/umfragen'

export type UmfrageEvent = {
  id: string
  titel: string
  datumFormatiert: string
  antwort?: 'JA' | 'NEIN' | 'VIELLEICHT'
}

type Props = {
  action: (prevState: VerfuegbarkeitsState, formData: FormData) => Promise<VerfuegbarkeitsState>
  events: UmfrageEvent[]
  personName: string
  deadline: string
  isOffen: boolean
}

type Antwort = 'JA' | 'NEIN' | 'VIELLEICHT'

const OPTIONEN: { value: Antwort; label: string; basis: string; aktiv: string }[] = [
  {
    value: 'JA',
    label: 'Ja',
    basis: 'border-zinc-200 bg-white text-zinc-600 hover:bg-green-50 hover:border-green-300 hover:text-green-800',
    aktiv: 'border-green-400 bg-green-100 text-green-800 font-semibold',
  },
  {
    value: 'VIELLEICHT',
    label: 'Vielleicht',
    basis: 'border-zinc-200 bg-white text-zinc-600 hover:bg-yellow-50 hover:border-yellow-300 hover:text-yellow-800',
    aktiv: 'border-yellow-400 bg-yellow-100 text-yellow-800 font-semibold',
  },
  {
    value: 'NEIN',
    label: 'Nein',
    basis: 'border-zinc-200 bg-white text-zinc-600 hover:bg-red-50 hover:border-red-300 hover:text-red-700',
    aktiv: 'border-red-300 bg-red-100 text-red-700 font-semibold',
  },
]

export function UmfrageFormular({ action, events, personName, deadline, isOffen }: Props) {
  const [state, formAction, pending] = useActionState(action, {})

  // Local state per event ID (initialized from saved responses)
  const [auswahl, setAuswahl] = useState<Record<string, Antwort>>(() => {
    const init: Record<string, Antwort> = {}
    for (const e of events) {
      if (e.antwort) init[e.id] = e.antwort
    }
    return init
  })

  if (state.success) {
    return (
      <div className="rounded-xl border border-green-200 bg-green-50 px-6 py-8 text-center space-y-3">
        <p className="text-2xl">✓</p>
        <p className="text-lg font-semibold text-green-800">Antworten gespeichert!</p>
        <p className="text-sm text-green-700">
          Danke, {personName}! Du kannst die Seite jederzeit neu laden um Änderungen vorzunehmen.
        </p>
      </div>
    )
  }

  return (
    <form action={formAction} className="space-y-4">
      {state.error && (
        <p className="rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">{state.error}</p>
      )}

      <p className="text-sm text-zinc-600">
        Hallo <strong>{personName}</strong> — bitte gib für jeden Termin an, ob du dabei bist.
        Deadline: <strong>{deadline}</strong>.
      </p>

      {!isOffen && (
        <div className="rounded-lg border bg-zinc-50 px-4 py-3 text-sm text-zinc-500">
          Diese Umfrage ist nicht mehr geöffnet. Deine gespeicherten Antworten sind unten
          sichtbar (nur Lesemodus).
        </div>
      )}

      <div className="space-y-2">
        {events.map((event) => {
          const gewählt = auswahl[event.id]
          return (
            <div
              key={event.id}
              className={cn(
                'rounded-xl border bg-white px-4 py-3 flex flex-col sm:flex-row sm:items-center gap-3 transition-colors',
                !gewählt && isOffen && 'border-zinc-200',
                gewählt === 'JA' && 'border-green-200',
                gewählt === 'VIELLEICHT' && 'border-yellow-200',
                gewählt === 'NEIN' && 'border-red-200',
              )}
            >
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm">{event.titel}</p>
                <p className="text-xs text-zinc-500">{event.datumFormatiert}</p>
              </div>

              <div className="flex gap-2" role="radiogroup">
                {OPTIONEN.map((opt) => {
                  const istAktiv = gewählt === opt.value
                  return (
                    <label key={opt.value} className="cursor-pointer">
                      <input
                        type="radio"
                        name={`status_${event.id}`}
                        value={opt.value}
                        checked={istAktiv}
                        onChange={() =>
                          setAuswahl((prev) => ({ ...prev, [event.id]: opt.value }))
                        }
                        disabled={!isOffen}
                        className="sr-only"
                      />
                      <span
                        className={cn(
                          'inline-flex items-center justify-center rounded-lg border px-3 py-1.5 text-sm transition-colors select-none',
                          'disabled:opacity-50',
                          istAktiv ? opt.aktiv : opt.basis,
                          !isOffen && 'cursor-not-allowed opacity-70',
                        )}
                      >
                        {opt.label}
                      </span>
                    </label>
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>

      {isOffen && (
        <div className="pt-2">
          <Button type="submit" disabled={pending} className="w-full sm:w-auto">
            {pending ? 'Speichern…' : 'Antworten speichern'}
          </Button>
        </div>
      )}
    </form>
  )
}
