import { MAGIC_LINK_GUELTIGKEIT_TAGE } from '@/lib/auth/magic-link'
import { ADMIN_LOGIN_TOKEN_MINUTEN } from '@/lib/auth/admin-session'
import { getRollenFarbStil } from '@/lib/rollen-farben'

export interface UmfrageEinladungData {
  orgName: string
  personName: string
  rundeName: string
  deadline: string
  umfrageUrl: string
  dienstplanUrl: string
}

export function umfrageEinladungHtml(data: UmfrageEinladungData): string {
  return `<!DOCTYPE html>
<html lang="de">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Umfrage: ${data.rundeName}</title>
</head>
<body style="margin:0;padding:0;background:#f4f4f5;font-family:system-ui,-apple-system,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f5;padding:32px 16px;">
    <tr>
      <td align="center">
        <table width="100%" style="max-width:540px;background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e4e4e7;">
          <tr>
            <td style="background:#09090b;padding:24px 32px;">
              <p style="margin:0;color:#a1a1aa;font-size:11px;letter-spacing:0.1em;text-transform:uppercase;">${data.orgName} · Dienstplanung</p>
            </td>
          </tr>
          <tr>
            <td style="padding:32px;">
              <h1 style="margin:0 0 8px;font-size:22px;font-weight:700;color:#09090b;">
                Verfügbarkeit eintragen
              </h1>
              <p style="margin:0 0 24px;font-size:14px;color:#71717a;">
                ${data.rundeName}
              </p>
              <p style="margin:0 0 24px;font-size:15px;color:#3f3f46;line-height:1.6;">
                Hallo <strong>${data.personName}</strong>,<br /><br />
                bitte trag bis <strong>${data.deadline}</strong> ein, an welchen Terminen du verfügbar bist.
              </p>
              <table cellpadding="0" cellspacing="0" style="margin:0 0 24px;">
                <tr>
                  <td style="background:#09090b;border-radius:8px;">
                    <a href="${data.umfrageUrl}"
                       style="display:inline-block;padding:12px 24px;color:#ffffff;font-size:15px;font-weight:600;text-decoration:none;">
                      Umfrage ausfüllen →
                    </a>
                  </td>
                </tr>
              </table>
              <p style="margin:0 0 8px;font-size:12px;color:#a1a1aa;">
                Oder kopiere diesen Link in deinen Browser:
              </p>
              <p style="margin:0 0 24px;font-size:11px;color:#a1a1aa;word-break:break-all;">
                ${data.umfrageUrl}
              </p>
              <hr style="border:none;border-top:1px solid #f4f4f5;margin:0 0 24px;" />
              <p style="margin:0;font-size:13px;color:#a1a1aa;line-height:1.5;">
                Deine bestätigten Dienste siehst du jederzeit unter
                <a href="${data.dienstplanUrl}" style="color:#09090b;">Meine Dienste</a>.<br />
                Dieser Link ist ${MAGIC_LINK_GUELTIGKEIT_TAGE}&nbsp;Tage gültig und nur für dich bestimmt —
                bitte nicht weiterleiten.
              </p>
            </td>
          </tr>
          <tr>
            <td style="background:#fafafa;border-top:1px solid #f4f4f5;padding:16px 32px;">
              <p style="margin:0;font-size:11px;color:#a1a1aa;">
                ${data.orgName} · versendet mit RotaKit
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`
}

export function umfrageEinladungText(data: UmfrageEinladungData): string {
  return `${data.orgName} — ${data.rundeName}

Hallo ${data.personName},

bitte trag bis ${data.deadline} ein, an welchen Terminen du verfügbar bist.

Umfrage ausfüllen:
${data.umfrageUrl}

Deine bestätigten Dienste:
${data.dienstplanUrl}

Dieser Link ist ${MAGIC_LINK_GUELTIGKEIT_TAGE} Tage gültig und nur für dich bestimmt — bitte nicht weiterleiten.

${data.orgName}`
}

// ---------------------------------------------------------------------------

export interface DienstErinnerungData {
  orgName: string
  personName: string
  ereignisse: { titel: string; datum: string; uhrzeit: string; rolleName: string; rolleFarbe: string }[]
  dienstplanUrl: string
}

