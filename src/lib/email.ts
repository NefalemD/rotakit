import { Resend } from 'resend'

const FALLBACK_EMAIL_ADDRESS = 'onboarding@resend.dev'

export function bereinigeEnv(wert: string | undefined): string | undefined {
  if (!wert) return undefined
  const sauber = wert.trim().replace(/^["']|["']$/g, '').trim()
  return sauber.length > 0 ? sauber : undefined
}

let cachedKey: string | undefined
let cachedClient: Resend | null = null

/** Returns the Resend client or null if RESEND_API_KEY is not set. */
export function getResendClient(): Resend | null {
  const apiKey = bereinigeEnv(process.env.RESEND_API_KEY)
  if (!apiKey) return null
  if (cachedClient && cachedKey === apiKey) return cachedClient
  cachedKey = apiKey
  cachedClient = new Resend(apiKey)
  return cachedClient
}

/**
 * Sender address for outgoing emails.
 * Combines the optional organization name with the verified platform sender address.
 */
export function emailFrom(orgName?: string): string {
  const address =
    bereinigeEnv(process.env.EMAIL_FROM_ADDRESS) ??
    bereinigeEnv(process.env.EMAIL_FROM) ??
    FALLBACK_EMAIL_ADDRESS

  if (address.includes('<') && address.includes('>')) {
    return address
  }

  const displayName = (orgName?.trim() || 'RotaKit').replace(/[<>"]/g, '')
  return `${displayName} <${address}>`
}

/** Parses comma-separated reply-to addresses (from Organisation.replyToEmail or fallback env). */
export function parseReplyTo(roh: string | null | undefined): string[] | undefined {
  const quelle = bereinigeEnv(roh ?? undefined) ?? bereinigeEnv(process.env.EMAIL_REPLY_TO)
  if (!quelle) return undefined
  const adressen = quelle
    .split(/[,;]/)
    .map((a) => bereinigeEnv(a))
    .filter((a): a is string => Boolean(a))
  return adressen.length > 0 ? adressen : undefined
}

export function emailVersandAktiv(): boolean {
  return bereinigeEnv(process.env.RESEND_API_KEY) !== undefined
}

export function getAppBaseUrl(): string {
  const envUrl = bereinigeEnv(process.env.NEXT_PUBLIC_APP_URL)
  if (envUrl) return envUrl.replace(/\/+$/, '')
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`
  return 'http://localhost:3000'
}
