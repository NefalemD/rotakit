import { Suspense } from 'react'
import Link from 'next/link'
import { LoginForm } from './login-form'

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-sm space-y-6">
        <div className="text-center space-y-1">
          <p className="text-xs text-muted-foreground uppercase tracking-wide font-medium">
            RotaKit
          </p>
          <h1 className="text-2xl font-bold">Admin-Login</h1>
          <p className="text-sm text-muted-foreground">
            Passwortlos per Magic-Link an deine E-Mail-Adresse.
          </p>
        </div>

        <Suspense fallback={null}>
          <LoginForm />
        </Suspense>

        <p className="text-center text-xs text-muted-foreground">
          Noch kein Team angelegt?{' '}
          <Link href="/start" className="underline underline-offset-4 hover:text-foreground">
            Kostenlos starten (90 Tage)
          </Link>
        </p>
      </div>
    </div>
  )
}
