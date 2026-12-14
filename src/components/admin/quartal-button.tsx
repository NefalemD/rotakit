'use client'

import { useActionState, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { QuartalsGenerierungResult } from '@/lib/actions/events'

const WOCHENTAGE = [
  { value: '0', label: 'Sonntag' },
  { value: '1', label: 'Montag' },
  { value: '2', label: 'Dienstag' },
  { value: '3', label: 'Mittwoch' },
  { value: '4', label: 'Donnerstag' },
  { value: '5', label: 'Freitag' },
  { value: '6', label: 'Samstag' },
]

type Props = {
  action: (
    prevState: QuartalsGenerierungResult | null,
    formData: FormData,
  ) => Promise<QuartalsGenerierungResult>
  standardTitel: string
  standardUhrzeit: string
  standardVorlaufMinuten: number
}

export function QuartalsButton({
  action,
  standardTitel,
  standardUhrzeit,
  standardVorlaufMinuten,
}: Props) {
  const [state, formAction, pending] = useActionState(action, null)
  const [offen, setOffen] = useState(false)

  return (
    <div className="relative">
      <Button type="button" variant="outline" onClick={() => setOffen((o) => !o)}>
        + Quartalstermine generieren
      </Button>

      {offen && (
        <div className="absolute right-0 z-20 mt-2 w-80 rounded-xl border bg-card p-4 shadow-lg">
          <form action={formAction} className="space-y-3">
            <p className="text-xs text-muted-foreground">
              Legt wöchentliche Termine für das nächste Quartal mit euren aktiven Standard-Rollen
              an. Bereits belegte Tage werden übersprungen.
            </p>

            <div className="space-y-1.5">
              <Label htmlFor="quartal-titel" className="text-xs">
                Titel
              </Label>
              <Input id="quartal-titel" name="titel" defaultValue={standardTitel} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="quartal-wochentag" className="text-xs">
                Wochentag
              </Label>
              <select
                id="quartal-wochentag"
                name="wochentag"
                defaultValue="0"
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm"
              >
                {WOCHENTAGE.map((w) => (
                  <option key={w.value} value={w.value}>
                    {w.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="quartal-zeit" className="text-xs">
                  Beginn
                </Label>
                <Input
                  id="quartal-zeit"
                  name="zeit"
                  type="time"
                  defaultValue={standardUhrzeit}
                  className="w-28"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="quartal-vorlauf" className="text-xs">
                  Vorlauf (Min.)
                </Label>
                <Input
                  id="quartal-vorlauf"
                  name="vorlaufMinuten"
                  type="number"
                  min={0}
                  max={600}
                  step={15}
                  defaultValue={standardVorlaufMinuten}
                  className="w-24"
                />
              </div>
            </div>

            <Button type="submit" size="sm" disabled={pending} className="w-full">
              {pending ? 'Wird generiert…' : 'Termine anlegen'}
            </Button>

            {state?.error && <p className="text-xs text-red-600">{state.error}</p>}
            {state && !state.error && (
              <p className="text-xs text-muted-foreground">
                {state.quartalLabel}: {state.erstellt} neu angelegt
                {state.uebersprungen > 0 ? `, ${state.uebersprungen} bereits vorhanden` : ''}
              </p>
            )}
          </form>
        </div>
      )}
    </div>
  )
}
