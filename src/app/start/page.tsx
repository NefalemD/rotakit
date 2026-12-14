import Link from 'next/link'
import { StartForm } from './start-form'

export default function StartPage() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-1">
          <p className="text-xs text-muted-foreground uppercase tracking-wide font-medium">
            RotaKit
          </p>
          <h1 className="text-2xl font-bold">Neues Team anlegen</h1>
          <p className="text-sm text-muted-foreground">
            Starte sofort mit einer passenden Vorlage — das erste Quartal (90 Tage) ist kostenlos.
          </p>
        </div>

        <StartForm />

        <p className="text-center text-xs text-muted-foreground">
          Bereits registriert?{' '}
          <Link href="/login" className="underline underline-offset-4 hover:text-foreground">
            Zum Admin-Login
          </Link>
        </p>
      </div>
    </div>
  )
}
