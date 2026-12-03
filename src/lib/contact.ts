// Shared by the browser (instant feedback) and the server (which never trusts it).

import { contactCopy } from '@/content/contactCopy';

export const LIMITS = {
  name: 100,
  email: 254,
  organization: 100,
  services: 200,
  message: 5000,
} as const;

/** Hidden field that people never see. Anything in it was typed by a bot. */
export const HONEYPOT = 'referral_code';

export interface ContactValues {
  name: string;
  email: string;
  /** Optional: the company or team it is for. */
  organization: string;
  /** Optional, in their own words: what they would like help with. */
  services: string;
  message: string;
}

export type ContactField = 'name' | 'email' | 'organization' | 'services' | 'message';
export type ContactErrors = Partial<Record<ContactField, string>>;

/** In the order they appear, so focus can go to the first problem. */
export const CONTACT_FIELDS: ContactField[] = [
  'name',
  'email',
  'organization',
  'services',
  'message',
];

export interface ContactState {
  /** "sent" only ever means the email service accepted the message. */
  status: 'idle' | 'invalid' | 'sent' | 'unavailable' | 'failed';
  values: ContactValues;
  errors?: ContactErrors;
}

export const INITIAL_CONTACT_STATE: ContactState = {
  status: 'idle',
  values: { name: '', email: '', organization: '', services: '', message: '' },
};

export function readContactForm(data: FormData): ContactValues {
  const text = (key: string) => String(data.get(key) ?? '').trim();

  return {
    name: text('name'),
    email: text('email'),
    organization: text('organization'),
    services: text('services'),
    message: text('message'),
  };
}

export function validateContact({
  name,
  email,
  organization,
  services,
  message,
}: ContactValues): ContactErrors {
  const errors: ContactErrors = {};
  const copy = contactCopy.errors;

  if (!name) errors.name = copy.nameMissing;
  else if (name.length > LIMITS.name) errors.name = copy.tooLong(LIMITS.name);

  if (!email) errors.email = copy.emailMissing;
  else if (email.length > LIMITS.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    errors.email = copy.emailInvalid;

  // These two are optional, so only a too-long one is a problem.
  if (organization.length > LIMITS.organization)
    errors.organization = copy.tooLong(LIMITS.organization);
  if (services.length > LIMITS.services) errors.services = copy.tooLong(LIMITS.services);

  if (!message) errors.message = copy.messageMissing;
  else if (message.length > LIMITS.message) errors.message = copy.tooLong(LIMITS.message);

  return errors;
}

export function composeEmail({ name, email, organization, services, message }: ContactValues) {
  return {
    // One line only: a subject must never contain line breaks.
    subject: `Portfolio enquiry from ${name.replace(/\s+/g, ' ')}`,
    text: [
      `Name: ${name}`,
      `Email: ${email}`,
      `Organization: ${organization || 'Not specified'}`,
      `Needs: ${services || 'Not specified'}`,
      '',
      message,
    ].join('\n'),
  };
}
