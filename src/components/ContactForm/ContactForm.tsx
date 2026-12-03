'use client';

import {
  startTransition,
  useActionState,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react';
import { submitContact } from '@/app/contact/actions';
import pill from '@/components/PillButton/pill.module.css';
import { Reveal } from '@/components/Reveal/Reveal';
import { contactCopy as copy } from '@/content/contactCopy';
import { site } from '@/content/site';
import { useMagnetic } from '@/hooks/useMagnetic';
import {
  composeEmail,
  CONTACT_FIELDS,
  HONEYPOT,
  INITIAL_CONTACT_STATE,
  LIMITS,
  readContactForm,
  validateContact,
  type ContactErrors,
  type ContactField,
  type ContactValues,
} from '@/lib/contact';
import { MAGNET } from '@/lib/motion';
import styles from './ContactForm.module.css';

function Row({
  number,
  invalid,
  children,
}: {
  number: string;
  invalid?: boolean;
  children: ReactNode;
}) {
  return (
    <div className={styles.row} data-invalid={invalid || undefined}>
      <span className={styles.number} aria-hidden="true">
        {number}
      </span>
      <div>{children}</div>
    </div>
  );
}

/** The question above an answer. Static text only: the reveal splits it. */
function Question({ htmlFor, children }: { htmlFor: string; children: string }) {
  return (
    <label htmlFor={htmlFor} className={styles.question} data-reveal="">
      {children}
      <span aria-hidden="true"> *</span>
    </label>
  );
}

function FieldError({ id, message }: { id: string; message?: string }) {
  return message ? (
    <p id={id} className={styles.error}>
      {message}
    </p>
  ) : null;
}

/** An email link carrying what they wrote, so nothing is ever lost. */
function mailtoFor(values: ContactValues) {
  const { subject, text } = composeEmail(values);
  return `mailto:${site.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
}

function Sent({ name }: { name: string }) {
  const ref = useRef<HTMLDivElement>(null);

  // Move focus (and screen readers) to the confirmation that replaced the form.
  useEffect(() => ref.current?.focus(), []);

  return (
    <div ref={ref} className={styles.sent} tabIndex={-1} role="status">
      <Reveal when="load">
        <h2 className={styles.sentHeading} data-reveal="">
          {copy.sent.heading}
        </h2>
        <p className={styles.sentText} data-reveal="">
          {copy.sent.body(name)}
        </p>
      </Reveal>
    </div>
  );
}

export function ContactForm() {
  const [state, formAction, pending] = useActionState(submitContact, INITIAL_CONTACT_STATE);
  const [clientErrors, setClientErrors] = useState<ContactErrors | null>(null);
  const sendRef = useMagnetic(MAGNET.strong);
  // `pending` only updates on the next render, so a fast double submit could
  // send the same message twice. This lock closes immediately.
  const sending = useRef(false);

  useEffect(() => {
    if (!pending) sending.current = false;
  }, [pending]);

  if (state.status === 'sent') return <Sent name={state.values.name} />;

  const errors: ContactErrors = clientErrors ?? state.errors ?? {};
  const problem = !pending && (state.status === 'failed' || state.status === 'unavailable');

  const check = (form: HTMLFormElement) => validateContact(readContactForm(new FormData(form)));

  // With JavaScript we validate first and submit ourselves, which also stops
  // React clearing the fields afterwards. Without it, `action` still works.
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending || sending.current) return;

    const form = event.currentTarget;
    const found = check(form);
    const first = CONTACT_FIELDS.find((field) => found[field]);
    setClientErrors(first ? found : null);

    if (first) {
      (form.elements.namedItem(first) as HTMLElement).focus();
      return;
    }

    sending.current = true;
    const data = new FormData(form);
    startTransition(() => formAction(data));
  };

  // Once a message has been shown, clear it as soon as the field is fixed.
  const handleInput = (event: FormEvent<HTMLFormElement>) => {
    const field = (event.target as HTMLInputElement).name as ContactField;
    if (!errors[field]) return;
    setClientErrors({ ...errors, [field]: check(event.currentTarget)[field] });
  };

  const describe = (field: ContactField) => ({
    'aria-invalid': errors[field] ? true : undefined,
    'aria-describedby': errors[field] ? `${field}-error` : undefined,
  });

  return (
    <Reveal when="load">
      <form action={formAction} onSubmit={handleSubmit} onInput={handleInput} noValidate>
        <Row number="01" invalid={Boolean(errors.name)}>
          <Question htmlFor="name">{copy.fields.name.question}</Question>
          <input
            id="name"
            name="name"
            type="text"
            className={styles.input}
            placeholder={copy.fields.name.placeholder}
            autoComplete="name"
            required
            maxLength={LIMITS.name}
            defaultValue={state.values.name}
            {...describe('name')}
          />
          <FieldError id="name-error" message={errors.name} />
        </Row>

        <Row number="02" invalid={Boolean(errors.email)}>
          <Question htmlFor="email">{copy.fields.email.question}</Question>
          <input
            id="email"
            name="email"
            type="email"
            className={styles.input}
            placeholder={copy.fields.email.placeholder}
            autoComplete="email"
            required
            maxLength={LIMITS.email}
            defaultValue={state.values.email}
            {...describe('email')}
          />
          <FieldError id="email-error" message={errors.email} />
        </Row>

        <Row number="03" invalid={Boolean(errors.organization)}>
          <label htmlFor="organization" className={styles.question} data-reveal="">
            {copy.fields.organization.question}{' '}
            <span className={styles.optional}>{copy.fields.organization.optional}</span>
          </label>
          <input
            id="organization"
            name="organization"
            type="text"
            className={styles.input}
            placeholder={copy.fields.organization.placeholder}
            autoComplete="organization"
            maxLength={LIMITS.organization}
            defaultValue={state.values.organization}
            {...describe('organization')}
          />
          <FieldError id="organization-error" message={errors.organization} />
        </Row>

        <Row number="04" invalid={Boolean(errors.services)}>
          <label htmlFor="services" className={styles.question} data-reveal="">
            {copy.fields.services.question}{' '}
            <span className={styles.optional}>{copy.fields.services.optional}</span>
          </label>
          <input
            id="services"
            name="services"
            type="text"
            className={styles.input}
            placeholder={copy.fields.services.placeholder}
            autoComplete="off"
            maxLength={LIMITS.services}
            defaultValue={state.values.services}
            {...describe('services')}
          />
          <FieldError id="services-error" message={errors.services} />
        </Row>

        <Row number="05" invalid={Boolean(errors.message)}>
          <Question htmlFor="message">{copy.fields.message.question}</Question>
          <textarea
            id="message"
            name="message"
            className={`${styles.input} ${styles.textarea}`}
            placeholder={copy.fields.message.placeholder}
            rows={3}
            required
            maxLength={LIMITS.message}
            defaultValue={state.values.message}
            // Let long messages scroll inside the box, not the whole page.
            data-lenis-prevent=""
            {...describe('message')}
          />
          <FieldError id="message-error" message={errors.message} />
        </Row>

        <div className={styles.trap} aria-hidden="true">
          <label>
            Leave this field empty
            <input type="text" name={HONEYPOT} tabIndex={-1} autoComplete="off" />
          </label>
        </div>

        {problem && (
          <div className={styles.notice} role="alert">
            <p>{state.status === 'unavailable' ? copy.notices.unavailable : copy.notices.failed}</p>
            <a href={mailtoFor(state.values)} className={styles.noticeLink}>
              {copy.notices.emailLink}
            </a>
          </div>
        )}

        <div className={styles.send}>
          <button
            ref={sendRef}
            type="submit"
            className={`${pill.pill} ${styles.sendButton}`}
            aria-disabled={pending}
          >
            {pending ? copy.sending : copy.send}
          </button>
        </div>
        <p className={styles.hint}>{copy.requiredNote}</p>
      </form>
    </Reveal>
  );
}
