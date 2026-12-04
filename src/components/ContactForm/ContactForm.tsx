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
import { glideTo } from '@/components/providers/SmoothScrollProvider';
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
  type ContactState,
  type ContactValues,
} from '@/lib/contact';
import { MAGNET, SEND } from '@/lib/motion';
import styles from './ContactForm.module.css';

/** What the Send button is doing: what it shows changes for each, never its size. */
type SendPhase = 'idle' | 'sending' | 'sent' | 'failed';

/** One state of the button: laid over the others and faded in only while it is the one. */
function SendLayer({ on, icon, children }: { on: boolean; icon?: ReactNode; children: ReactNode }) {
  return (
    <span className={styles.layer} data-on={on} aria-hidden={!on}>
      {icon}
      {/* A new key (the words changing in place) fades the new ones in. */}
      <span key={String(children)} className={styles.word}>
        {children}
      </span>
    </span>
  );
}

function Spinner() {
  return (
    <svg
      className={`${styles.icon} ${styles.spinner}`}
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="9" />
    </svg>
  );
}

function Tick() {
  return (
    <svg
      className={`${styles.icon} ${styles.draw}`}
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M6.5 12.5l3.5 3.5 7.5-8.5" pathLength="1" />
    </svg>
  );
}

function Cross() {
  return (
    <svg
      className={`${styles.icon} ${styles.draw}`}
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M7.5 7.5l9 9M16.5 7.5l-9 9" pathLength="1" />
    </svg>
  );
}

/** One question under a line. `closing` marks the last row, which has the Send button below it. */
function Row({
  number,
  closing,
  children,
}: {
  number: string;
  closing?: boolean;
  children: ReactNode;
}) {
  return (
    <div className={closing ? `${styles.row} ${styles.rowLast}` : styles.row} data-row="">
      <span className={`${styles.number} trim sans`} aria-hidden="true">
        {number}
      </span>
      <div className={styles.body}>{children}</div>
    </div>
  );
}

/** The question above an answer. Static text only: the reveal splits it. */
function Question({
  htmlFor,
  optional,
  children,
}: {
  htmlFor: string;
  /** For a question that can be skipped: says so, instead of the required star. */
  optional?: string;
  children: string;
}) {
  return (
    <label htmlFor={htmlFor} className={`${styles.question} trim`} data-reveal="">
      {children}
      {optional ? (
        <>
          {' '}
          <span className={styles.optional}>{optional}</span>
        </>
      ) : (
        <span aria-hidden="true"> *</span>
      )}
    </label>
  );
}

function FieldError({ id, message }: { id: string; message?: string }) {
  return message ? (
    <p id={id} className={`${styles.error} trim sans`}>
      {message}
    </p>
  ) : null;
}

