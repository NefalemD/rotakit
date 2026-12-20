import Link from 'next/link'
import { redirect } from 'next/navigation'
import { buttonVariants } from '@/components/ui/button'

export default function Home() {
  if (process.env.APP_MODE === 'selfhost') {
    redirect('/admin')
  }

  return (
    <main className="flex flex-1 flex-col items-center justify-center px-6 py-20">
      <div className="max-w-2xl space-y-8 text-center">
        <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
          RotaKit · Open Source (AGPL-3.0) &amp; Serverstandort Frankfurt
        </p>
        <h1 className="text-4xl sm:text-5xl font-bold tracking-tight">
          Faire Dienstplanung ohne Tabellen-Chaos
        </h1>
        <p className="text-lg text-muted-foreground">
          Speziell für Technik-Teams, Kirchengemeinden und Vereine: Ehrenamtliche antworten ohne
          Passwort per Magic-Link, der Auto-Scheduler verteilt fair nach Präferenz und Last, und
          alle erhalten ihren persönlichen Kalender-Feed.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Link href="/start" className={buttonVariants({ size: 'lg' })}>
            Kostenlos starten (90 Tage)
          </Link>
          <Link href="/demo" className={buttonVariants({ variant: 'secondary', size: 'lg' })}>
            Live-Demo testen
          </Link>
          <Link href="/login" className={buttonVariants({ variant: 'outline', size: 'lg' })}>
            Admin-Login
          </Link>
        </div>
        <p className="text-xs text-muted-foreground">
          Danach fair für kleine Teams ab 29&nbsp;€/Jahr — oder kostenlos selbst hosten.
        </p>
      </div>
    </main>
  )
}
