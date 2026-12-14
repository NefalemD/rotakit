'use client'

import { useActionState, useState } from 'react'
import { registerOrganisation, type RegisterState } from '@/lib/actions/admin-auth'
import { ORG_VORLAGEN_LISTE, type OrgVorlageId } from '@/lib/templates'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

const initialState: RegisterState = {}

export function StartForm() {
  const [state, formAction, pending] = useActionState(registerOrganisation, initialState)
  const [vorlage, setVorlage] = useState<OrgVorlageId>('kirche-technik')

  if (state.sent) {
    return (
      <div className="rounded-xl border bg-card p-6 space-y-3 text-sm">
        <p className="font-semibold">Team angelegt — prüfe dein Postfach</p>
        <p className="text-muted-foreground">
          Wir haben dir einen einmaligen Anmeldelink geschickt. Klicke darauf, um direkt in deinen
          Adminbereich zu starten.
        </p>
        {state.devLink && (
          <div className="rounded-lg bg-muted p-3 space-y-1">
            <p className="text-xs font-medium">Lokaler Dev-Link (kein RESEND_API_KEY):</p>
            <a href={state.devLink} className="text-xs underline break-all text-primary">
              {state.devLink}
            </a>
          </div>
        )}
      </div>
    )
  }

  return (
    <form action={formAction} className="rounded-xl border bg-card p-6 space-y-5">
      <div className="space-y-2">
        <Label htmlFor="orgName">Gemeinde- oder Teamname</Label>
        <Input
          id="orgName"
          name="orgName"
          required
          autoFocus
          placeholder="z. B. Technik-Team Christusgemeinde"
        />
      </div>

      <div className="space-y-2">
        <Label>Vorlage wählen</Label>
        <input type="hidden" name="vorlage" value={vorlage} />
        <div className="grid gap-2">
          {ORG_VORLAGEN_LISTE.map((v) => {
            const aktiv = v.id === vorlage
            return (
              <button
                key={v.id}
                type="button"
                onClick={() => setVorlage(v.id)}
                className={`text-left rounded-lg border p-3 transition-colors ${
                  aktiv
                    ? 'border-primary bg-primary/5'
                    : 'border-border hover:bg-muted/50'
                }`}
              >
                <p className="text-sm font-medium">{v.titel}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{v.beschreibung}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Rollen: {v.rollen.map((r) => `${r.name} (${r.standardAnzahl}×)`).join(' · ')}
                </p>
              </button>
            )
          })}
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="adminName">Dein Name (optional)</Label>
        <Input id="adminName" name="adminName" placeholder="Max Mustermann" />
      </div>

      <div className="space-y-2">
        <Label htmlFor="adminEmail">Deine Admin-E-Mail</Label>
        <Input
          id="adminEmail"
          name="adminEmail"
          type="email"
          required
          placeholder="admin@gemeinde.de"
        />
      </div>

      {state.error && <p className="text-sm text-red-600">{state.error}</p>}

      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? 'Wird angelegt…' : 'Team erstellen & Login-Link senden'}
      </Button>
    </form>
  )
}
