import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { bereinigeEnv, emailFrom, parseReplyTo, emailVersandAktiv } from '../email'
import { umfrageEinladungHtml, umfrageEinladungText } from '../email-templates'
import { MAGIC_LINK_GUELTIGKEIT_TAGE } from '../auth/magic-link'

describe('email Env-Konfiguration', () => {
  const originalEnv = { ...process.env }

  beforeEach(() => {
    delete process.env.RESEND_API_KEY
    delete process.env.EMAIL_FROM
    delete process.env.EMAIL_FROM_ADDRESS
    delete process.env.EMAIL_REPLY_TO
  })

  afterEach(() => {
    process.env = { ...originalEnv }
  })

  it('bereinigt Whitespace und umschließende Anführungszeichen', () => {
    expect(bereinigeEnv('  "re_test_123" \n')).toBe('re_test_123')
    expect(bereinigeEnv(" 'foo@bar.de' ")).toBe('foo@bar.de')
    expect(bereinigeEnv('   ""  ')).toBeUndefined()
    expect(bereinigeEnv('')).toBeUndefined()
    expect(bereinigeEnv(undefined)).toBeUndefined()
  })

  it('erkennt emailVersandAktiv auch bei Anführungszeichen und ignoriert Leerstrings', () => {
    expect(emailVersandAktiv()).toBe(false)
    process.env.RESEND_API_KEY = '   ""  '
    expect(emailVersandAktiv()).toBe(false)
    process.env.RESEND_API_KEY = '"re_live_abc"'
    expect(emailVersandAktiv()).toBe(true)
  })

  it('baut Absender mit Organisationsname und bereinigt Anführungszeichen', () => {
    expect(emailFrom()).toBe('RotaKit <onboarding@resend.dev>')
    expect(emailFrom('Technik-Team Musterstadt')).toBe(
      'Technik-Team Musterstadt <onboarding@resend.dev>',
    )
    process.env.EMAIL_FROM_ADDRESS = '"noreply@rotakit.app"'
    expect(emailFrom('Gemeinde Mitte')).toBe('Gemeinde Mitte <noreply@rotakit.app>')
  })

  it('parst Reply-To mit Komma, Semikolon und Anführungszeichen', () => {
    expect(parseReplyTo(null)).toBeUndefined()
    expect(parseReplyTo('"a@example.de, b@example.de; c@example.de"')).toEqual([
      'a@example.de',
      'b@example.de',
      'c@example.de',
    ])
  })

  it('nennt im Umfrage-Template die Organisation und Magic-Link-Gültigkeit', () => {
    const data = {
      orgName: 'Technik-Team Musterstadt',
      personName: 'Max',
      rundeName: 'Q1 2027',
      deadline: '20.12.2026',
      umfrageUrl: 'https://example.de/umfrage/1/tok',
      dienstplanUrl: 'https://example.de/dienste/tok',
    }
    expect(umfrageEinladungHtml(data)).toContain('Technik-Team Musterstadt')
    expect(umfrageEinladungHtml(data)).toContain(`${MAGIC_LINK_GUELTIGKEIT_TAGE}&nbsp;Tage`)
    expect(umfrageEinladungText(data)).toContain(`${MAGIC_LINK_GUELTIGKEIT_TAGE} Tage`)
  })
})
