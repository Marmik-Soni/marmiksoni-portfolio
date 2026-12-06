'use client';

import type { ReactNode } from 'react';
import pill from '@/components/PillButton/pill.module.css';
import { contactCopy as copy } from '@/content/contactCopy';
import { useMagnetic } from '@/hooks/useMagnetic';
import { MAGNET } from '@/lib/motion';
import styles from './SendButton.module.css';

/** What the Send button is doing: what it shows changes for each, never its size. */
export type SendPhase = 'idle' | 'sending' | 'sent' | 'failed';

/** Which way a note under the button is facing: shown, arriving, leaving, or waiting. */
export type NoteState = 'on' | 'in' | 'out' | 'off';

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

interface SendButtonProps {
  phase: SendPhase;
  /** What the button says at rest ("Send message", or "Try again" after a failed try). */
  restLabel: string;
  /** "* Required", and the thank-you line, each rolling in or out (ContactForm). */
  requiredNote: NoteState;
  thanksNote: NoteState;
  thanks: string;
}

/**
 * The button on the form's right edge, the note on its own line below it, on the answers'
 * left edge. The button is the site's pill, magnetic, and never changes size: what is
 * inside changes (a spinner while it works, then a tick or a cross), each state a layer
 * over the same place. The hidden `ghost` copy of "Send message" is the only thing in the
 * flow, so it also keeps the width. It is aria-disabled, not disabled, so keyboard focus
 * stays on it. The note is "* Required" until a message is delivered, then the thank-you
 * line; the two roll into each other, always upward, as text does in a reveal.
 */
export function SendButton({
  phase,
  restLabel,
  requiredNote,
  thanksNote,
  thanks,
}: SendButtonProps) {
  const sendRef = useMagnetic(MAGNET.strong);
  const delivered = phase === 'sent';

  return (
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
          {thanks}
        </span>
      </p>
    </div>
  );
}
