// nodemailer 10 kendi tip tanımlarını içermiyor; @types/nodemailer ise eski sürümü anlatıyor.
// Kullandığımız küçük bölümün tipleri burada.
declare module "nodemailer" {
  type TransportOptions = {
    host: string;
    port: number;
    secure?: boolean;
    auth?: { user: string; pass: string };
  };
  type MailOptions = { from: string; to: string; subject: string; text: string; html: string };
  type Transporter = { sendMail(options: MailOptions): Promise<{ messageId: string }> };
  const nodemailer: { createTransport(options: TransportOptions): Transporter };
  export default nodemailer;
}
