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
 * A "set" paragraph in large type, used by the About and Process sections: the
 * first line starts at the third column of the 12-column grid (where the step
 * titles start), every line then runs to both edges, with tight leading. Lines
 * rise out of a mask one after another (components/Reveal).
 *
 * See SetParagraph.module.css for how the reveal keeps the lines identical to
 * the finished paragraph, and docs/TEXT_REVEAL.md, "Justified or indented
 * paragraphs".
 */
export function SetParagraph({ text, className, when }: SetParagraphProps) {
  const parts = typeof text === 'string' ? [{ text }] : text;

  return (
    <Reveal className={className} when={when}>
      <p className={styles.paragraph} data-reveal="">
        {parts.map((part, index) =>
          part.soft ? (
            <span key={index} className={styles.soft}>
              {whole(part.text)}
            </span>
          ) : (
            <Fragment key={index}>{whole(part.text)}</Fragment>
          )
        )}
      </p>
    </Reveal>
  );
}