/** An email link carrying what they wrote, so nothing is ever lost. */
function mailtoFor(values: ContactValues) {
  const { subject, text } = composeEmail(values);
  return `mailto:${site.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
}

export function ContactForm() {
  const [state, formAction, pending] = useActionState(submitContact, INITIAL_CONTACT_STATE);
  const [clientErrors, setClientErrors] = useState<ContactErrors | null>(null);
  // The last failed result whose time on the button is over. A result that came with
  // the page itself (a send without JavaScript) starts out over, so it shows at once.
  const [shown, setShown] = useState<ContactState>(state);
  // The delivered result the visitor has since started editing after, which gives the
  // button back to them.
  const [edited, setEdited] = useState<ContactState | null>(null);
  const sendRef = useMagnetic(MAGNET.strong);
  // `pending` only updates on the next render, so a fast double submit could
  // send the same message twice. This lock closes immediately.
  const sending = useRef(false);

  const problem = !pending && (state.status === 'failed' || state.status === 'unavailable');
  // The form stays as it is after a send: only the button says it was delivered, and
  // it keeps saying so (and cannot be pressed, so nothing goes out twice) until
  // something in the form is changed.
  const delivered = !pending && state.status === 'sent' && edited !== state;

  useEffect(() => {
    if (!pending) sending.current = false;
  }, [pending]);

  // A failure stays on the button for a moment (the cross) before it can be pressed
  // again.
  useEffect(() => {
    if (!problem) return;
    const timer = window.setTimeout(() => setShown(state), SEND.failedHold);
    return () => window.clearTimeout(timer);
  }, [problem, state]);

  const failedShowing = problem && shown !== state;
  const phase: SendPhase = pending
    ? 'sending'
    : delivered
      ? 'sent'
      : failedShowing
        ? 'failed'
        : 'idle';

  // What the button says at rest: after a failed try, the invitation to press it again.
  const restLabel = problem ? copy.retry : copy.send;

  const errors: ContactErrors = clientErrors ?? state.errors ?? {};

  const check = (form: HTMLFormElement) => validateContact(readContactForm(new FormData(form)));

  // With JavaScript we validate first and submit ourselves, which also stops
  // React clearing the fields afterwards. Without it, `action` still works.
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    // Also while a result is still on the button, so it cannot be sent twice.
    if (pending || sending.current || phase !== 'idle') return;

    const form = event.currentTarget;
    const found = check(form);
    const first = CONTACT_FIELDS.find((field) => found[field]);
    setClientErrors(first ? found : null);

    if (first) {
      // Slide to the row of the first answer that is missing, then put the cursor
      // in it. Focusing first would make the browser jump there; focusing on
      // arrival also keeps a phone's keyboard from opening mid-slide.
      const field = form.elements.namedItem(first) as HTMLElement;
      glideTo(field.closest<HTMLElement>('[data-row]') ?? field, () =>
        field.focus({ preventScroll: true })
      );
      return;
    }

    sending.current = true;
    const data = new FormData(form);
    startTransition(() => formAction(data));
  };

  // Changing anything after a delivery makes the button a Send button again. And once
  // an error has been shown, clear it as soon as the field is fixed.
  const handleInput = (event: FormEvent<HTMLFormElement>) => {
    if (delivered) setEdited(state);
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
      <form
        action={formAction}
        onSubmit={handleSubmit}
        onInput={handleInput}
        noValidate
        className={styles.form}
      >
        <Row number="01">
          <Question htmlFor="name">{copy.fields.name.question}</Question>
          <input
            id="name"
            name="name"
            type="text"
            className={`${styles.input} trim`}
            placeholder={copy.fields.name.placeholder}
            autoComplete="name"
            required
            maxLength={LIMITS.name}
            defaultValue={state.values.name}
            {...describe('name')}
          />
          <FieldError id="name-error" message={errors.name} />
        </Row>

        <Row number="02">
          <Question htmlFor="email">{copy.fields.email.question}</Question>
          <input
            id="email"
            name="email"
            type="email"
            className={`${styles.input} trim`}
            placeholder={copy.fields.email.placeholder}
            autoComplete="email"
            required
            maxLength={LIMITS.email}
            defaultValue={state.values.email}
            {...describe('email')}
          />
          <FieldError id="email-error" message={errors.email} />
        </Row>

        <Row number="03">
          <Question htmlFor="organization" optional={copy.fields.organization.optional}>
            {copy.fields.organization.question}
          </Question>
          <input
            id="organization"
            name="organization"
            type="text"
            className={`${styles.input} trim`}
            placeholder={copy.fields.organization.placeholder}
            autoComplete="organization"
            maxLength={LIMITS.organization}
            defaultValue={state.values.organization}
            {...describe('organization')}
          />
          <FieldError id="organization-error" message={errors.organization} />
        </Row>

        <Row number="04">
          <Question htmlFor="services" optional={copy.fields.services.optional}>
            {copy.fields.services.question}
          </Question>
          <input
            id="services"
            name="services"
            type="text"
            className={`${styles.input} trim`}
            placeholder={copy.fields.services.placeholder}
            autoComplete="off"
            maxLength={LIMITS.services}
            defaultValue={state.values.services}
            {...describe('services')}
          />
          <FieldError id="services-error" message={errors.services} />
        </Row>

        <Row number="05" closing>
          <Question htmlFor="message">{copy.fields.message.question}</Question>
          <textarea
            id="message"
            name="message"
            className={`${styles.input} ${styles.textarea} trim`}
            placeholder={copy.fields.message.placeholder}
            rows={1}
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

        {/* The note on the answers' edge, the button on the form's right edge. The
            button is the site's pill and never changes size: what is inside changes
            (a spinner while it works, then a tick or a cross), each state a layer
            over the same place. The hidden `ghost` copy of "Send message" is the only
            thing in the flow, so it also keeps the width. It is aria-disabled, not
            disabled, so keyboard focus stays on it. */}
        <div className={styles.send}>
          <p className={styles.hint}>{copy.requiredNote}</p>
          <button
            ref={sendRef}
            type="submit"
            className={`${pill.pill} ${styles.sendButton}`}
            data-phase={phase}
            aria-disabled={phase !== 'idle'}
          >
            <span className={styles.ghost} aria-hidden="true">
              {copy.send}
            </span>
            <SendLayer on={phase === 'idle'}>{restLabel}</SendLayer>
            <SendLayer on={phase === 'sending'} icon={<Spinner />}>
              {copy.sending}
            </SendLayer>
            <SendLayer on={phase === 'sent'} icon={<Tick />}>
              {copy.delivered}
            </SendLayer>
            <SendLayer on={phase === 'failed'} icon={<Cross />}>
              {copy.notDelivered}
            </SendLayer>
          </button>
        </div>
        <span className="sr-only" role="status">
          {phase === 'sending'
            ? copy.sending
            : phase === 'sent'
              ? `${copy.sent.heading} ${copy.sent.body(state.values.name)}`
              : ''}
        </span>

        {problem && (
          <div className={styles.after}>
            <div className={styles.notice} role="alert">
              <p>
                {state.status === 'unavailable' ? copy.notices.unavailable : copy.notices.failed}
              </p>
              <a href={mailtoFor(state.values)} className={styles.noticeLink}>
                {copy.notices.emailLink}
              </a>
            </div>
          </div>
        )}
      </form>
    </Reveal>
  );
}
