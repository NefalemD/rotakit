import crypto from 'crypto'

export const ADMIN_SESSION_COOKIE = 'rotakit_admin_session'
const SESSION_DAUER_MS = 30 * 24 * 60 * 60 * 1000 // 30 days
export const ADMIN_LOGIN_TOKEN_MINUTEN = 15

function getSecret(): string {
  const secret = process.env.ADMIN_SESSION_SECRET
  if (!secret) {
    if (process.env.NODE_ENV !== 'production') {
      return 'rotakit-dev-fallback-secret-nicht-fuer-produktion'
    }
    throw new Error('Umgebungsvariable ADMIN_SESSION_SECRET ist nicht gesetzt.')
  }
  return secret
}

function sign(payload: string): string {
  return crypto.createHmac('sha256', getSecret()).update(payload).digest('hex')
}

/**
 * Creates an HMAC-SHA256 signed session cookie value:
 * "<adminUserId>.<expiresAtMs>.<signature>"
 */
export function erstelleSessionToken(adminUserId: string): { wert: string; ablaufZeit: Date } {
  const ablaufZeit = new Date(Date.now() + SESSION_DAUER_MS)
  const payload = `${adminUserId}.${ablaufZeit.getTime()}`
  const wert = `${payload}.${sign(payload)}`
  return { wert, ablaufZeit }
}

/** Verifies signature + expiration and returns the embedded adminUserId or null. */
export function leseSessionToken(wert: string | undefined): { adminUserId: string } | null {
  if (!wert) return null
  const teile = wert.split('.')
  if (teile.length !== 3) return null
  const [adminUserId, ablaufStr, signatur] = teile
  if (!adminUserId || !ablaufStr || !signatur) return null

  const payload = `${adminUserId}.${ablaufStr}`
  const erwarteteSignatur = sign(payload)
  const a = Buffer.from(signatur)
  const b = Buffer.from(erwarteteSignatur)
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null

  const ablaufZeit = Number(ablaufStr)
  if (!Number.isFinite(ablaufZeit) || ablaufZeit <= Date.now()) return null

  return { adminUserId }
}

export function istSessionTokenGueltig(wert: string | undefined): boolean {
  return leseSessionToken(wert) !== null
}

/** SHA-256 hash of a one-time login token (only the hash is stored in the DB). */
export function hashLoginToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex')
}

export function generiereLoginToken(): { raw: string; hash: string; ablaufZeit: Date } {
  const raw = crypto.randomBytes(32).toString('base64url')
  const hash = hashLoginToken(raw)
  const ablaufZeit = new Date(Date.now() + ADMIN_LOGIN_TOKEN_MINUTEN * 60 * 1000)
  return { raw, hash, ablaufZeit }
}
