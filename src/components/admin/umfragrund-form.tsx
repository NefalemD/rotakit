'use client'

import { useActionState, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { UmfrageFormState } from '@/lib/actions/umfragen'

export type EventOption = {
  id: string
  titel: string
  datumFormatiert: string
}

type Props = {
  action: (prevState: UmfrageFormState, formData: FormData) => Promise<UmfrageFormState>
  events: EventOption[]
}

export function UmfragrundForm({ action, events }: Props) {
  const [state, formAction, pending] = useActionState(action, {})
  // All events are selected by default (typical case: surveying a full quarter)
  const [ausgewaehlt, setAusgewaehlt] = useState<Set<string>>(
    () => new Set(events.map((e) => e.id)),
  )

  const alleAn = ausgewaehlt.size === events.length && events.length > 0

  function umschalten(id: string) {
    setAusgewaehlt((vorher) => {
      const neu = new Set(vorher)
      if (neu.has(id)) neu.delete(id)
      else neu.add(id)
      return neu
    })
  }

  return (
    <form action={formAction} className="space-y-6 max-w-2xl">
      {state.error && (
        <p className="rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">{state.error}</p>
      )}

      <div className="space-y-2">
        <Label htmlFor="name">Name der Umfragerunde</Label>
        <Input
          id="name"
          name="name"
          placeholder="z. B. Q3 2026 – Juli bis September"
          className="max-w-sm"
          required
        />
        <p className="text-xs text-zinc-500">
          Ein erkennbarer Name, z. B. nach Quartal oder Saison.
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="deadlineAt">Deadline</Label>
        <Input
          id="deadlineAt"
          name="deadlineAt"
          type="date"
          className="w-44"
          required
        />
        <p className="text-xs text-zinc-500">
          Bis wann sollen die Techniker geantwortet haben?
        </p>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div>
            <Label>Events auswählen</Label>
            <p className="text-xs text-zinc-500 mt-1">
              Welche Veranstaltungen sollen in dieser Umfragerunde abgefragt werden?
              {events.length > 0 && (
                <span className="ml-1 font-medium text-zinc-700">
                  {ausgewaehlt.size} von {events.length} ausgewählt
                </span>
              )}
            </p>
          </div>
          {events.length > 0 && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                setAusgewaehlt(alleAn ? new Set() : new Set(events.map((e) => e.id)))
              }
            >
              {alleAn ? 'Alle abwählen' : 'Alle auswählen'}
            </Button>
          )}
        </div>

        {events.length === 0 ? (
          <p className="text-sm text-zinc-400 italic">
            Keine kommenden Events gefunden. Bitte zuerst Events anlegen.
          </p>
        ) : (
          <div className="rounded-lg border bg-white divide-y max-h-80 overflow-y-auto">
            {events.map((event) => (
              <label
                key={event.id}
                className="flex items-center gap-3 px-4 py-3 cursor-pointer hover:bg-zinc-50"
              >
                <input
                  type="checkbox"
                  name="eventIds"
                  value={event.id}
                  checked={ausgewaehlt.has(event.id)}
                  onChange={() => umschalten(event.id)}
                  className="h-4 w-4 rounded border-zinc-300 accent-primary"
                />
                <span className="text-sm">
                  <span className="font-medium">{event.titel}</span>
                  <span className="text-zinc-500 ml-2">{event.datumFormatiert}</span>
                </span>
              </label>
            ))}
          </div>
        )}
      </div>

      <div className="flex gap-3 pt-2">
        <Button type="submit" disabled={pending || ausgewaehlt.size === 0}>
          {pending ? 'Speichern…' : 'Umfragerunde anlegen'}
        </Button>
        <Button type="button" variant="outline" onClick={() => history.back()}>
          Abbrechen
        </Button>
      </div>
    </form>
  )
}
