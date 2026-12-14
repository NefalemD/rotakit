'use client'

import { useActionState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ROLLEN_FARBEN_LISTE } from '@/lib/rollen-farben'
import type { RolleFormState } from '@/lib/actions/rollen'

type Props = {
  action: (prevState: RolleFormState, formData: FormData) => Promise<RolleFormState>
}

export function RollenCreateForm({ action }: Props) {
  const [state, formAction, pending] = useActionState(action, {})

  return (
    <form action={formAction} className="space-y-4">
      {state.error && (
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>
      )}
      {state.success && (
        <p className="rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          Rolle wurde angelegt.
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-1.5">
          <Label htmlFor="rolle-name">Name</Label>
          <Input id="rolle-name" name="name" placeholder="z. B. Livestream" required />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="rolle-farbe">Farbe</Label>
          <select
            id="rolle-farbe"
            name="farbe"
            defaultValue="blue"
            className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm"
          >
            {ROLLEN_FARBEN_LISTE.map((f) => (
              <option key={f.id} value={f.id}>
                {f.label}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="rolle-anzahl">Standard-Anzahl / Event</Label>
          <Input
            id="rolle-anzahl"
            name="standardAnzahl"
            type="number"
            min={0}
            max={20}
            defaultValue={1}
          />
        </div>
      </div>

      <Button type="submit" disabled={pending}>
        {pending ? 'Wird angelegt…' : 'Rolle hinzufügen'}
      </Button>
    </form>
  )
}
