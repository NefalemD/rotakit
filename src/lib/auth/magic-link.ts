/**
 * Validity period of a member magic link in days.
 *
 * These links are used not only to answer a survey, but also permanently for
 * "Meine Dienste" and the .ics calendar feed. They must therefore remain valid
 * across the entire planned quarter, not just until the survey deadline.
 */
export const MAGIC_LINK_GUELTIGKEIT_TAGE = 180

/** Expiration timestamp for a newly created magic link. */
export function magicLinkAblaufZeit(ab: Date = new Date()): Date {
  return new Date(ab.getTime() + MAGIC_LINK_GUELTIGKEIT_TAGE * 24 * 60 * 60 * 1000)
}
