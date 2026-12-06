import { CONTACT_FIELDS, type ContactField } from '@/lib/contact';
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
 * One piece of text rolling into another, the way the site reveals text: the old lines drift
 * up out of their mask while they fade (`SEND.roll`), and the new ones rise into the same
 * place from below, a little after, with a long soft landing (same hand as `REVEAL`).
 */
function rollLines(
  timeline: gsap.core.Timeline,
  leaving: HTMLElement,
  arriving: HTMLElement,
  at: number
) {
  const motion = SEND.roll;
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
    rollLines(timeline, leaving, arriving, at);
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

/**
 * A blank answer that is missing: its placeholder rolls into the message, in the same place
 * (owner, 2026-12-06: "why don't we use the placeholder as the validation text? Use the same
 * effect as when the message is delivered and the text rolls back to the placeholder"). The
 * message takes the placeholder's room, so nothing on the page moves or jumps, and it goes
 * as soon as the visitor types, as any placeholder does. Only for answers with nothing typed
 * in them (a typed answer that is wrong keeps its words and has a line below it).
 *
 * As in `rollAnswersOut`, a field's own placeholder cannot be moved: the field is hidden
 * (`data-rolling`) and a copy is laid over it, the old words rolling out and the message, in
 * the error colour, rolling in. The caller has React put the message in the field's
 * `placeholder` (red, `aria-invalid`), so when the roll is over the copy goes and the real
 * placeholder shows the same words in the same place. Call it BEFORE that update, so the old
 * placeholder can be read. Returns a function that stops it and puts everything back.
 */
export function rollPlaceholdersTo(
  form: HTMLFormElement,
  messages: Partial<Record<ContactField, string>>
): () => void {
  const targets = CONTACT_FIELDS.map((name) => ({ field: form.elements.namedItem(name), name }))
    .filter((target): target is { field: Field; name: ContactField } => isField(target.field))
    .filter(
      ({ field, name }) =>
        field.value === '' && messages[name] && field.placeholder !== messages[name]
    );
  if (targets.length === 0 || prefersReducedMotion()) return () => {};

  const overlays: HTMLElement[] = [];
  const timeline = gsap.timeline({ onComplete: () => finish() });

  targets.forEach(({ field, name }, index) => {
    const style = getComputedStyle(field);
    const look = {
      fontFamily: style.fontFamily,
      fontSize: style.fontSize,
      fontWeight: style.fontWeight,
      fontStyle: style.fontStyle,
      letterSpacing: style.letterSpacing,
      wordSpacing: style.wordSpacing,
      lineHeight: style.lineHeight,
      whiteSpace: field instanceof HTMLTextAreaElement ? 'pre-wrap' : 'pre',
      overflowWrap: 'break-word',
    } satisfies Partial<CSSStyleDeclaration>;
    const multiline = field instanceof HTMLTextAreaElement;

    const root = document.createElement('div');
    root.className = multiline ? styles.roll : `${styles.roll} ${styles.rollOne}`;
    root.setAttribute('aria-hidden', 'true');
    Object.assign(root.style, {
      left: `${field.offsetLeft}px`,
      top: `${field.offsetTop}px`,
      width: `${field.offsetWidth}px`,
      height: `${field.offsetHeight}px`,
    });
    const leaving = textLayer(
      field.placeholder,
      look,
      getComputedStyle(field, '::placeholder').color
    );
    const arriving = textLayer(messages[name] ?? '', look, 'var(--error)');
    root.append(leaving, arriving);
    field.parentElement?.append(root);
    overlays.push(root);
    field.setAttribute('data-rolling', '');

    rollLines(timeline, leaving, arriving, index * SEND.roll.row);
  });

  // Over (or interrupted, by typing): the copies go and the real placeholders show.
  function finish() {
    overlays.forEach((overlay) => overlay.remove());
    overlays.length = 0;
    targets.forEach(({ field }) => field.removeAttribute('data-rolling'));
  }

  return () => {
    timeline.kill();
    finish();
  };
}
