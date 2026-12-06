'use server';

import { headers } from 'next/headers';
import { after } from 'next/server';
import { site } from '@/content/site';
import {
  composeConfirmation,
  composeEmail,
  HONEYPOT,
  isPlainAddress,
  readContactForm,
  validateContact,
  type ContactState,
} from '@/lib/contact';
import { createRateLimit } from '@/lib/rateLimit';
import { sendEmail, type MailSettings } from '@/lib/sendContact';

const MINUTE = 60_000;

/**
 * Anyone can call this action, as often as they like, and every message that gets through
 * sends two emails, one of them to an address the sender typed: without a ceiling it could
 * flood a stranger's inbox from my domain and use up the email service's quota. A real
 * person sends one message, maybe a second to add something; these leave room for that.
 */
const fromSender = createRateLimit(5, 15 * MINUTE); // messages per IP address
const toVisitor = createRateLimit(1, 60 * MINUTE); // confirmations per address

/** The visitor's IP address, as the host's proxy reports it (Vercel sets both). */
async function senderOf(): Promise<string> {
  const list = await headers();
  return list.get('x-real-ip') ?? list.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';
}

/**
 * Set in .env.local (and in the hosting settings): see .env.example. Until the key
 * is there the form sends nothing and offers the visitor an email link instead.
 */
function mailSettings(): MailSettings {
  return {
    apiKey: process.env.RESEND_API_KEY,
    from: process.env.CONTACT_FROM || `${site.name} <${site.email}>`,
  };
}

// Anyone can POST to a Server Action, so everything is checked again here.
export async function submitContact(
  _previous: ContactState,
  formData: FormData
): Promise<ContactState> {
  const values = readContactForm(formData);

  // Send nothing for a bot, but never claim success either: if a real person's
  // autofill ever filled the hidden field, they still get the email fallback.
  if (formData.get(HONEYPOT)) return { status: 'failed', values };

  const errors = validateContact(values);
  if (Object.keys(errors).length > 0) return { status: 'invalid', errors, values };

  // Too many from one place: nothing is sent, and the visitor is offered the email link
  // with their words in it (the same as any failure), so a real person loses nothing.
  if (!fromSender(await senderOf())) return { status: 'failed', values };

  const settings = mailSettings();
  const owner = process.env.CONTACT_TO || site.email;

  // The message to me comes first: the visitor is told "delivered" only if it landed.
  const status = await sendEmail(
    { ...composeEmail(values), to: owner, replyTo: values.email },
    settings
  );

  // Then a short note to them that it did. It goes out after the answer is sent, so
  // it never makes the visitor wait, and if it fails nothing changes for them: their
  // message has already reached me.
  // At most one to any address an hour, whoever sends it and from wherever.
  if (status === 'sent' && isPlainAddress(values.email) && toVisitor(values.email.toLowerCase())) {
    after(() =>
      sendEmail({ ...composeConfirmation(values), to: values.email, replyTo: owner }, settings)
    );
  }

  return { status, values };
}
