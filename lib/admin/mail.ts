import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

export type Mail = { to: string; subject: string; text: string };

/**
 * Send one plain-text mail: through Resend when RESEND_API_KEY is set, into MAIL_OUTBOX (one .txt per mail)
 * for local runs. Without either the admin cannot work, so it fails loudly.
 */
export async function sendMail(mail: Mail): Promise<void> {
  const outbox = process.env.MAIL_OUTBOX;
  if (outbox) {
    await mkdir(outbox, { recursive: true });
    const name = `${new Date().toISOString().replace(/[:.]/g, "-")}-${mail.to.replace(/[^a-z0-9@.-]/gi, "_")}.txt`;
    await writeFile(join(outbox, name), `To: ${mail.to}\nSubject: ${mail.subject}\n\n${mail.text}\n`);
    return;
  }
  const key = process.env.RESEND_API_KEY;
  if (!key) throw new Error("mail is not configured: set RESEND_API_KEY (or MAIL_OUTBOX locally)");
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: process.env.ADMIN_MAIL_FROM ?? "Сушица <admin@susica.rs>", to: [mail.to], subject: mail.subject, text: mail.text }),
  });
  if (!res.ok) throw new Error(`mail to ${mail.to} failed: ${res.status} ${await res.text()}`);
}
