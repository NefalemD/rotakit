# RotaKit

Faire, schlanke Dienstplanung für Technik-Teams, Kirchengemeinden und Vereine — Open Source (AGPL-3.0) und als gehostetes Mini-SaaS.

## Features

- **Passwortlos für Ehrenamtliche:** Personalisierte Magic-Links für Verfügbarkeits-Umfragen, „Meine Dienste“ und `.ics`-Kalender-Abo (`webcal://`).
- **Flexible Rollen:** Beliebige Rollen pro Organisation (z. B. *Ton*, *Beamer*, *Ordner*, *Kaffee*, *Aufbau*) inkl. Mehrfachbesetzung (`anzahl > 1`).
- **Fairer Auto-Scheduler:** Reine Funktion mit Scoring für Fairness, Back-to-Back-Vermeidung und Rollenpräferenzen.
- **Multi-Tenant & Admin-Magic-Link:** Mehrere Teams und mehrere Admins pro Organisation ohne geteilte Passwörter.
- **Onboarding-Vorlagen:** Sofort startklar für *Technik-Team (Kirchengemeinde)*, *Gottesdienst-Team* oder *Verein / Ehrenamt*.

## Tech-Stack

- Next.js 16 (App Router) + TypeScript
- Prisma 7 + Neon PostgreSQL (`@prisma/adapter-neon`)
- Resend Batch-API (E-Mail-Versand)
- Tailwind CSS v4 + shadcn/ui
- Vitest

## Lokaler Start (Self-Hosting & Entwicklung)

```bash
cp .env.example .env
# DATABASE_URL, DIRECT_URL und ADMIN_SESSION_SECRET in .env setzen

npm install
npx prisma db push
npx tsx prisma/seed.ts
npm run dev
```

Ohne `RESEND_API_KEY` werden Admin-Login-Links direkt im Server-Log (und im Dev-Modus im Browser) angezeigt.

## Lizenz

Veröffentlicht unter der **GNU Affero General Public License v3.0 (AGPL-3.0)**.
