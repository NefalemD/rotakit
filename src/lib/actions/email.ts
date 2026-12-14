'use server'

import { revalidatePath } from 'next/cache'
import { headers } from 'next/headers'
import type { Resend } from 'resend'
import { db } from '@/lib/db/client'
import { requireOrgAdmin } from '@/lib/auth/org-context'
import { getResendClient, emailFrom, parseReplyTo } from '@/lib/email'
import {
  umfrageEinladungHtml,
  umfrageEinladungText,
  dienstErinnerungHtml,
  dienstErinnerungText,
} from '@/lib/email-templates'
import crypto from 'crypto'
import { deFormat } from '@/lib/datum'
import { magicLinkAblaufZeit } from '@/lib/auth/magic-link'

const BATCH_GROESSE = 100

async function getBaseUrl(): Promise<string> {
  const headersList = await headers()
  const host = headersList.get('x-forwarded-host') ?? headersList.get('host') ?? 'localhost:3000'
  const forwardedProto = headersList.get('x-forwarded-proto')
  const proto = forwardedProto ?? (host.includes('localhost') ? 'http' : 'https')
  return `${proto}://${host}`
}

async function sicherstelleToken(personId: string): Promise<string> {
  const jetzt = new Date()
  const existing = await db.magicLinkToken.findFirst({
    where: { personId, ablaufZeit: { gt: jetzt } },
    orderBy: { createdAt: 'desc' },
  })
  if (existing) return existing.token

  const ablaufZeit = magicLinkAblaufZeit(jetzt)
  const created = await db.magicLinkToken.create({
    data: {
      token: crypto.randomBytes(32).toString('hex'),
      personId,
      ablaufZeit,
    },
  })
  return created.token
}

type BatchNachricht = {
  personName: string
  email: string
  subject: string
  html: string
  text: string
}

