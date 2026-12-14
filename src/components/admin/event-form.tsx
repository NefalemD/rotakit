'use client'

import { useActionState, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import type { EventFormState } from '@/lib/actions/events'

const WIEDERHOLUNG_LABELS: Record<string, string> = {
  EINMALIG: 'Einmaliger Termin',
  WOECHENTLICH: 'Wöchentlich',
  ZWEIWOECHENTLICH: 'Alle 2 Wochen',
  MONATLICH: 'Monatlich',
}

export type EventRolleInput = {
  id: string
  name: string
  standardAnzahl: number
}

type DefaultValues = {
  titel: string
  datum?: string // YYYY-MM-DD
  zeit: string // HH:MM
  vorlaufMinuten: number
  slots: Record<string, number> // rolleId -> anzahl
}

type Props = {
  action: (prevState: EventFormState, formData: FormData) => Promise<EventFormState>
  rollen: EventRolleInput[]
  defaultValues: DefaultValues
  mode?: 'create' | 'edit'
}

export function EventForm({ action, rollen, defaultValues, mode = 'create' }: Props) {
  const [state, formAction, pending] = useActionState(action, {})
  const [wiederholung, setWiederholung] = useState('EINMALIG')

  const istSerie = wiederholung !== 'EINMALIG'

  return (
    <form action={formAction} className="space-y-6 max-w-lg">
      {state.error && (
        <p className="rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">{state.error}</p>
      )}

      <div className="space-y-2">
        <Label htmlFor="titel">Titel</Label>
        <Input
          id="titel"
          name="titel"
          placeholder={defaultValues.titel}
          defaultValue={defaultValues.titel}
        />
      </div>

      <div className="flex gap-4">
        <div className="space-y-2">
          <Label htmlFor="datum">Datum</Label>
          <Input
            id="datum"
            name="datum"
            type="date"
            defaultValue={defaultValues.datum}
            className="w-44"
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="zeit">Beginn</Label>
          <Input
            id="zeit"
            name="zeit"
            type="time"
            defaultValue={defaultValues.zeit}
            className="w-32"
            required
          />
        </div>
      </div>
      <p className="text-xs text-muted-foreground -mt-4">
        Beginn der Veranstaltung selbst — nicht der Dienstbeginn.
      </p>

      <div className="space-y-2">
        <Label htmlFor="vorlaufMinuten">Dienstbeginn (Minuten vorher)</Label>
        <Input
          id="vorlaufMinuten"
          name="vorlaufMinuten"
          type="number"
          min={0}
          max={600}
          step={15}
          defaultValue={defaultValues.vorlaufMinuten}
          className="w-24"
        />
        <p className="text-xs text-muted-foreground">
          Wie lange vorher das Team da sein muss. Wird im Kalender-Export (.ics) vorangestellt.
        </p>
      </div>

      <div className="space-y-3">
        <Label>Benötigte Rollen</Label>
        <p className="text-xs text-muted-foreground">
          Wie viele Personen werden je Rolle gebraucht? 0 = nicht benötigt.
        </p>
        <div className="flex flex-wrap gap-6">
          {rollen.map((r) => (
            <div key={r.id} className="space-y-2">
              <Label htmlFor={`slot_${r.id}`} className="font-normal">
                {r.name}
              </Label>
              <Input
                id={`slot_${r.id}`}
                name={`slot_${r.id}`}
                type="number"
                min={0}
                max={20}
                defaultValue={defaultValues.slots[r.id] ?? r.standardAnzahl}
                className="w-20"
              />
            </div>
          ))}
        </div>
      </div>

      {mode === 'create' && (
        <div className="space-y-2">
          <Label htmlFor="wiederholung">Wiederholung</Label>
          <Select
            name="wiederholung"
            value={wiederholung}
            onValueChange={(v) => {
              if (v !== null) setWiederholung(v)
            }}
          >
            <SelectTrigger id="wiederholung" className="w-56">
              <SelectValue>
                {(val) => WIEDERHOLUNG_LABELS[val as string] ?? 'Einmaliger Termin'}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="EINMALIG">Einmaliger Termin</SelectItem>
              <SelectItem value="WOECHENTLICH">Wöchentlich</SelectItem>
              <SelectItem value="ZWEIWOECHENTLICH">Alle 2 Wochen</SelectItem>
              <SelectItem value="MONATLICH">Monatlich</SelectItem>
            </SelectContent>
          </Select>
        </div>
      )}

      {mode === 'create' && istSerie && (
        <div className="space-y-2">
          <Label htmlFor="bisDatum">Serie bis (Enddatum)</Label>
          <Input id="bisDatum" name="bisDatum" type="date" className="w-44" required={istSerie} />
          <p className="text-xs text-muted-foreground">
            Es werden Einzeltermine bis zu diesem Datum erzeugt — jeden kannst du später separat
            bearbeiten oder löschen.
          </p>
        </div>
      )}

      <div className="flex gap-3 pt-2">
        <Button type="submit" disabled={pending}>
          {pending ? 'Speichern…' : 'Speichern'}
        </Button>
        <Button type="button" variant="outline" onClick={() => history.back()}>
          Abbrechen
        </Button>
      </div>
    </form>
  )
}
