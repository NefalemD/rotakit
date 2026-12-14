'use client'

import { useActionState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import type { PersonFormState } from '@/lib/actions/personen'

export type RolleOption = {
  id: string
  name: string
}

type DefaultValues = {
  name: string
  email: string
  praeferenzRolleId: string | null
  qualifikationen: string[]
}

type Props = {
  action: (prevState: PersonFormState, formData: FormData) => Promise<PersonFormState>
  rollen: RolleOption[]
  defaultValues?: DefaultValues
}

export function PersonForm({ action, rollen, defaultValues }: Props) {
  const [state, formAction, pending] = useActionState(action, {})
  const rollenLabelMap = new Map(rollen.map((r) => [r.id, `Lieber ${r.name}`]))

  return (
    <form action={formAction} className="space-y-6 max-w-lg">
      {state.error && (
        <p className="rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">{state.error}</p>
      )}

      <div className="space-y-2">
        <Label htmlFor="name">Name</Label>
        <Input
          id="name"
          name="name"
          placeholder="Max Mustermann"
          defaultValue={defaultValues?.name}
          required
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="email">E-Mail</Label>
        <Input
          id="email"
          name="email"
          type="email"
          placeholder="max@beispiel.de"
          defaultValue={defaultValues?.email}
          required
        />
      </div>

      <div className="space-y-3">
        <Label>Rollen / Qualifikationen</Label>
        <p className="text-xs text-muted-foreground">Welche Aufgaben kann diese Person übernehmen?</p>
        <div className="flex flex-wrap gap-4">
          {rollen.map((r) => (
            <div key={r.id} className="flex items-center gap-2">
              <Checkbox
                id={`qual-${r.id}`}
                name="qualifikationen"
                value={r.id}
                defaultChecked={defaultValues?.qualifikationen.includes(r.id)}
              />
              <Label htmlFor={`qual-${r.id}`} className="font-normal cursor-pointer">
                {r.name}
              </Label>
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="praeferenzRolleId">Rollenpräferenz</Label>
        <p className="text-xs text-muted-foreground">Welche Rolle macht diese Person am liebsten?</p>
        <Select name="praeferenzRolleId" defaultValue={defaultValues?.praeferenzRolleId ?? '__KEINE__'}>
          <SelectTrigger id="praeferenzRolleId" className="w-56">
            <SelectValue>
              {(val) =>
                val && val !== '__KEINE__'
                  ? (rollenLabelMap.get(val as string) ?? 'Keine Präferenz')
                  : 'Keine Präferenz'
              }
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__KEINE__">Keine Präferenz</SelectItem>
            {rollen.map((r) => (
              <SelectItem key={r.id} value={r.id}>
                Lieber {r.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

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