async function versendeBatch(
  client: Resend,
  from: string,
  replyTo: string[] | undefined,
  nachrichten: BatchNachricht[],
): Promise<{ gesendet: number; fehlgeschlagen: string[] }> {
  const fehlgeschlagen: string[] = []
  let gesendet = 0

  for (let start = 0; start < nachrichten.length; start += BATCH_GROESSE) {
    const chunk = nachrichten.slice(start, start + BATCH_GROESSE)
    const payload = chunk.map((n) => ({
      from,
      to: n.email,
      ...(replyTo ? { replyTo } : {}),
      subject: n.subject,
      html: n.html,
      text: n.text,
    }))

    try {
      const result = await client.batch.send(payload, { batchValidation: 'permissive' })

      if (result.error) {
        for (const item of chunk) {
          fehlgeschlagen.push(`${item.personName} (${result.error.message})`)
        }
        continue
      }

      const fehlerNachIndex = new Map<number, string>()
      for (const err of result.data?.errors ?? []) {
        fehlerNachIndex.set(err.index, err.message)
      }

      for (let i = 0; i < chunk.length; i++) {
        const item = chunk[i]
        const fehler = fehlerNachIndex.get(i)
        if (fehler) {
          fehlgeschlagen.push(`${item.personName} (${fehler})`)
        } else {
          gesendet++
        }
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unbekannter Fehler'
      for (const item of chunk) {
        fehlgeschlagen.push(`${item.personName} (${msg})`)
      }
    }
  }

  return { gesendet, fehlgeschlagen }
}

export type EmailVersandResult = {
  error?: string
  gesendet?: number
  fehlgeschlagen?: string[]
}

export async function sendeUmfrageEinladungen(
  orgSlug: string,
  umfragerundId: string,
  _prevState: EmailVersandResult,
  _formData: FormData,
): Promise<EmailVersandResult> {
  const { organisation } = await requireOrgAdmin(orgSlug)

  const client = getResendClient()
  if (!client) {
    return {
      error:
        'E-Mail-Versand nicht konfiguriert. Bitte RESEND_API_KEY in den Umgebungsvariablen eintragen.',
    }
  }

  const runde = await db.umfragerunde.findFirst({
    where: { id: umfragerundId, organisationId: organisation.id },
  })
  if (!runde) return { error: 'Umfragerunde nicht gefunden.' }

  const personen = await db.person.findMany({
    where: { organisationId: organisation.id, aktiv: true },
    orderBy: { name: 'asc' },
  })
  if (personen.length === 0) return { error: 'Keine aktiven Personen gefunden.' }

  const from = emailFrom(organisation.name)
  const replyTo = parseReplyTo(organisation.replyToEmail)
  const baseUrl = await getBaseUrl()

  const deadlineFormat = deFormat({ day: '2-digit', month: '2-digit', year: 'numeric' })
  const deadline = deadlineFormat.format(runde.deadlineAt)

  const nachrichten: BatchNachricht[] = []
  for (const person of personen) {
    const token = await sicherstelleToken(person.id)
    const umfrageUrl = `${baseUrl}/umfrage/${umfragerundId}/${token}`
    const dienstplanUrl = `${baseUrl}/dienste/${token}`

    const data = {
      orgName: organisation.name,
      personName: person.name,
      rundeName: runde.name,
      deadline,
      umfrageUrl,
      dienstplanUrl,
    }

    nachrichten.push({
      personName: person.name,
      email: person.email,
      subject: `Umfrage: ${runde.name} — bis ${deadline}`,
      html: umfrageEinladungHtml(data),
      text: umfrageEinladungText(data),
    })
  }

  const { gesendet, fehlgeschlagen } = await versendeBatch(client, from, replyTo, nachrichten)

  revalidatePath(`/admin/${orgSlug}/umfragen/${umfragerundId}`)
  return { gesendet, fehlgeschlagen: fehlgeschlagen.length > 0 ? fehlgeschlagen : undefined }
}

export async function sendeDienstErinnerungen(
  orgSlug: string,
  umfragerundId: string,
  _prevState: EmailVersandResult,
  _formData: FormData,
): Promise<EmailVersandResult> {
  const { organisation } = await requireOrgAdmin(orgSlug)

  const client = getResendClient()
  if (!client) {
    return {
      error:
        'E-Mail-Versand nicht konfiguriert. Bitte RESEND_API_KEY in den Umgebungsvariablen eintragen.',
    }
  }

  const runde = await db.umfragerunde.findFirst({
    where: { id: umfragerundId, organisationId: organisation.id },
    include: { events: { include: { event: true } } },
  })
  if (!runde) return { error: 'Umfragerunde nicht gefunden.' }

  const eventIds = runde.events.map((ue) => ue.eventId)

  const zuteilungen = await db.zuteilung.findMany({
    where: {
      eventId: { in: eventIds },
      status: { in: ['BESTAETIGT', 'MANUELL_GEAENDERT'] },
    },
    include: { person: true, event: true, rolle: true },
  })

  const perPerson = new Map<
    string,
    { person: { id: string; name: string; email: string }; zuteilungen: typeof zuteilungen }
  >()
  for (const z of zuteilungen) {
    if (!perPerson.has(z.personId)) {
      perPerson.set(z.personId, { person: z.person, zuteilungen: [] })
    }
    perPerson.get(z.personId)!.zuteilungen.push(z)
  }

  if (perPerson.size === 0) {
    return { error: 'Keine bestätigten Zuteilungen gefunden.' }
  }

  const from = emailFrom(organisation.name)
  const replyTo = parseReplyTo(organisation.replyToEmail)
  const baseUrl = await getBaseUrl()

  const datumFormat = deFormat({ weekday: 'long', day: '2-digit', month: 'long' })
  const zeitFormat = deFormat({ hour: '2-digit', minute: '2-digit' })

  const nachrichten: BatchNachricht[] = []
  for (const { person, zuteilungen: pZuteilungen } of perPerson.values()) {
    const token = await sicherstelleToken(person.id)
    const dienstplanUrl = `${baseUrl}/dienste/${token}`

    const ereignisse = pZuteilungen
      .sort((a, b) => a.event.datum.getTime() - b.event.datum.getTime())
      .map((z) => ({
        titel: z.event.titel,
        datum: datumFormat.format(z.event.datum),
        uhrzeit: zeitFormat.format(z.event.datum),
        rolleName: z.rolle.name,
        rolleFarbe: z.rolle.farbe,
      }))

    const data = { orgName: organisation.name, personName: person.name, ereignisse, dienstplanUrl }

    nachrichten.push({
      personName: person.name,
      email: person.email,
      subject: `Deine Dienste — ${runde.name}`,
      html: dienstErinnerungHtml(data),
      text: dienstErinnerungText(data),
    })
  }

  const { gesendet, fehlgeschlagen } = await versendeBatch(client, from, replyTo, nachrichten)

  revalidatePath(`/admin/${orgSlug}/planung/${umfragerundId}`)
  return { gesendet, fehlgeschlagen: fehlgeschlagen.length > 0 ? fehlgeschlagen : undefined }
}
