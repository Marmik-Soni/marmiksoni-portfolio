'use client';

import {
  startTransition,
  useActionState,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
  type ReactNode,
} from 'react';
import { flushSync } from 'react-dom';
import { submitContact } from '@/app/contact/actions';
import pill from '@/components/PillButton/pill.module.css';
import { glideTo, holdPosition } from '@/components/providers/SmoothScrollProvider';
import { Reveal } from '@/components/Reveal/Reveal';
import { contactCopy as copy } from '@/content/contactCopy';
import { site } from '@/content/site';
import { useMagnetic } from '@/hooks/useMagnetic';
import {
  composeEmail,
  CONTACT_FIELDS,
  HONEYPOT,
  INITIAL_CONTACT_STATE,
  isMissingError,
  LIMITS,
  plainFirstName,
  readContactForm,
  validateContact,
  type ContactErrors,
  type ContactField,
  type ContactState,
  type ContactValues,
} from '@/lib/contact';
import { MAGNET, REVEAL, SEND } from '@/lib/motion';
import styles from './ContactForm.module.css';
import { rollAnswersOut, rollPlaceholdersTo } from './rollAnswers';

/** What the Send button is doing: what it shows changes for each, never its size. */
type SendPhase = 'idle' | 'sending' | 'sent' | 'failed';

/** Which way the note opposite the button is facing: shown, arriving, leaving, or waiting. */
type NoteState = 'on' | 'in' | 'out' | 'off';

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

/**
 * What is wrong with an answer. An answer left empty shows it in its own place, as the
 * placeholder, rolled into it (the form's `placeholder` props, `rollPlaceholdersTo`); then
 * this is only the words for a screen reader. An answer with something typed in it keeps its
 * words, so the message is a line below: it is always in the page, closed, and the line
 * rises out of its mask as the room for it opens and, once the answer is put right, drops
 * back into it as the room closes (the arrival backwards, ContactForm.module.css). Mounting
 * it only when there was a message made it appear at once, and everything below it jump by
 * its height (owner, 2026-12-06). It keeps the last message while it leaves, so the words
 * are there to drop.
 */
