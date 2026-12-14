import { describe, it, expect } from 'vitest'
import {
  berlinWandzeitZuUTC,
  berlinZeitSchluessel,
  berlinDatumSchluessel,
  berlinPlusTage,
  berlinPlusMonate,
  berlinTagesEnde,
  berlinMonatSchluessel,
  berlinTagNummer,
} from '../datum'

// 2026 DST transitions: ends Oct 25, starts Mar 29.
describe('berlinPlusTage', () => {
  it('behält die Uhrzeit über das Ende der Sommerzeit hinweg', () => {
    // Oct 18, 2026 11:00 (CEST, UTC+2) + 7 days = Oct 25 11:00 (CET, UTC+1)
    const start = berlinWandzeitZuUTC(2026, 10, 18, 11, 0)
    const naechster = berlinPlusTage(start, 7)

    expect(berlinDatumSchluessel(naechster)).toBe('2026-10-25')
    expect(berlinZeitSchluessel(naechster)).toBe('11:00')
    // The UTC timestamp shifts by one hour — that is the whole point.
    expect(start.toISOString()).toBe('2026-10-18T09:00:00.000Z')
    expect(naechster.toISOString()).toBe('2026-10-25T10:00:00.000Z')
  })

  it('behält die Uhrzeit über den Beginn der Sommerzeit hinweg', () => {
    const start = berlinWandzeitZuUTC(2026, 3, 22, 11, 0)
    const naechster = berlinPlusTage(start, 7)

    expect(berlinDatumSchluessel(naechster)).toBe('2026-03-29')
    expect(berlinZeitSchluessel(naechster)).toBe('11:00')
  })

  it('hält eine ganze Quartalsserie auf derselben Uhrzeit', () => {
    let cursor = berlinWandzeitZuUTC(2026, 10, 4, 11, 0)
    const zeiten: string[] = []
    for (let i = 0; i < 13; i++) {
      zeiten.push(berlinZeitSchluessel(cursor))
      cursor = berlinPlusTage(cursor, 7)
    }
    expect(new Set(zeiten)).toEqual(new Set(['11:00']))
  })
})

describe('berlinPlusMonate', () => {
  it('behält die Uhrzeit über die Zeitumstellung hinweg', () => {
    const start = berlinWandzeitZuUTC(2026, 10, 4, 11, 0)
    const naechster = berlinPlusMonate(start, 1)

    expect(berlinDatumSchluessel(naechster)).toBe('2026-11-04')
    expect(berlinZeitSchluessel(naechster)).toBe('11:00')
  })

  it('kürzt auf den letzten Tag, wenn der Zieltag im Monat fehlt', () => {
    const start = berlinWandzeitZuUTC(2026, 1, 31, 11, 0)
    expect(berlinDatumSchluessel(berlinPlusMonate(start, 1))).toBe('2026-02-28')
  })

  it('rechnet über den Jahreswechsel', () => {
    const start = berlinWandzeitZuUTC(2026, 12, 6, 11, 0)
    const naechster = berlinPlusMonate(start, 1)
    expect(berlinDatumSchluessel(naechster)).toBe('2027-01-06')
    expect(berlinZeitSchluessel(naechster)).toBe('11:00')
  })
})

describe('berlinTagesEnde', () => {
  it('legt die Deadline auf 23:59 Berliner Zeit — auch in der Sommerzeit', () => {
    const sommer = berlinTagesEnde('2026-08-20')!
    expect(sommer.toISOString()).toBe('2026-08-20T21:59:00.000Z')
    expect(berlinDatumSchluessel(sommer)).toBe('2026-08-20')

    const winter = berlinTagesEnde('2026-12-20')!
    expect(winter.toISOString()).toBe('2026-12-20T22:59:00.000Z')
    expect(berlinDatumSchluessel(winter)).toBe('2026-12-20')
  })

  it('liefert null bei ungültiger Eingabe', () => {
    expect(berlinTagesEnde('')).toBeNull()
    expect(berlinTagesEnde('quatsch')).toBeNull()
  })
})

describe('Berliner Kalenderfelder', () => {
  it('liest Tag und Monat unabhängig von der Server-Zeitzone', () => {
    // Dec 31, 2026 23:30 Berlin = 22:30 UTC; Jan 1, 2027 00:30 Berlin = Dec 31, 2026 23:30 UTC.
    const silvesterNacht = berlinWandzeitZuUTC(2027, 1, 1, 0, 30)
    expect(silvesterNacht.toISOString()).toBe('2026-12-31T23:30:00.000Z')
    expect(berlinTagNummer(silvesterNacht)).toBe(1)
    expect(berlinMonatSchluessel(silvesterNacht)).toBe('2027-01')
  })
})
