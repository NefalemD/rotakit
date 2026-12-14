'use client'

import { useActionState } from 'react'
import { Button } from '@/components/ui/button'
import type { EmailVersandResult } from '@/lib/actions/email'

type Props = {
  action: (
    prevState: EmailVersandResult,
    formData: FormData,
  ) => Promise<EmailVersandResult>
  label: string
  variant?: 'default' | 'outline'
}

const initialState: EmailVersandResult = {}

export function EmailButton({ action, label, variant = 'outline' }: Props) {
  const [state, formAction, pending] = useActionState(action, initialState)

  return (
    <div className="space-y-2">
      <form action={formAction}>
        <Button type="submit" variant={variant} size="sm" disabled={pending}>
          {pending ? 'Wird gesendet…' : `✉ ${label}`}
        </Button>
      </form>

      {state.gesendet !== undefined && (
        <p className="text-xs text-green-700">
          ✓ {state.gesendet} E-Mail{state.gesendet !== 1 ? 's' : ''} gesendet
          {state.fehlgeschlagen && state.fehlgeschlagen.length > 0
            ? `, ${state.fehlgeschlagen.length} fehlgeschlagen`
            : ''}
        </p>
      )}
      {state.fehlgeschlagen && state.fehlgeschlagen.length > 0 && (
        <ul className="text-xs text-red-600 space-y-0.5">
          {state.fehlgeschlagen.map((f, i) => (
            <li key={i}>✕ {f}</li>
          ))}
        </ul>
      )}
      {state.error && <p className="text-xs text-amber-700">⚠ {state.error}</p>}
    </div>
  )
}
