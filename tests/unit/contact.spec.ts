import { expect, test } from '@playwright/test';
import { contactCopy } from '@/content/contactCopy';
import {
  composeConfirmation,
  composeEmail,
  CONTACT_FIELDS,
  isMissingError,
  isPlainAddress,
  LIMITS,
  plainFirstName,
  readContactForm,
  validateContact,
  type ContactValues,
} from '@/lib/contact';

const copy = contactCopy.errors;

const valid: ContactValues = {
  name: 'Ada Lovelace',
  email: 'ada@example.com',
  organization: '',
  services: '',
  message: 'A small site for an engine.',
};

/** What is wrong with a good form once these answers are changed. */
const errorsWith = (changed: Partial<ContactValues>) => validateContact({ ...valid, ...changed });

/** An address of exactly `length` characters. */
const emailOf = (length: number) => 'a'.repeat(length - '@example.com'.length) + '@example.com';

test.describe('validateContact', () => {
  test('accepts a form with only the required answers', () => {
    expect(validateContact(valid)).toEqual({});
  });

  test('asks for the three required answers, and only those', () => {
    const empty = { name: '', email: '', organization: '', services: '', message: '' };
    expect(validateContact(empty)).toEqual({
      name: copy.nameMissing,
      email: copy.emailMissing,
      message: copy.messageMissing,
    });
  });

  for (const field of ['name', 'organization', 'services', 'message'] as const) {
    test(`${field}: allows its limit and refuses one character more`, () => {
      const limit = LIMITS[field];
      expect(errorsWith({ [field]: 'a'.repeat(limit) })).toEqual({});
      expect(errorsWith({ [field]: 'a'.repeat(limit + 1) })).toEqual({
        [field]: copy.tooLong(limit),
      });
    });
  }

  test('email: allows its limit and refuses one character more', () => {
    expect(errorsWith({ email: emailOf(LIMITS.email) })).toEqual({});
    expect(errorsWith({ email: emailOf(LIMITS.email + 1) })).toEqual({ email: copy.emailInvalid });
  });

  for (const email of ['a@b.co', 'first.last+tag@mail.example.co.uk', 'josé@exämple.de']) {
    test(`email: accepts ${email}`, () => {
      expect(errorsWith({ email })).toEqual({});
    });
  }

  for (const email of [
    'ada',
    'ada@',
    '@example.com',
    'ada@example',
    'ada@example.',
    'ada@@example.com',
    'ada lovelace@example.com',
    'ada@example.com, bob@example.com',
    'ada@example.com\nbcc:bob@example.com',
  ]) {
    test(`email: refuses ${JSON.stringify(email)}`, () => {
      expect(errorsWith({ email })).toEqual({ email: copy.emailInvalid });
    });
  }
});

test.describe('readContactForm', () => {
  test('trims every answer, so spaces alone count as empty', () => {
    const data = new FormData();
    data.set('name', '  Ada  ');
    data.set('email', '\tada@example.com\n');
    data.set('message', '   \n ');

    const values = readContactForm(data);
    expect(values).toEqual({
      name: 'Ada',
      email: 'ada@example.com',
      organization: '',
      services: '',
      message: '',
    });
    expect(validateContact(values)).toEqual({ message: copy.messageMissing });
  });
});

test('isMissingError is true only for a required answer that was left empty', () => {
  const missing = validateContact({ ...valid, name: '', email: '', message: '' });
  const required = CONTACT_FIELDS.filter((field) => isMissingError(field, missing[field]));
  expect(required).toEqual(['name', 'email', 'message']);

  expect(isMissingError('name')).toBe(false);
  expect(isMissingError('email', copy.emailInvalid)).toBe(false);
  expect(isMissingError('message', copy.tooLong(LIMITS.message))).toBe(false);
});

test.describe('isPlainAddress', () => {
  for (const email of ['ada@example.com', "o'neil.b+tag@mail.example.co.uk"]) {
    test(`accepts ${email}`, () => {
      expect(isPlainAddress(email)).toBe(true);
    });
  }

  // The form lets some of these through. The server must not write to them.
  for (const email of [
    'a@example.com,b@example.com',
    'a@example.com;b@example.com',
    'Ada<ada@example.com>',
    '"ada"@example.com',
    'ada@example.com\n',
    'ada@example.c',
    'ada@example..com',
    `${'a'.repeat(65)}@example.com`,
  ]) {
    test(`refuses ${JSON.stringify(email)}`, () => {
      expect(isPlainAddress(email)).toBe(false);
    });
  }
});

test.describe('plainFirstName', () => {
  test('is the first word of a name', () => {
    expect(plainFirstName('Ada Lovelace')).toBe('Ada');
    expect(plainFirstName('José')).toBe('José');
    expect(plainFirstName('a'.repeat(30))).toBe('a'.repeat(30));
  });

  for (const name of [
    '',
    'https://example.com',
    'www.example.com/win',
    'ada@example.com',
    '<b>Ada</b>',
    'Ada99',
    'a'.repeat(31),
  ]) {
    test(`is empty for ${JSON.stringify(name)}`, () => {
      expect(plainFirstName(name)).toBe('');
    });
  }
});

test.describe('the emails', () => {
  test('a subject never holds a line break', () => {
    const { subject } = composeEmail({ ...valid, name: 'Ada\r\nBcc: bob@example.com' });
    expect(subject).toBe('Portfolio enquiry from Ada Bcc: bob@example.com');
  });

  test('the visitor’s copy repeats nothing but a plain first name', () => {
    expect(composeConfirmation(valid).text).toContain('Hi Ada,');
    expect(composeConfirmation(valid).text).not.toContain(valid.message);
    expect(composeConfirmation({ ...valid, name: 'https://example.com' }).text).toContain(
      'Hi there,'
    );
  });
});
