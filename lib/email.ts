import nodemailer, { type Transporter } from "nodemailer";
import { APP_NAME } from "@/lib/config";

// Transactional email over Gmail SMTP (nodemailer). SMTP_USER is the Gmail
// address and SMTP_PASSWORD a Google "App Password" (requires 2FA on the
// account). Without credentials (local dev) the message is printed to the
// server console so flows like the signup OTP stay testable.

type SendEmailInput = {
  to: string;
  subject: string;
  text: string;
};

let transporter: Transporter | null = null;

function getTransporter() {
  if (!transporter) {
    const port = Number(process.env.SMTP_PORT ?? 465);
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST ?? "smtp.gmail.com",
      port,
      secure: port === 465, // SSL on 465, STARTTLS on 587
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASSWORD,
      },
    });
  }
  return transporter;
}

export async function sendEmail({ to, subject, text }: SendEmailInput) {
  if (!process.env.SMTP_USER || !process.env.SMTP_PASSWORD) {
    console.log(
      `\n[email:dev] to: ${to}\n[email:dev] subject: ${subject}\n[email:dev] ${text}\n`,
    );
    return;
  }

  await getTransporter().sendMail({
    from: {
      // Sender display name shown in inboxes (e.g. "SPEEDI" instead of
      // the mailbox name); EMAIL_FROM_NAME overrides the app name.
      name: process.env.EMAIL_FROM_NAME || APP_NAME,
      address: process.env.EMAIL_FROM || process.env.SMTP_USER || "",
    },
    to,
    subject,
    text,
  });
}
