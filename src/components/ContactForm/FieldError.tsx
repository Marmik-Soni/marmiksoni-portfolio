'use client';

import { useState } from 'react';
import styles from './FieldError.module.css';

/**
 * What is wrong with an answer. An answer left empty shows it in its own place, as the
 * placeholder, rolled into it (the form's `placeholder` props, `rollPlaceholdersTo`); then
 * this is only the words for a screen reader. An answer with something typed in it keeps its
 * words, so the message is a line below: it is always in the page, closed, and the line
 * rises out of its mask as the room for it opens and, once the answer is put right, drops
 * back into it as the room closes (the arrival backwards, FieldError.module.css). Mounting
 * it only when there was a message made it appear at once, and everything below it jump by
 * its height (owner, 2026-12-06). It keeps the last message while it leaves, so the words
 * are there to drop.
 */
export function FieldError({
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
