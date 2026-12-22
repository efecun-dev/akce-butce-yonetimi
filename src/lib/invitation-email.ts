import { escapeHtml } from "./html";

export type InvitationEmailInput = {
  workspaceName: string;
  inviterName: string;
  roleLabel: string;
  link: string;
  /** Örneğin "29 Aralık 2026" */
  expiresLabel: string;
};

/** Davet e-postasının konusu, düz metni ve HTML'i */
export function invitationEmail(input: InvitationEmailInput) {
  const { workspaceName, inviterName, roleLabel, link, expiresLabel } = input;
  const subject = `${inviterName} seni Akçe'de “${workspaceName}” alanına davet etti`;

  const text = [
    `Merhaba,`,
    ``,
    `${inviterName}, seni Akçe'deki “${workspaceName}” çalışma alanına ${roleLabel.toLocaleLowerCase("tr-TR")} olarak davet etti.`,
    ``,
    `Daveti kabul etmek için bu bağlantıyı aç:`,
    link,
    ``,
    `Bağlantı ${expiresLabel} tarihine kadar geçerli. Bu daveti beklemiyorsan e-postayı yok sayabilirsin.`,
    ``,
    `Akçe · Aileler ve şirketler için gelir-gider takibi`,
  ].join("\n");

  const e = {
    workspace: escapeHtml(workspaceName),
    inviter: escapeHtml(inviterName),
    role: escapeHtml(roleLabel.toLocaleLowerCase("tr-TR")),
    link: escapeHtml(link),
    expires: escapeHtml(expiresLabel),
  };

  const html = `<!doctype html>
<html lang="tr">
  <body style="margin:0;padding:24px;background:#F4F8F6;font-family:Inter,Segoe UI,Arial,sans-serif;color:#0B2A20">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      <tr><td align="center">
        <table role="presentation" width="100%" style="max-width:480px;background:#FFFFFF;border:1px solid #D3E3DB;border-radius:20px" cellpadding="0" cellspacing="0">
          <tr><td style="padding:32px">
            <p style="margin:0 0 24px;font-size:20px;font-weight:700;color:#087A54">Akçe</p>
            <h1 style="margin:0 0 12px;font-size:20px;line-height:1.3">“${e.workspace}” alanına davet edildin</h1>
            <p style="margin:0 0 24px;font-size:15px;line-height:1.6;color:#4A6A5E">
              <strong style="color:#0B2A20">${e.inviter}</strong>, seni bu çalışma alanına <strong style="color:#0B2A20">${e.role}</strong> olarak ekledi. Kabul edince alanın gelir ve giderlerini birlikte takip edebilirsiniz.
            </p>
            <a href="${e.link}" style="display:inline-block;background:#087A54;color:#FFFFFF;text-decoration:none;font-weight:600;font-size:15px;padding:12px 20px;border-radius:12px">Daveti kabul et</a>
            <p style="margin:24px 0 0;font-size:13px;line-height:1.6;color:#4A6A5E">
              Düğme çalışmazsa bu adresi tarayıcına yapıştır:<br>
              <a href="${e.link}" style="color:#087A54;word-break:break-all">${e.link}</a>
            </p>
            <p style="margin:16px 0 0;font-size:13px;line-height:1.6;color:#4A6A5E">
              Bağlantı ${e.expires} tarihine kadar geçerli. Bu daveti beklemiyorsan e-postayı yok sayabilirsin.
            </p>
          </td></tr>
        </table>
      </td></tr>
    </table>
  </body>
</html>`;

  return { subject, text, html };
}
