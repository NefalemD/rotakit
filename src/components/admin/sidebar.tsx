'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  Users,
  Calendar,
  ClipboardList,
  LayoutDashboard,
  Tags,
  Settings,
  LogOut,
  Menu,
  X,
} from 'lucide-react'
import { logout } from '@/lib/actions/admin-auth'
import { ThemeSwitcher } from '@/components/theme-switcher'
import { cn } from '@/lib/utils'

type Props = {
  orgSlug: string
  orgName: string
  hatMehrereOrgs?: boolean
}

export function AdminSidebar({ orgSlug, orgName, hatMehrereOrgs = false }: Props) {
  const pathname = usePathname()
  const [offen, setOffen] = useState(false)

  const base = `/admin/${orgSlug}`
  const navItems = [
    { href: `${base}/personen`, label: 'Personen', icon: Users },
    { href: `${base}/rollen`, label: 'Rollen', icon: Tags },
    { href: `${base}/events`, label: 'Events', icon: Calendar },
    { href: `${base}/umfragen`, label: 'Umfragen', icon: ClipboardList },
    { href: `${base}/planung`, label: 'Planung', icon: LayoutDashboard },
    { href: `${base}/einstellungen`, label: 'Einstellungen', icon: Settings },
  ]

  useEffect(() => {
    setOffen(false)
  }, [pathname])

  return (
    <>
      <header className="flex h-14 shrink-0 items-center gap-3 border-b bg-sidebar px-4 md:hidden">
        <button
          type="button"
          onClick={() => setOffen(true)}
          aria-label="Menü öffnen"
          className="rounded-md p-1.5 text-muted-foreground hover:bg-sidebar-accent/60"
        >
          <Menu className="h-5 w-5" />
        </button>
        <Marke orgName={orgName} />
      </header>

      {offen && (
        <button
          type="button"
          aria-label="Menü schließen"
          onClick={() => setOffen(false)}
          className="fixed inset-0 z-40 bg-black/40 md:hidden"
        />
      )}

      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r bg-sidebar transition-transform duration-200',
          offen ? 'translate-x-0' : '-translate-x-full',
          'md:static md:z-auto md:w-56 md:translate-x-0',
        )}
      >
        <div className="flex h-14 shrink-0 items-center justify-between gap-2 border-b px-4">
          <Marke orgName={orgName} />
          <button
            type="button"
            onClick={() => setOffen(false)}
            aria-label="Menü schließen"
            className="rounded-md p-1 text-muted-foreground hover:bg-sidebar-accent/60 md:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex flex-col gap-1 overflow-y-auto p-2">
          {navItems.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={cn(
                'flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors',
                pathname.startsWith(href)
                  ? 'bg-sidebar-accent font-medium text-sidebar-accent-foreground'
                  : 'text-muted-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground',
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {label}
            </Link>
          ))}
        </nav>

        <div className="mt-auto space-y-2 border-t p-2">
          {hatMehrereOrgs && (
            <Link
              href="/admin"
              className="block rounded-md px-3 py-1.5 text-xs text-muted-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground"
            >
              ⇄ Team wechseln
            </Link>
          )}
          <ThemeSwitcher />
          <form action={logout}>
            <button
              type="submit"
              className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground"
            >
              <LogOut className="h-4 w-4 shrink-0" />
              Abmelden
            </button>
          </form>
        </div>
      </aside>
    </>
  )
}

function Marke({ orgName }: { orgName: string }) {
  const initial = orgName.trim().charAt(0).toUpperCase() || 'R'
  return (
    <span className="flex min-w-0 items-center gap-2">
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-primary text-xs font-bold text-primary-foreground">
        {initial}
      </span>
      <span className="truncate text-sm font-semibold tracking-tight">{orgName}</span>
    </span>
  )
}
