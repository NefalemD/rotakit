# Architektur: RotaKit

Dieses Dokument hält die grundlegenden Architekturentscheidungen von **RotaKit** fest.

---

## Zweck

Mandantenfähige Web-App zur fairen Dienstplanung für Technik-Teams, Kirchengemeinden und Vereine (Open Source unter AGPL-3.0 + gehostetes Mini-SaaS).

Kern-Zyklus pro Organisation:
1. Admin definiert flexible Rollen (z. B. Ton, Beamer, Ordner, Kaffee) und Veranstaltungen (Serien oder Quartals-Generator)
2. Umfragerunde: Teammitglieder antworten ohne Passwort per personalisiertem Magic-Link (Ja / Nein / Vielleicht)
3. Auto-Scheduler (reine Funktion) erstellt fairen Vorschlag; Admin prüft, passt bei Bedarf an und bestätigt
4. Teammitglieder erhalten den Dienstplan per Mail + persönlichem `.ics`-Kalender-Abo (`webcal://`)

---

## Stack

| Schicht | Wahl |
|---|---|
| Framework | Next.js 16 (App Router, `src/proxy.ts`) + TypeScript |
| Datenbank | PostgreSQL via Neon (EU Frankfurt empfohlen) |
| ORM | Prisma 7 (`@prisma/adapter-neon`) |
| Auth | Passwortloser Admin-Magic-Link (HMAC-SHA256 Cookie) + Team-Magic-Links (180 Tage) |
| Mail | Resend Batch-API (zentral verifizierte Domain + Org-`Reply-To`) |
| UI | Tailwind CSS v4 + shadcn/ui |
| Tests | Vitest |

---

## Multi-Tenant-Datenmodell

- `Organisation` (`slug`, `name`, `standardEventTitel`, `standardUhrzeit`, `standardVorlaufMinuten`, `zeitzone`, `replyToEmail`, `plan`, `trialBis`, `istDemo`)
- `Rolle` (`organisationId`, `name`, `farbe`, `standardAnzahl`, `sortierung`, `aktiv`) — ersetzt feste Enums
- `Person` (`@@unique([organisationId, email])`, `praeferenzRolleId`) & `PersonQualifikation` (`@@id([personId, rolleId])`)
- `EventSerie`, `Event`, `EventSlot` (`@@unique([eventId, rolleId])`, `anzahl`)
- `Umfragerunde`, `UmfragrundEvent`, `Verfuegbarkeit`
- `Zuteilung` (`@@unique([eventId, personId])` — erlaubt Mehrfachbesetzung `anzahl > 1` pro Rolle und verhindert Doppelbelegung derselben Person am selben Event)
- `AdminUser`, `AdminMitgliedschaft` (`OWNER` / `ADMIN`), `AdminLoginToken` (SHA-256-Hash, 15 Min. TTL, einmalig)
- `TeamLink` (`organisationId @unique`) & `MagicLinkToken`

### Mandanten-Isolation

Alle Admin-Routen laufen unter `/admin/[slug]/...` und prüfen über `requireOrgAdmin(slug)` sowohl die signierte Admin-Session als auch die `AdminMitgliedschaft`. Sämtliche Queries und Mutationen filtern konsequent nach `organisationId`.

---

## Routing

- `/` — Landingpage (bei `APP_MODE=selfhost` Redirect auf `/admin`)
- `/start` — Self-Service-Onboarding mit 3 Vorlagen (*Technik-Team*, *Gottesdienst-Team*, *Verein / Ehrenamt*) & 90 Tagen Trial
- `/login` & `/auth/verify` — Passwortloser Admin-Magic-Link
- `/admin` — Redirect auf die Standard-Org (oder Team-Auswahl bei mehreren Mitgliedschaften)
- `/admin/[slug]/...` — `personen`, `rollen`, `events`, `umfragen`, `planung`, `einstellungen`
- `/umfrage/[umfragerundId]/[token]`, `/dienste/[token]`, `/api/dienste/[token]/kalender`, `/team/[shareToken]` — Öffentliche Token-Routen mit automatischer Organisations-Zuordnung
