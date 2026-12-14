'use client'

import { useFormStatus } from 'react-dom'
import { Button } from '@/components/ui/button'

type Props = {
  /** Confirmation dialog text describing the irreversible action. */
  frage: string
  label: string
  pendingLabel?: string
  variant?: 'default' | 'outline' | 'ghost' | 'destructive'
  size?: 'default' | 'sm'
  className?: string
}

/**
 * Submit button for destructive server actions. Prompts for confirmation
 * before submitting and shows a pending label while running.
 */
export function ConfirmButton({
  frage,
  label,
  pendingLabel = 'Wird gelöscht…',
  variant = 'outline',
  size = 'default',
  className,
}: Props) {
  const { pending } = useFormStatus()

  return (
    <Button
      type="submit"
      variant={variant}
      size={size}
      className={className}
      disabled={pending}
      onClick={(e) => {
        if (!window.confirm(frage)) e.preventDefault()
      }}
    >
      {pending ? pendingLabel : label}
    </Button>
  )
}
