/**
 * The About copy, in the owner's own words (2026-12-03). It is one text in three
 * parts:
 *   intro  two sentences: the first is the About page's title, the second opens
 *          its text (on the home page they are one large paragraph
 *          that leads into the Process steps)
 *   lead   smaller text beside the portrait
 *   aside  one last line under the lead, in the lighter grey
 */

import type { ParagraphPart } from '@/components/SetParagraph/SetParagraph';

/** The About page's title: the intro's first sentence, in the two lines it is set in. */
export const aboutTitle = ['I help brands stand out', 'in the digital era'] as const;

/** What is left of the intro once the title has taken its first sentence. */
export const aboutIntroRest =
  'My work sits where creativity meets user-friendly interfaces, and my background in design, code, and interaction lets me approach each project from every angle.';

/** The same words for the home page, with a few phrases in the lighter grey (`soft`).
 *  A mark that follows a grey word is grey too: on its own it counts as a separate word
 *  when the reveal splits the lines. */
export const aboutIntro: ParagraphPart[] = [
  { text: 'I help brands ' },
  { text: 'stand out', soft: true },
  { text: ' in the digital era. My work sits where ' },
  { text: 'creativity meets user-friendly interfaces,', soft: true },
  {
    text: ' and my background in design, code, and interaction lets me approach each project from ',
  },
  { text: 'every angle.', soft: true },
];

export const aboutLead =
  'I’m passionate about web technologies, and I believe the best interfaces are invisible, so I pair design thinking with technical precision to create web experiences people remember.';

export const aboutAside = 'Away from the screen, you’ll find me reading, traveling, or journaling.';
