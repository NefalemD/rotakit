'use client'

import { useActionState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { EinstellungenState } from '@/lib/actions/einstellungen'

type OrgDefaults = {
  name: string
  standardEventTitel: string
  standardUhrzeit: string
  standardVorlaufMinuten: number
  replyToEmail: string
}

export function OrgEinstellungenForm({
  action,
  defaultValues,
}: {
  action: (prevState: EinstellungenState, formData: FormData) => Promise<EinstellungenState>
  defaultValues: OrgDefaults
}) {
  const [state, formAction, pending] = useActionState(action, {})

  return (
    <form action={formAction} className="space-y-4">
      {state.error && <p className="text-sm text-red-600">{state.error}</p>}
      {state.success && <p className="text-sm text-emerald-600">{state.success}</p>}

      <div className="space-y-1.5">
        <Label htmlFor="org-name">Team- / Gemeindename</Label>
        <Input id="org-name" name="name" defaultValue={defaultValues.name} required />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-1.5">
          <Label htmlFor="org-event-titel">Standard-Event-Titel</Label>
          <Input
            id="org-event-titel"
            name="standardEventTitel"
            defaultValue={defaultValues.standardEventTitel}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="org-uhrzeit">Standard-Beginn</Label>
          <Input
            id="org-uhrzeit"
            name="standardUhrzeit"
            type="time"
            defaultValue={defaultValues.standardUhrzeit}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="org-vorlauf">Standard-Vorlauf (Min.)</Label>
          <Input
            id="org-vorlauf"
            name="standardVorlaufMinuten"
            type="number"
            min={0}
            max={600}
            step={15}
            defaultValue={defaultValues.standardVorlaufMinuten}
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="org-replyto">Reply-To E-Mail-Adresse(n)</Label>
        <Input
          id="org-replyto"
          name="replyToEmail"
          placeholder="admin1@gemeinde.de, admin2@gemeinde.de"
          defaultValue={defaultValues.replyToEmail}
        />
        <p className="text-xs text-muted-foreground">
          Antworten eurer Teammitglieder auf Umfrage- und Dienstplan-Mails gehen an diese Adresse(n).
        </p>
      </div>

      <Button type="submit" disabled={pending}>
        {pending ? 'Speichern…' : 'Einstellungen speichern'}
      </Button>
    </form>
  )
}

export function AdminEinladenForm({
  action,
}: {
  action: (prevState: EinstellungenState, formData: FormData) => Promise<EinstellungenState>
}) {
  const [state, formAction, pending] = useActionState(action, {})

  return (
    <form action={formAction} className="space-y-3 pt-2 border-t">
      <p className="text-sm font-medium">Weiteren Admin einladen</p>
      {state.error && <p className="text-sm text-red-600">{state.error}</p>}
      {state.success && <p className="text-sm text-emerald-600">{state.success}</p>}

      <div className="grid gap-3 sm:grid-cols-2">
        <Input name="name" placeholder="Name (optional)" />
        <Input name="email" type="email" required placeholder="kollege@gemeinde.de" />
      </div>

      <Button type="submit" variant="outline" size="sm" disabled={pending}>
        {pending ? 'Wird eingeladen…' : 'Admin hinzufügen & Login-Link senden'}
      </Button>
    </form>
  )
}
