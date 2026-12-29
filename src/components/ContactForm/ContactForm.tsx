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
import { glideTo, holdPosition } from '@/components/providers/SmoothScrollProvider';
import { Reveal } from '@/components/Reveal/Reveal';
import { contactCopy as copy } from '@/content/contactCopy';
import { site } from '@/content/site';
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
import { REVEAL, SEND } from '@/lib/motion';
import styles from './ContactForm.module.css';
import { FieldError } from './FieldError';
import { rollAnswersOut, rollPlaceholdersTo } from './rollAnswers';
import { SendButton, type NoteState, type SendPhase } from './SendButton';

/**
 * The five answers, in order, and what differs between them (their words are in
 * contactCopy, their limits in LIMITS). One with no `type` is the message box.
 */
const ANSWERS: ReadonlyArray<{
  name: ContactField;
  type?: 'text' | 'email';
  autoComplete?: string;
  required?: true;
}> = [
  { name: 'name', type: 'text', autoComplete: 'name', required: true },
  { name: 'email', type: 'email', autoComplete: 'email', required: true },
  { name: 'organization', type: 'text', autoComplete: 'organization' },
  { name: 'services', type: 'text', autoComplete: 'off' },
  { name: 'message', required: true },
];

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
  // The star is held to the last word, or on a narrow phone it drops to a line of its own.
  const lastWord = children.lastIndexOf(' ') + 1;

  return (
    <label htmlFor={htmlFor} className={`${styles.question} trim`} data-reveal="">
      {optional ? (
        <>
          {children} <span className={styles.optional}>{optional}</span>
        </>
      ) : (
        <>
          {children.slice(0, lastWord)}
          <span className={styles.starred}>
            {children.slice(lastWord)}
            <span aria-hidden="true"> *</span>
          </span>
        </>
      )}
    </label>
  );
}

/** An email link carrying what they wrote, so nothing is ever lost. */
function mailtoFor(values: ContactValues) {
  const { subject, text } = composeEmail(values);
  return `mailto:${site.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
}

/** The server gives the email service 10 seconds, so past this no answer is coming. */
const GIVE_UP_AFTER = 30_000;

/**
 * The send, for a browser. The request itself can fail (no connection, a server that is
 * down), and an error thrown in an action replaces the whole page, and what they wrote with
 * it. So it becomes an ordinary failed send, which keeps their words and offers the email link.
 */
async function sendFromBrowser(_previous: ContactState, data: FormData): Promise<ContactState> {
  try {
    const response = await fetch('/api/contact', {
      method: 'POST',
      body: data,
      signal: AbortSignal.timeout(GIVE_UP_AFTER),
    });
    if (!response.ok) throw new Error(`The server replied ${response.status}`);
    return (await response.json()) as ContactState;
  } catch {
    return { status: 'failed', values: readContactForm(data) };
  }
}

export function ContactForm() {
  // Without JavaScript the browser posts the form to the server action itself, which only
  // works with the action as it is, not wrapped. The answer comes with the next page.
  const [posted, postAction] = useActionState(submitContact, INITIAL_CONTACT_STATE);
  const [state, send, pending] = useActionState(sendFromBrowser, posted);
  const [clientErrors, setClientErrors] = useState<ContactErrors | null>(null);
  // The last failed result whose time on the button is over. A result that came with
  // the page itself (a send without JavaScript) starts out over, so it shows at once.
  const [shown, setShown] = useState<ContactState>(state);
  // The delivered result the visitor has since started editing after, which gives the
  // button back to them.
  const [edited, setEdited] = useState<ContactState | null>(null);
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
    startTransition(() => send(data));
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
        action={postAction}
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
        {ANSWERS.map(({ name, type, autoComplete, required }, index) => {
          const text = copy.fields[name];
          const answer = {
            id: name,
            name,
            placeholder: placeholderOf(name, text.placeholder),
            required,
            maxLength: LIMITS[name],
            defaultValue: state.values[name],
            ...describe(name),
          };
          return (
            <Row
              key={name}
              number={String(index + 1).padStart(2, '0')}
              closing={index === ANSWERS.length - 1}
            >
              <Question htmlFor={name} optional={'optional' in text ? text.optional : undefined}>
                {text.question}
              </Question>
              {type ? (
                <input
                  {...answer}
                  type={type}
                  className={`${styles.input} trim`}
                  autoComplete={autoComplete}
                />
              ) : (
                <textarea
                  {...answer}
                  className={`${styles.input} ${styles.textarea} trim`}
                  rows={1}
                  // Let long messages scroll inside the box, not the whole page.
                  data-lenis-prevent=""
                />
              )}
              <FieldError
                id={`${name}-error`}
                message={errors[name]}
                inline={!isMissingError(name, errors[name])}
              />
            </Row>
          );
        })}

        <div className={styles.trap} aria-hidden="true">
          <label>
            Leave this field empty
            <input type="text" name={HONEYPOT} tabIndex={-1} autoComplete="off" />
          </label>
        </div>

        <SendButton
          phase={phase}
          restLabel={restLabel}
          requiredNote={requiredNote}
          thanksNote={thanksNote}
          thanks={copy.sent.body(plainFirstName(state.values.name))}
        />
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