function FieldError({
  id,
  message,
  inline,
}: {
  id: string;
  message?: string;
  /** Shown as a line below the answer (it has words typed in it). */
  inline: boolean;
}) {
  const [last, setLast] = useState(message);
  if (message && message !== last) setLast(message);
  const open = Boolean(message) && inline;

  return (
    <>
      {message && (
        <p id={id} className="sr-only">
          {message}
        </p>
      )}
      <div className={styles.errorBox} data-open={open ? '' : undefined} inert={!open}>
        <div className={styles.errorMask} aria-hidden="true">
          <p className={`${styles.error} trim sans`}>{last}</p>
        </div>
      </div>
    </>
  );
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
  const formRef = useRef<HTMLFormElement>(null);
  // Stops the placeholders rolling into their messages, when the visitor starts typing.
  const stopPlaceholderRoll = useRef<(() => void) | null>(null);
  // The delivered result whose answers have already been emptied, so it happens once.
  const clearedFor = useRef<ContactState | null>(null);
  // Whether the note has ever changed: until it has, the thank-you line is just waiting.
  const [noteChanged, setNoteChanged] = useState(false);

  const problem = !pending && (state.status === 'failed' || state.status === 'unavailable');
  // After a send the button says it was delivered, and keeps saying so (and cannot be
  // pressed, so nothing goes out twice) until something in the form is changed. The
  // thank-you line stands in for "* Required" for as long.
  const delivered = !pending && state.status === 'sent' && edited !== state;

  useEffect(() => {
    if (!pending) sending.current = false;
  }, [pending]);

  // Remembered from the render in which the first delivery shows (a state adjusted
  // while rendering, the way React documents it, not in an effect).
  if (delivered && !noteChanged) setNoteChanged(true);

  // Once a message is delivered the form empties as a roll, so it is plain that it
  // went (`rollAnswers.ts`). Anything the visitor types before or during it stops it
  // (`edited` changes, this runs again, and the cleanup puts everything back).
  useEffect(() => {
    if (pending || state.status !== 'sent' || edited === state || clearedFor.current === state) {
      return;
    }
    const form = formRef.current;
    if (!form) return;

    let stop: (() => void) | undefined;
    const timer = window.setTimeout(() => {
      clearedFor.current = state;
      stop = rollAnswersOut(form);
    }, SEND.clearDelay);

    return () => {
      window.clearTimeout(timer);
      stop?.();
    };
  }, [pending, state, edited]);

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

  // The note: "* Required" is shown at first (no motion); after a delivery it rolls out
  // as the thank-you rolls in, and back again once something is edited.
  const requiredNote: NoteState = delivered ? 'out' : noteChanged ? 'in' : 'on';
  const thanksNote: NoteState = delivered ? 'in' : noteChanged ? 'out' : 'off';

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

    if (first) {
      // The error lines go in now, and with the page scrolled down they add height
      // above the screen: held in place, so nothing on screen jumps (the first Send
      // on an empty form used to drop everything by the new height for a frame).
      // Then slide to the row of the first answer that is missing, and put the cursor
      // in it. Focusing first would make the browser jump there; focusing on arrival
      // also keeps a phone's keyboard from opening mid-slide.
      // An answer left empty shows its message where its placeholder is, rolled into it:
      // read before React changes the placeholder, so the old words can roll out.
      stopPlaceholderRoll.current?.();
      stopPlaceholderRoll.current = rollPlaceholdersTo(
        form,
        Object.fromEntries(
          CONTACT_FIELDS.filter((field) => isMissingError(field, found[field])).map((field) => [
            field,
            found[field],
          ])
        )
      );
      holdPosition(
        [
          ...form.querySelectorAll<HTMLElement>('[data-row]'),
          form.querySelector<HTMLElement>('button[type="submit"]'),
        ],
        () => flushSync(() => setClientErrors(found))
      );
      const field = form.elements.namedItem(first) as HTMLElement;
      glideTo(field.closest<HTMLElement>('[data-row]') ?? field, () =>
        field.focus({ preventScroll: true })
      );
      return;
    }

    setClientErrors(null);
    sending.current = true;
    const data = new FormData(form);
    startTransition(() => formAction(data));
  };

  // Changing anything after a delivery makes the button a Send button again. And once
  // an error has been shown, clear it as soon as the field is fixed.
  const handleInput = (event: FormEvent<HTMLFormElement>) => {
    // Typing in a field takes over from the messages rolling into the placeholders.
    stopPlaceholderRoll.current?.();
    stopPlaceholderRoll.current = null;
    if (delivered) setEdited(state);
    const field = (event.target as HTMLInputElement).name as ContactField;
    if (!errors[field]) return;
    setClientErrors({ ...errors, [field]: check(event.currentTarget)[field] });
  };

  // An answer left empty has its message for a placeholder (red: `aria-invalid`, the CSS).
  const placeholderOf = (field: ContactField, own: string) =>
    isMissingError(field, errors[field]) ? (errors[field] ?? own) : own;

  const describe = (field: ContactField) => ({
    'aria-invalid': errors[field] ? true : undefined,
    'aria-describedby': errors[field] ? `${field}-error` : undefined,
  });

  return (
    <Reveal when="load">
      <form
        ref={formRef}
        action={formAction}
        onSubmit={handleSubmit}
        onInput={handleInput}
        noValidate
        className={styles.form}
        // The roll's clock lives in `SEND` and `REVEAL` (lib/motion.ts); what the CSS
        // animates (the note, the message box closing) reads it from here.
        style={
          {
            '--roll-out': `${SEND.roll.out}s`,
            '--roll-out-fade': `${SEND.roll.outFade}s`,
            '--roll-in': `${SEND.roll.in}s`,
            '--roll-in-fade': `${REVEAL.fade.duration}s`,
            '--roll-wait': `${SEND.roll.overlap}s`,
            '--roll-from': `${REVEAL.from}%`,
            '--roll-collapse': `${SEND.roll.collapse}s`,
          } as CSSProperties
        }
      >
        <Row number="01">
          <Question htmlFor="name">{copy.fields.name.question}</Question>
          <input
            id="name"
            name="name"
            type="text"
            className={`${styles.input} trim`}
            placeholder={placeholderOf('name', copy.fields.name.placeholder)}
            autoComplete="name"
            required
            maxLength={LIMITS.name}
            defaultValue={state.values.name}
            {...describe('name')}
          />
          <FieldError
            id="name-error"
            message={errors.name}
            inline={!isMissingError('name', errors.name)}
          />
        </Row>

        <Row number="02">
          <Question htmlFor="email">{copy.fields.email.question}</Question>
          <input
            id="email"
            name="email"
            type="email"
            className={`${styles.input} trim`}
            placeholder={placeholderOf('email', copy.fields.email.placeholder)}
            autoComplete="email"
            required
            maxLength={LIMITS.email}
            defaultValue={state.values.email}
            {...describe('email')}
          />
          <FieldError
            id="email-error"
            message={errors.email}
            inline={!isMissingError('email', errors.email)}
          />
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
            placeholder={placeholderOf('organization', copy.fields.organization.placeholder)}
            autoComplete="organization"
            maxLength={LIMITS.organization}
            defaultValue={state.values.organization}
            {...describe('organization')}
          />
          <FieldError
            id="organization-error"
            message={errors.organization}
            inline={!isMissingError('organization', errors.organization)}
          />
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
            placeholder={placeholderOf('services', copy.fields.services.placeholder)}
            autoComplete="off"
            maxLength={LIMITS.services}
            defaultValue={state.values.services}
            {...describe('services')}
          />
          <FieldError
            id="services-error"
            message={errors.services}
            inline={!isMissingError('services', errors.services)}
          />
        </Row>

        <Row number="05" closing>
          <Question htmlFor="message">{copy.fields.message.question}</Question>
          <textarea
            id="message"
            name="message"
            className={`${styles.input} ${styles.textarea} trim`}
            placeholder={placeholderOf('message', copy.fields.message.placeholder)}
            rows={1}
            required
            maxLength={LIMITS.message}
            defaultValue={state.values.message}
            // Let long messages scroll inside the box, not the whole page.
            data-lenis-prevent=""
            {...describe('message')}
          />
          <FieldError
            id="message-error"
            message={errors.message}
            inline={!isMissingError('message', errors.message)}
          />
        </Row>

        <div className={styles.trap} aria-hidden="true">
          <label>
            Leave this field empty
            <input type="text" name={HONEYPOT} tabIndex={-1} autoComplete="off" />
          </label>
        </div>

        {/* The button on the form's right edge, the note on its own line below it, on
            the answers' left edge. The button is the site's pill and never changes
            size: what is inside changes (a spinner while it works, then a tick or a
            cross), each state a layer over the same place. The hidden `ghost` copy of
            "Send message" is the only thing in the flow, so it also keeps the width. It
            is aria-disabled, not disabled, so keyboard focus stays on it. The note is
            "* Required" until a message is delivered, then the thank-you line; the two
            roll into each other, always upward, as text does in a reveal. */}
        <div className={styles.send}>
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
          <p className={styles.hint}>
            <span className={styles.note} data-state={requiredNote} aria-hidden={delivered}>
              {copy.requiredNote}
            </span>
            <span
              className={`${styles.note} ${styles.thanks}`}
              data-state={thanksNote}
              aria-hidden={!delivered}
            >
              {copy.sent.body(plainFirstName(state.values.name))}
            </span>
          </p>
        </div>
        <span className="sr-only" role="status">
          {phase === 'sending'
            ? copy.sending
            : phase === 'sent'
              ? `${copy.sent.heading} ${copy.sent.body(plainFirstName(state.values.name))}`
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
