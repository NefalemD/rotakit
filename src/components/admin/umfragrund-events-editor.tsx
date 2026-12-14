'use client'

import { useActionState, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import type { UmfrageFormState } from '@/lib/actions/umfragen'

export type RundenEventOption = {
  id: string
  titel: string
  datumFormatiert: string
  zeitFormatiert: string
  inRunde: boolean
  neuerAlsRunde: boolean
  slots: { rolleName: string; anzahl: number }[]
}

type Props = {
  action: (prevState: UmfrageFormState, formData: FormData) => Promise<UmfrageFormState>
  events: RundenEventOption[]
}

export function UmfragrundEventsEditor({ action, events }: Props) {
  const [state, formAction, pending] = useActionState(action, {})
  const [offen, setOffen] = useState(false)
  const [ausgewaehlt, setAusgewaehlt] = useState<Set<string>>(
    () => new Set(events.filter((e) => e.inRunde).map((e) => e.id)),
  )

  const fehlende = events.filter((e) => !e.inRunde)
  const nachzuegler = fehlende.filter((e) => e.neuerAlsRunde)

  function umschalten(id: string) {
    setAusgewaehlt((vorher) => {
      const neu = new Set(vorher)
      if (neu.has(id)) neu.delete(id)
      else neu.add(id)
      return neu
    })
  }

  function alleUebernehmen() {
    setAusgewaehlt(new Set(events.map((e) => e.id)))
    setOffen(true)
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 flex-wrap">
        <Button type="button" variant="outline" size="sm" onClick={() => setOffen((o) => !o)}>
          {offen ? 'Zuordnung schließen' : 'Events zuordnen'}
        </Button>
        {nachzuegler.length > 0 && !offen && (
          <Button type="button" variant="ghost" size="sm" onClick={alleUebernehmen}>
            {nachzuegler.length} neue{nachzuegler.length === 1 ? 's' : ''} Event
            {nachzuegler.length === 1 ? '' : 's'} übernehmen
          </Button>
        )}
      </div>

      {fehlende.length > 0 && !offen && (
        <p className="text-xs text-amber-700">
          ⚠ {fehlende.length} kommende{fehlende.length === 1 ? 's' : ''} Event
          {fehlende.length === 1 ? '' : 's'} {fehlende.length === 1 ? 'gehört' : 'gehören'} nicht
          zu dieser Runde und {fehlende.length === 1 ? 'wird' : 'werden'} deshalb nicht abgefragt.
        </p>
      )}

      {offen && (
        <form action={formAction} className="space-y-3">
          {state.error && (
            <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>
          )}

          <div className="rounded-lg border bg-card divide-y max-h-96 overflow-y-auto">
            {events.length === 0 ? (
              <p className="px-4 py-3 text-sm text-muted-foreground italic">
                Keine kommenden Events vorhanden.
              </p>
            ) : (
              events.map((event) => (
                <label
                  key={event.id}
                  className="flex items-center gap-3 px-4 py-2.5 cursor-pointer hover:bg-muted/50"
                >
                  <input
                    type="checkbox"
                    name="eventIds"
                    value={event.id}
                    checked={ausgewaehlt.has(event.id)}
                    onChange={() => umschalten(event.id)}
                    className="h-4 w-4 rounded border-zinc-300 accent-primary"
                  />
                  <span className="w-28 shrink-0 text-sm text-muted-foreground">
                    {event.datumFormatiert}
                  </span>
                  <span className="w-14 shrink-0 text-sm text-muted-foreground">
                    {event.zeitFormatiert}
                  </span>
                  <span className="text-sm font-medium">{event.titel}</span>
                  {event.neuerAlsRunde && !event.inRunde && (
                    <Badge variant="outline" className="text-xs font-normal">
                      neu
                    </Badge>
                  )}
                  <span className="ml-auto flex flex-wrap gap-1.5 shrink-0">
                    {event.slots.map((s) => (
                      <Badge key={s.rolleName} variant="secondary" className="text-xs font-normal">
                        {s.rolleName} ×{s.anzahl}
                      </Badge>
                    ))}
                  </span>
                </label>
              ))
            )}
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <Button type="submit" size="sm" disabled={pending || ausgewaehlt.size === 0}>
              {pending ? 'Speichern…' : 'Zuordnung speichern'}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() =>
                setAusgewaehlt(
                  ausgewaehlt.size === events.length
                    ? new Set()
                    : new Set(events.map((e) => e.id)),
                )
              }
            >
              {ausgewaehlt.size === events.length ? 'Alle abwählen' : 'Alle auswählen'}
            </Button>
            <span className="text-xs text-muted-foreground">
              {ausgewaehlt.size} von {events.length} ausgewählt
            </span>
          </div>
        </form>
      )}
    </div>
  )
}
