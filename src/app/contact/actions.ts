'use server';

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
import { sendEmail, type MailSettings } from '@/lib/sendContact';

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
  if (status === 'sent' && isPlainAddress(values.email)) {
    after(() =>
      sendEmail({ ...composeConfirmation(values), to: values.email, replyTo: owner }, settings)
    );
  }

  return { status, values };
}
