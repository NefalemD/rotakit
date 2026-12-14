'use client'

import { useActionState } from 'react'
import { useSearchParams } from 'next/navigation'
import { requestAdminLoginLink, type LoginState } from '@/lib/actions/admin-auth'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

const initialState: LoginState = {}

export function LoginForm() {
  const [state, formAction, pending] = useActionState(requestAdminLoginLink, initialState)
  const searchParams = useSearchParams()
  const ziel = searchParams.get('ziel') ?? '/admin'
  const fehler = searchParams.get('fehler')

  if (state.sent) {
    return (
      <div className="rounded-xl border bg-card p-6 space-y-3 text-sm">
        <p className="font-semibold">Login-Link verschickt</p>
        <p className="text-muted-foreground">
          Falls ein Admin-Zugang für diese E-Mail existiert, findest du in wenigen Sekunden einen
          Anmeldelink in deinem Postfach (15 Minuten gültig).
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
    <form action={formAction} className="rounded-xl border bg-card p-6 space-y-4">
      <input type="hidden" name="ziel" value={ziel} />
      {fehler && (
        <p className="text-sm text-red-600">
          {fehler === 'abgelaufen'
            ? 'Der Login-Link ist abgelaufen oder wurde bereits verwendet. Bitte fordere einen neuen an.'
            : 'Ungültiger Login-Link. Bitte fordere einen neuen an.'}
        </p>
      )}
      <div className="space-y-2">
        <Label htmlFor="email">Admin-E-Mail</Label>
        <Input
          id="email"
          name="email"
          type="email"
          autoFocus
          required
          placeholder="admin@gemeinde.de"
        />
      </div>
      {state.error && <p className="text-sm text-red-600">{state.error}</p>}
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? 'Link wird gesendet…' : 'Login-Link anfordern'}
      </Button>
    </form>
  )
}
