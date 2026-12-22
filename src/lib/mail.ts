import "server-only";
import nodemailer from "nodemailer";

/**
 * E-posta gönderimi (SMTP). Ayarlar .env.local'daki SMTP_* değişkenlerinden okunur.
 * Ayar yoksa e-posta gönderilmez; çağıran taraf bağlantıyı kullanıcıya gösterir.
 */
export function isMailEnabled() {
  return Boolean(process.env.SMTP_HOST && process.env.MAIL_FROM);
}

let transporter: ReturnType<typeof nodemailer.createTransport> | undefined;

function getTransporter() {
  if (!transporter) {
    const port = Number(process.env.SMTP_PORT || 587);
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST!,
      port,
      // 465 doğrudan TLS; 587 ve 25 STARTTLS ile şifrelenir
      secure: port === 465,
      auth: process.env.SMTP_USER
        ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD ?? "" }
        : undefined,
    });
  }
  return transporter;
}

export type Mail = { to: string; subject: string; text: string; html: string };

/** E-postayı gönderir; gönderilemezse hata fırlatır */
export async function sendMail(mail: Mail) {
  if (!isMailEnabled()) throw new Error("E-posta ayarları (SMTP_HOST, MAIL_FROM) tanımlı değil.");
  await getTransporter().sendMail({ from: process.env.MAIL_FROM!, ...mail });
}

/** Uygulamanın dışarıdan erişilen kök adresi (e-postadaki bağlantılar için) */
export function appUrl() {
  return (
    process.env.BETTER_AUTH_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    "http://localhost:3000"
  ).replace(/\/$/, "");
}
