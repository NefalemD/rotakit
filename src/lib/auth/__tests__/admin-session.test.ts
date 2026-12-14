import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import {
  erstelleSessionToken,
  leseSessionToken,
  istSessionTokenGueltig,
  generiereLoginToken,
  hashLoginToken,
} from '../admin-session'

describe('Admin-Session & Login-Token', () => {
  const originalSecret = process.env.ADMIN_SESSION_SECRET

  beforeEach(() => {
    process.env.ADMIN_SESSION_SECRET = 'test-secret-0123456789abcdef0123456789abcdef'
  })

  afterEach(() => {
    if (originalSecret === undefined) delete process.env.ADMIN_SESSION_SECRET
    else process.env.ADMIN_SESSION_SECRET = originalSecret
  })

  it('erstellt und validiert einen signierten Session-Token mit adminUserId', () => {
    const { wert } = erstelleSessionToken('admin_123')
    expect(istSessionTokenGueltig(wert)).toBe(true)
    expect(leseSessionToken(wert)).toEqual({ adminUserId: 'admin_123' })
  })

  it('lehnt manipulierte oder unvollständige Tokens ab', () => {
    const { wert } = erstelleSessionToken('admin_123')
    const manipuliert = wert.replace('admin_123', 'admin_999')
    expect(istSessionTokenGueltig(manipuliert)).toBe(false)
    expect(leseSessionToken(undefined)).toBeNull()
    expect(leseSessionToken('ungueltig')).toBeNull()
  })

  it('hasht Einmal-Login-Tokens deterministisch mit SHA-256', () => {
    const { raw, hash, ablaufZeit } = generiereLoginToken()
    expect(hash).toBe(hashLoginToken(raw))
    expect(hash).not.toBe(raw)
    expect(ablaufZeit.getTime()).toBeGreaterThan(Date.now())
  })
})
