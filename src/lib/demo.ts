import { db } from '@/lib/db/client'
import { ORG_VORLAGEN } from '@/lib/templates'
import crypto from 'crypto'

const DEMO_SLUG = 'demo'
const DEMO_ADMIN_EMAIL = 'demo@rotakit.app'

function nextSunday(weeksOffset: number): Date {
  const now = new Date()
  const day = now.getUTCDay()
  const daysUntilSunday = (7 - day) % 7 || 7
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + daysUntilSunday + weeksOffset * 7, 10, 0, 0))
  return d
}

/**
 * Resets the public demo organization to a clean, realistic state.
 * Used by both the daily cron job and initial seeding.
 */
export async function resetDemoOrganisation() {
  const vorlage = ORG_VORLAGEN['kirche-technik']

  await db.organisation.deleteMany({ where: { slug: DEMO_SLUG } })

  const org = await db.organisation.create({
    data: {
      slug: DEMO_SLUG,
      name: 'Beispielgemeinde Technik',
      standardEventTitel: vorlage.standardEventTitel,
      standardUhrzeit: vorlage.standardUhrzeit,
      standardVorlaufMinuten: vorlage.standardVorlaufMinuten,
      plan: 'FREE_SELFHOSTED',
      istDemo: true,
      rollen: {
        create: [
          { name: 'Ton', farbe: 'blue', standardAnzahl: 1, sortierung: 0 },
          { name: 'Beamer', farbe: 'violet', standardAnzahl: 1, sortierung: 1 },
          { name: 'Livestream', farbe: 'emerald', standardAnzahl: 1, sortierung: 2 },
        ],
      },
      teamLink: {
        create: { token: crypto.randomBytes(24).toString('hex') },
      },
    },
    include: { rollen: true },
  })

  const ton = org.rollen.find((r) => r.name === 'Ton')!
  const beamer = org.rollen.find((r) => r.name === 'Beamer')!
  const stream = org.rollen.find((r) => r.name === 'Livestream')!

  const admin = await db.adminUser.upsert({
    where: { email: DEMO_ADMIN_EMAIL },
    update: { name: 'Demo-Admin' },
    create: { email: DEMO_ADMIN_EMAIL, name: 'Demo-Admin' },
  })

  await db.adminMitgliedschaft.upsert({
    where: {
      adminUserId_organisationId: {
        adminUserId: admin.id,
        organisationId: org.id,
      },
    },
    update: { rolle: 'OWNER' },
    create: {
      adminUserId: admin.id,
      organisationId: org.id,
      rolle: 'OWNER',
    },
  })

  const personenData = [
    { name: 'Anna Weber', email: 'anna@demo.rotakit.app', rollen: [ton.id, beamer.id], pref: ton.id },
    { name: 'Lukas Meyer', email: 'lukas@demo.rotakit.app', rollen: [ton.id, stream.id], pref: stream.id },
    { name: 'Sarah Klein', email: 'sarah@demo.rotakit.app', rollen: [beamer.id], pref: beamer.id },
    { name: 'Tim Hoffmann', email: 'tim@demo.rotakit.app', rollen: [ton.id, beamer.id], pref: null },
    { name: 'Miriam Becker', email: 'miriam@demo.rotakit.app', rollen: [beamer.id, stream.id], pref: stream.id },
  ]

  const personen = await Promise.all(
    personenData.map((p) =>
      db.person.create({
        data: {
          organisationId: org.id,
          name: p.name,
          email: p.email,
          praeferenzRolleId: p.pref,
          qualifikationen: {
            create: p.rollen.map((rolleId) => ({ rolleId })),
          },
        },
      }),
    ),
  )

  const events = await Promise.all(
    [0, 1, 2, 3].map((week) =>
      db.event.create({
        data: {
          organisationId: org.id,
          titel: 'Gottesdienst',
          datum: nextSunday(week),
          vorlaufMinuten: 90,
          slots: {
            create: [
              { rolleId: ton.id, anzahl: 1 },
              { rolleId: beamer.id, anzahl: 1 },
              { rolleId: stream.id, anzahl: 1 },
            ],
          },
        },
      }),
    ),
  )

  const runde = await db.umfragerunde.create({
    data: {
      organisationId: org.id,
      name: 'Nächster Monat (Demo)',
      deadlineAt: nextSunday(0),
      status: 'OFFEN',
      events: {
        create: events.map((e) => ({ eventId: e.id })),
      },
    },
  })

  // Seed realistic survey responses for all demo events
  const statusPattern = ['JA', 'JA', 'VIELLEICHT', 'NEIN'] as const
  await db.verfuegbarkeit.createMany({
    data: events.flatMap((ev, eIdx) =>
      personen.map((p, pIdx) => ({
        personId: p.id,
        eventId: ev.id,
        status: statusPattern[(eIdx + pIdx) % statusPattern.length],
      })),
    ),
  })

  // Pre-assign the first event so the planning view is immediately populated
  await db.zuteilung.createMany({
    data: [
      { eventId: events[0].id, personId: personen[0].id, rolleId: ton.id, status: 'BESTAETIGT', erstelltVon: 'SCHEDULER' },
      { eventId: events[0].id, personId: personen[2].id, rolleId: beamer.id, status: 'BESTAETIGT', erstelltVon: 'SCHEDULER' },
      { eventId: events[0].id, personId: personen[1].id, rolleId: stream.id, status: 'VORSCHLAG_AUTO', erstelltVon: 'SCHEDULER' },
    ],
  })

  return { org, admin, runde }
}

/** Ensures the demo organization exists without resetting existing user changes. */
export async function ensureDemoOrganisation() {
  const existingOrg = await db.organisation.findUnique({ where: { slug: DEMO_SLUG } })
  const existingAdmin = await db.adminUser.findUnique({ where: { email: DEMO_ADMIN_EMAIL } })

  if (existingOrg && existingAdmin) {
    return { org: existingOrg, admin: existingAdmin }
  }

  const { org, admin } = await resetDemoOrganisation()
  return { org, admin }
}
