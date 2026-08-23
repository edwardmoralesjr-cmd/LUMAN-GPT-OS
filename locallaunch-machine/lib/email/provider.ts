import "server-only";

export interface SendEmailArgs {
  to: string;
  subject: string;
  html: string;
  /** Plain-text fallback. If omitted, a naive HTML-stripped version is sent. */
  text?: string;
}

export interface EmailProvider {
  send(args: SendEmailArgs): Promise<{ id: string } | { skipped: true; reason: string }>;
}

function stripHtml(html: string): string {
  return html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

/**
 * Resend implementation. Swap this file's contents (or add a sibling and
 * change the export below) to change providers — nothing outside
 * lib/email/ should import Resend's SDK directly.
 */
class ResendEmailProvider implements EmailProvider {
  async send({ to, subject, html, text }: SendEmailArgs) {
    const apiKey = process.env.RESEND_API_KEY;
    const from = process.env.EMAIL_FROM;

    if (!apiKey || !from) {
      // Fail soft in environments without email configured (e.g. early
      // development) rather than throwing and taking down a webhook or
      // background job over a non-critical side effect.
      console.warn(
        "[email] RESEND_API_KEY or EMAIL_FROM not configured — skipping send:",
        subject
      );
      return { skipped: true as const, reason: "email_not_configured" };
    }

    const { Resend } = await import("resend");
    const resend = new Resend(apiKey);

    const { data, error } = await resend.emails.send({
      from,
      to,
      subject,
      html,
      text: text ?? stripHtml(html),
    });

    if (error) {
      console.error("[email] send failed:", error);
      throw new Error(`Failed to send email: ${error.message}`);
    }

    return { id: data?.id ?? "unknown" };
  }
}

let _provider: EmailProvider | null = null;

export function getEmailProvider(): EmailProvider {
  if (!_provider) _provider = new ResendEmailProvider();
  return _provider;
}
