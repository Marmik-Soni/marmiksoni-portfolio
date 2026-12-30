import { Fragment } from 'react';
import { Reveal } from '@/components/Reveal/Reveal';
import styles from './SetParagraph.module.css';

/** A piece of the paragraph. `soft` pieces are shown in the lighter grey. */
export interface ParagraphPart {
  text: string;
  soft?: boolean;
}

interface SetParagraphProps {
  /** The text, in order. A plain string is one piece. */
  text: string | ParagraphPart[];
  /** Placement from the parent (grid area, margins). The paragraph sets its own type. */
  className?: string;
  /** "load" when the paragraph is on screen as the page opens; "scroll" otherwise. */
  when?: 'load' | 'scroll';
  /** Beside a picture from 1024px up: left-aligned, no indent, its capitals on the top edge. */
  beside?: boolean;
}

/** A word with a hyphen inside it ("user-friendly"): letters, a hyphen, letters. */
const HYPHENATED = /([\p{L}\p{N}’']+(?:-[\p{L}\p{N}’']+)+)/u;

/**
 * Words are never cut, and that includes at a hyphen. The reveal splits the text at
 * spaces and measures each word as one unbreakable box, so its lines never break
 * "user-friendly" in two; the plain paragraph that replaces them does, unless the word
 * is held together. Then both break the same way (and no word is cut in half).
 */
function whole(text: string) {
  return text.split(HYPHENATED).map((piece, index) =>
    index % 2 === 1 ? (
      <span key={index} className={styles.whole}>
        {piece}
      </span>
    ) : (
      piece
    )
  );
}

/**
 * Grey words, each in a span of its own that holds the word whole. One span round the
 * whole phrase would run over a line end, and with a held word inside it the reveal
 * breaks the lines in other places than the plain paragraph: the text then jumps when
 * the reveal ends.
 */
function softWords(text: string) {
  return text.split(/(\s+)/).map((piece, index) =>
    index % 2 === 0 && piece ? (
      <span key={index} className={`${styles.soft} ${styles.whole}`}>
        {piece}
      </span>
    ) : (
      piece
    )
  );
}

/**
 * A "set" paragraph in large type, used above the Process steps: the
 * first line starts at the third column of the 12-column grid (where the step
 * titles start), the lines after it run to both edges on wide screens (left-aligned below 1024px). Lines
 * rise out of a mask one after another (components/Reveal).
 *
 * See SetParagraph.module.css for how the reveal keeps the lines identical to
 * the finished paragraph, and docs/TEXT_REVEAL.md, "Justified or indented
 * paragraphs".
 */
export function SetParagraph({ text, className, when, beside }: SetParagraphProps) {
  const parts = typeof text === 'string' ? [{ text }] : text;

  return (
    <Reveal className={`${styles.measure} ${className ?? ''}`} when={when}>
      <p className={`${styles.paragraph} ${beside ? styles.beside : ''}`} data-reveal="">
        {parts.map((part, index) =>
          part.soft ? (
            <Fragment key={index}>{softWords(part.text)}</Fragment>
          ) : (
            <Fragment key={index}>{whole(part.text)}</Fragment>
          )
        )}
      </p>
    </Reveal>
  );
}
