'use server';

import { site } from '@/content/site';
import {
  composeEmail,
  HONEYPOT,
  readContactForm,
  validateContact,
  type ContactState,
} from '@/lib/contact';
import { sendEmail } from '@/lib/sendContact';

// Anyone can POST to a Server Action, so everything is checked again here.
export async function submitContact(
  _previous: ContactState,
  formData: FormData
): Promise<ContactState> {
  const values = readContactForm(formData, site.services);

  // Send nothing for a bot, but never claim success either: if a real person's
  // autofill ever filled the hidden field, they still get the email fallback.
  if (formData.get(HONEYPOT)) return { status: 'failed', values };

  const errors = validateContact(values);
  if (Object.keys(errors).length > 0) return { status: 'invalid', errors, values };

  const status = await sendEmail(
    { ...composeEmail(values), replyTo: values.email },
    {
      apiKey: process.env.RESEND_API_KEY,
      from: process.env.CONTACT_FROM,
      to: process.env.CONTACT_TO || site.email,
    }
  );

  return { status, values };
}
