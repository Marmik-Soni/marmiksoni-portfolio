/**
 * The About copy, in the owner's own words (2026-12-03). It is one text in three
 * parts:
 *   intro  two sentences: the first is the About page's title, the second opens
 *          its text (on the home page they are one large paragraph
 *          that leads into the Process steps)
 *   lead   smaller text, on the About page only
 *   aside  one last line under the lead, in the lighter grey, on the About page only
 */

import type { ParagraphPart } from '@/components/SetParagraph/SetParagraph';

/** The About page's title: the intro's first sentence, in the two lines it is set in. */
export const aboutTitle = ['I help brands stand out', 'in the digital era'] as const;

/** What is left of the intro once the title has taken its first sentence. */
export const aboutIntroRest =
  'My work sits where creativity meets user-friendly interfaces, and my background in design, code, and interaction lets me approach each project from every angle.';

/**
 * The same words for the home page: the key phrases dark, the rest in the lighter grey
 * (`soft`). To swap them round, move `soft` to the other pieces. Keep a comma or full
 * stop in the same piece as the word before it: on its own it counts as a word when the
 * reveal splits the lines.
 */
export const aboutIntro: ParagraphPart[] = [
  { text: 'I help brands ', soft: true },
  { text: 'stand out' },
  { text: ' in the digital era. My work sits where ', soft: true },
  { text: 'creativity meets user-friendly interfaces,' },
  {
    text: ' and my background in design, code, and interaction lets me approach each project from ',
    soft: true,
  },
  { text: 'every angle.' },
];

export const aboutLead =
  'I’m passionate about web technologies, and I believe the best interfaces are invisible, so I pair design thinking with technical precision to create web experiences people remember.';

export const aboutAside = 'Away from the screen, you’ll find me reading, traveling, or journaling.';
