/** A word with a hyphen inside it ("user-friendly"): letters, a hyphen, letters. */
const HYPHENATED = /([\p{L}\p{N}’']+(?:-[\p{L}\p{N}’']+)+)/u;

/**
 * Holds every hyphenated word in a block together on one line, so the lines the split
 * measures are the lines the plain text has once the split is reverted.
 *
 * SplitText measures where lines break with each word in an inline-block, which cannot
 * break inside itself, so it never cuts "high-fidelity" in two. The browser does, after
 * the hyphen, once the text is plain again: the lines re-wrap when the reveal ends, a
 * block can lose a line, and everything below it jumps a second or two after it
 * appeared. A no-wrap span makes the plain text keep the word whole too (the same
 * rule as `whole()` in SetParagraph: "no cutting words", owner, 2026-12-06). The span
 * is in the DOM before the split, so the revert brings it back with the text. Text that
 * is already held together (SetParagraph's own spans) is left alone. Only for text that
 * React never updates, which is what `data-reveal` is for.
 */
export function keepHyphenatedWordsWhole(block: HTMLElement) {
  const found: Text[] = [];
  const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (HYPHENATED.test(node.nodeValue ?? '')) found.push(node as Text);
  }

  found.forEach((text) => {
    const parent = text.parentElement;
    if (!parent || getComputedStyle(parent).whiteSpace.startsWith('nowrap')) return;

    // split() with a capture group alternates: plain text, a word, plain text, a word...
    const pieces: Array<string | HTMLSpanElement> = [];
    text.data.split(HYPHENATED).forEach((piece, index) => {
      if (piece === '') return;
      if (index % 2 === 0) {
        pieces.push(piece);
        return;
      }
      const whole = document.createElement('span');
      whole.style.whiteSpace = 'nowrap';
      whole.textContent = piece;
      pieces.push(whole);
    });
    text.replaceWith(...pieces);
  });
}