export function dienstErinnerungHtml(data: DienstErinnerungData): string {
  const ereignisseHtml = data.ereignisse
    .map((e) => {
      const stil = getRollenFarbStil(e.rolleFarbe)
      return `
        <tr>
          <td style="padding:10px 0;border-bottom:1px solid #f4f4f5;">
            <table width="100%" cellpadding="0" cellspacing="0">
              <tr>
                <td>
                  <p style="margin:0;font-size:14px;font-weight:600;color:#09090b;">${e.titel}</p>
                  <p style="margin:2px 0 0;font-size:13px;color:#71717a;">${e.datum} · ${e.uhrzeit} Uhr</p>
                </td>
                <td align="right">
                  <span style="display:inline-block;background:${stil.emailBg};color:${stil.emailText};border-radius:6px;padding:4px 10px;font-size:12px;font-weight:600;">
                    ${e.rolleName}
                  </span>
                </td>
              </tr>
            </table>
          </td>
        </tr>`
    })
    .join('')

  return `<!DOCTYPE html>
<html lang="de">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Deine Dienste</title>
</head>
<body style="margin:0;padding:0;background:#f4f4f5;font-family:system-ui,-apple-system,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f5;padding:32px 16px;">
    <tr>
      <td align="center">
        <table width="100%" style="max-width:540px;background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e4e4e7;">
          <tr>
            <td style="background:#09090b;padding:24px 32px;">
              <p style="margin:0;color:#a1a1aa;font-size:11px;letter-spacing:0.1em;text-transform:uppercase;">${data.orgName} · Dienstplanung</p>
            </td>
          </tr>
          <tr>
            <td style="padding:32px;">
              <h1 style="margin:0 0 8px;font-size:22px;font-weight:700;color:#09090b;">Deine bestätigten Dienste</h1>
              <p style="margin:0 0 24px;font-size:15px;color:#3f3f46;line-height:1.6;">
                Hallo <strong>${data.personName}</strong>, hier ist deine aktuelle Einsatzübersicht:
              </p>
              <table width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 24px;">
                ${ereignisseHtml}
              </table>
              <table cellpadding="0" cellspacing="0">
                <tr>
                  <td style="background:#09090b;border-radius:8px;">
                    <a href="${data.dienstplanUrl}"
                       style="display:inline-block;padding:12px 24px;color:#ffffff;font-size:15px;font-weight:600;text-decoration:none;">
                      Alle Dienste anzeigen →
                    </a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="background:#fafafa;border-top:1px solid #f4f4f5;padding:16px 32px;">
              <p style="margin:0;font-size:11px;color:#a1a1aa;">${data.orgName} · versendet mit RotaKit</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`
}

export function dienstErinnerungText(data: DienstErinnerungData): string {
  const liste = data.ereignisse
    .map((e) => `• ${e.datum}, ${e.uhrzeit} Uhr — ${e.titel} (${e.rolleName})`)
    .join('\n')
  return `${data.orgName} — Deine Dienste

Hallo ${data.personName},

hier sind deine bestätigten Einsätze:

${liste}

Alle Dienste anzeigen:
${data.dienstplanUrl}

${data.orgName}`
}

// ---------------------------------------------------------------------------

export interface AdminLoginLinkData {
  loginUrl: string
  orgName?: string
}

export function adminLoginLinkHtml(data: AdminLoginLinkData): string {
  const titel = data.orgName ? `Anmelden bei ${data.orgName}` : 'Anmelden bei RotaKit'
  return `<!DOCTYPE html>
<html lang="de">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${titel}</title>
</head>
<body style="margin:0;padding:0;background:#f4f4f5;font-family:system-ui,-apple-system,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f5;padding:32px 16px;">
    <tr>
      <td align="center">
        <table width="100%" style="max-width:540px;background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e4e4e7;">
          <tr>
            <td style="background:#09090b;padding:24px 32px;">
              <p style="margin:0;color:#a1a1aa;font-size:11px;letter-spacing:0.1em;text-transform:uppercase;">RotaKit · Admin-Login</p>
            </td>
          </tr>
          <tr>
            <td style="padding:32px;">
              <h1 style="margin:0 0 12px;font-size:22px;font-weight:700;color:#09090b;">${titel}</h1>
              <p style="margin:0 0 24px;font-size:15px;color:#3f3f46;line-height:1.6;">
                Klicke auf den Button, um dich ohne Passwort im Adminbereich anzumelden.
                Der Link ist <strong>${ADMIN_LOGIN_TOKEN_MINUTEN} Minuten</strong> gültig und einmalig nutzbar.
              </p>
              <table cellpadding="0" cellspacing="0" style="margin:0 0 24px;">
                <tr>
                  <td style="background:#09090b;border-radius:8px;">
                    <a href="${data.loginUrl}"
                       style="display:inline-block;padding:12px 24px;color:#ffffff;font-size:15px;font-weight:600;text-decoration:none;">
                      Jetzt anmelden →
                    </a>
                  </td>
                </tr>
              </table>
              <p style="margin:0 0 8px;font-size:12px;color:#a1a1aa;">Oder kopiere diesen Link:</p>
              <p style="margin:0;font-size:11px;color:#a1a1aa;word-break:break-all;">${data.loginUrl}</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`
}

export function adminLoginLinkText(data: AdminLoginLinkData): string {
  return `RotaKit Admin-Login

Klicke auf diesen Link, um dich anzumelden (${ADMIN_LOGIN_TOKEN_MINUTEN} Minuten gültig, einmalig nutzbar):
${data.loginUrl}`
}
