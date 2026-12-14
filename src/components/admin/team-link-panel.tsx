'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'

type Props = {
  teamUrl: string | null
  generiereAction: () => Promise<void>
  widerrufeAction: () => Promise<void>
}

export function TeamLinkPanel({ teamUrl, generiereAction, widerrufeAction }: Props) {
  const [kopiert, setKopiert] = useState(false)

  async function kopieren() {
    if (!teamUrl) return
    await navigator.clipboard.writeText(teamUrl)
    setKopiert(true)
    setTimeout(() => setKopiert(false), 2000)
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3 flex-wrap">
        <h2 className="font-medium text-sm text-zinc-500 uppercase tracking-wide">Team-Link</h2>
        <div className="flex gap-2 ml-auto">
          <form action={generiereAction}>
            <Button type="submit" variant="outline" size="sm">
              {teamUrl ? 'Link neu generieren' : 'Link generieren'}
            </Button>
          </form>
          {teamUrl && (
            <form action={widerrufeAction}>
              <Button type="submit" variant="ghost" size="sm" className="text-red-500 hover:text-red-700 hover:bg-red-50">
                Widerrufen
              </Button>
            </form>
          )}
        </div>
      </div>

      {teamUrl ? (
        <div className="rounded-xl border bg-white p-4 space-y-3">
          <p className="text-xs text-zinc-500">
            Dieser Link gibt <strong>nur-lesenden</strong> Zugriff auf den Dienstplan für alle.
            Teile ihn z.B. per WhatsApp oder E-Mail mit dem gesamten Team.
          </p>
          <div className="flex items-center gap-2">
            <code className="flex-1 rounded-md bg-zinc-50 border px-3 py-1.5 text-xs text-zinc-700 truncate font-mono">
              {teamUrl}
            </code>
            <Button type="button" variant="outline" size="sm" onClick={kopieren}>
              {kopiert ? '✓ Kopiert' : 'Kopieren'}
            </Button>
          </div>
          <a
            href={teamUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-zinc-400 hover:text-zinc-700 underline underline-offset-2"
          >
            Link öffnen →
          </a>
        </div>
      ) : (
        <p className="text-sm text-zinc-400 italic">
          Noch kein Team-Link generiert. Klicke auf „Link generieren".
        </p>
      )}
    </div>
  )
}
