import { CONTACT_FIELDS } from '@/lib/contact';
import { gsap, SplitText } from '@/lib/gsap';
import { prefersReducedMotion, REVEAL, SEND } from '@/lib/motion';
import styles from './ContactForm.module.css';

type Field = HTMLInputElement | HTMLTextAreaElement;

const isField = (element: unknown): element is Field =>
  element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement;

/** The site's own line masks, as in `Reveal`: lines split, each behind a mask. */
const LINES = {
  type: 'lines',
  mask: 'lines',
  linesClass: 'reveal-line',
  aria: 'none',
  // Keep the visitor's own line breaks and spaces: the lines must break where they did.
  reduceWhiteSpace: false,
} as const;

/** One piece of text laid over a field: same type, same place, in the colour given. */
function textLayer(text: string, look: Partial<CSSStyleDeclaration>, color: string) {
  const element = document.createElement('div');
  element.className = styles.rollText;
  element.textContent = text;
  Object.assign(element.style, look, { color });
  return element;
}

/**
 * Empties the form after a delivery as a roll, the way the site reveals text: in each
 * answer that has something in it, the typed words drift up out of their mask while
 * they fade, and the placeholder rises into the same place (`SEND.roll`, same hand as
 * `REVEAL`). Returns a function that stops it and puts everything back, for when the
 * visitor starts typing meanwhile.
 *
 * A field's own text cannot be moved, so each answer gets a copy laid over it for the
 * length of the roll: the real field is emptied at once and its text and placeholder
 * hidden (`data-rolling`), the copy shows the old words and the new ones, and when the
 * roll is over the copy goes and the real placeholder takes its place, in the same
 * spot, so nothing jumps. The message box, which grows with what is typed, closes to
 * its empty height over the same time (a transition in the CSS, between two heights in
 * pixels, since it cannot move to or from `auto`).
 */
export function rollAnswersOut(form: HTMLFormElement): () => void {
  const fields = CONTACT_FIELDS.map((name) => form.elements.namedItem(name)).filter(isField);
  const typed = fields.map((field) => field.value);
  if (typed.every((value) => value === '')) return () => {};

  // Read everything the layers need before anything is hidden or emptied.
  const looks = fields.map((field) => {
    const style = getComputedStyle(field);
    return {
      look: {
        fontFamily: style.fontFamily,
        fontSize: style.fontSize,
        fontWeight: style.fontWeight,
        fontStyle: style.fontStyle,
        letterSpacing: style.letterSpacing,
        wordSpacing: style.wordSpacing,
        lineHeight: style.lineHeight,
        whiteSpace: field instanceof HTMLTextAreaElement ? 'pre-wrap' : 'pre',
        overflowWrap: 'break-word',
      } satisfies Partial<CSSStyleDeclaration>,
      ink: style.color,
      hint: getComputedStyle(field, '::placeholder').color,
    };
  });
  const message = form.elements.namedItem('message');
  const box = message instanceof HTMLTextAreaElement ? message : null;
  const from = box?.offsetHeight ?? 0;

  // With reduced motion the answers are simply emptied.
  if (prefersReducedMotion()) {
    fields.forEach((field) => (field.value = ''));
    return () => {};
  }

  const rolling = fields.filter((_, index) => typed[index] !== '');
  rolling.forEach((field) => field.setAttribute('data-rolling', ''));
  if (box) box.style.height = `${from}px`;
  fields.forEach((field) => (field.value = ''));

  // Where the empty message box comes to rest: measured, because on a phone its
  // placeholder wraps to two lines. Back to where it was, then on to there.
  let to = from;
  if (box) {
    box.style.height = '';
    to = box.getBoundingClientRect().height;
    box.style.height = `${from}px`;
    void box.offsetHeight;
    box.style.height = `${to}px`;
  }

  const overlays: HTMLElement[] = [];
  const motion = SEND.roll;
  const timeline = gsap.timeline({ onComplete: () => finish() });

  fields.forEach((field, index) => {
    if (typed[index] === '') return;
    const { look, ink, hint } = looks[index];
    const multiline = field instanceof HTMLTextAreaElement;

    const root = document.createElement('div');
    root.className = multiline ? styles.roll : `${styles.roll} ${styles.rollOne}`;
    root.setAttribute('aria-hidden', 'true');
    Object.assign(root.style, {
      left: `${field.offsetLeft}px`,
      top: `${field.offsetTop}px`,
      width: `${field.offsetWidth}px`,
      height: `${multiline ? Math.max(from, to) : field.offsetHeight}px`,
    });
    const leaving = textLayer(typed[index], look, ink);
    const arriving = textLayer(field.placeholder, look, hint);
    root.append(leaving, arriving);
    field.parentElement?.append(root);
    overlays.push(root);

    // Rows follow one another, top to bottom, like lines in a reveal.
    const at = rolling.indexOf(field) * motion.row;
    const out = SplitText.create(leaving, LINES).lines;
    const arrive = SplitText.create(arriving, LINES).lines;

    timeline
      .to(
        out,
        {
          yPercent: -REVEAL.from,
          duration: motion.out,
          ease: 'power2.inOut',
          stagger: REVEAL.stagger,
        },
        at
      )
      .to(
        out,
        { opacity: 0, duration: motion.outFade, ease: 'power1.in', stagger: REVEAL.stagger },
        at
      )
      .fromTo(
        arrive,
        { yPercent: REVEAL.from },
        { yPercent: 0, duration: motion.in, ease: REVEAL.ease, stagger: REVEAL.stagger },
        at + motion.overlap
      )
      .fromTo(
        arrive,
        { opacity: 0 },
        {
          opacity: 1,
          duration: REVEAL.fade.duration,
          ease: REVEAL.fade.ease,
          stagger: REVEAL.stagger,
        },
        at + motion.overlap
      );
  });

  // Over: the copies go, and the real placeholders (the same words in the same
  // place) show. Safe to run twice (it also runs when the visitor interrupts).
  function finish() {
    overlays.forEach((overlay) => overlay.remove());
    overlays.length = 0;
    rolling.forEach((field) => field.removeAttribute('data-rolling'));
    if (box) box.style.height = '';
  }

  return () => {
    timeline.kill();
    finish();
  };
}
