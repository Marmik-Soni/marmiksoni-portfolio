// Server only: talks to the Resend REST API. No SDK needed for one request.

export interface MailSettings {
  apiKey?: string;
  /** A sender on a domain verified with the email service. */
  from?: string;
}

export interface OutgoingEmail {
  to: string;
  subject: string;
  text: string;
  /** Where "Reply" goes: the visitor for the note to me, me for the note to them. */
  replyTo: string;
}

export type SendResult = 'sent' | 'unavailable' | 'failed';

export async function sendEmail(
  email: OutgoingEmail,
  settings: MailSettings,
  fetchImpl: typeof fetch = fetch
): Promise<SendResult> {
  if (!settings.apiKey || !settings.from) return 'unavailable';

  try {
    const response = await fetchImpl('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${settings.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: settings.from,
        to: [email.to],
        reply_to: email.replyTo,
        subject: email.subject,
        // Plain text only, so nothing a visitor types is read as HTML.
        text: email.text,
      }),
      signal: AbortSignal.timeout(10_000),
    });

    if (response.ok) return 'sent';

    // Log the status only: never the key or the visitor's message.
    console.error(`Contact form: the email service replied ${response.status}`);
    return 'failed';
  } catch (error) {
    const reason = error instanceof Error ? error.name : 'unknown error';
    console.error(`Contact form: could not reach the email service (${reason})`);
    return 'failed';
  }
}
