'use client'

import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils'

// Theme switcher placed inside the sidebar rather than floating over content.
const THEMES = [
  { id: 'warm', label: 'Warm', hint: 'Amber, ruhig' },
  { id: 'bunt', label: 'Bunt', hint: 'Amber + Korall, lebendiger' },
] as const

const VALID = new Set<string>(THEMES.map((t) => t.id))

function anwenden(id: string) {
  // "warm" is the :root default and does not need a data attribute
  if (id === 'bunt') document.documentElement.dataset.theme = 'bunt'
  else delete document.documentElement.dataset.theme
}

export function ThemeSwitcher() {
  const [theme, setTheme] = useState<string>('warm')

  useEffect(() => {
    const gespeichert = localStorage.getItem('rotakit-theme')
    const initial = gespeichert && VALID.has(gespeichert) ? gespeichert : 'warm'
    setTheme(initial)
    anwenden(initial)
    localStorage.setItem('rotakit-theme', initial)
  }, [])

  function waehlen(id: string) {
    setTheme(id)
    anwenden(id)
    localStorage.setItem('rotakit-theme', id)
  }

  return (
    <div className="space-y-1.5">
      <p className="px-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
        Design
      </p>
      <div className="flex gap-1 rounded-lg border bg-background/60 p-1">
        {THEMES.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => waehlen(t.id)}
            title={t.hint}
            className={cn(
              'flex-1 rounded-md px-2 py-1 text-xs font-medium transition-colors',
              theme === t.id
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:bg-muted',
            )}
          >
            {t.label}
          </button>
        ))}
      </div>
    </div>
  )
}
