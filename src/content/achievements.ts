/**
 * The About page's achievements, laid out as a bento grid of tiles.
 *
 * ⚠️ The two certificates are real (the owner holds them); the DESCRIPTIONS are a
 * first draft written for the layout, in plain words. Edit them. The third card
 * is a placeholder that says so on screen: replace it with a real achievement or
 * delete it (and its tile). No dates, grades or credential IDs are shown because
 * none were given; add them to the description if you want them.
 *
 * Tiles are placed on a 12-column grid (`start` is the first column, `span` how
 * many it covers), three rows of equal height. Each row's spans must add up to
 * 12. On tablets the tiles reflow to two columns and on phones only the cards
 * remain (see Achievements.module.css), so order the tiles as you want them read.
 */

export type AchievementIcon = 'design' | 'data' | 'plus';

export interface Achievement {
  /** A short line above the title: what kind of recognition it is. */
  kind: string;
  title: string;
  description: string;
  icon: AchievementIcon;
  /** The card's colour. Soft and light: the text on it is always dark. */
  tone: string;
  /** Shown as a placeholder (and says so on the card). */
  placeholder?: boolean;
}

export type ArtVariant = 'rings' | 'orbs' | 'bars';

export type Tile = { start: number; span: number } & (
  | { type: 'card'; achievement: Achievement }
  /** A dark tile with an abstract picture. Decorative. */
  | { type: 'art'; variant: ArtVariant }
  /** A plain grey tile, only there to give the grid its rhythm. Decorative. */
  | { type: 'blank' }
);

const uxDesign: Achievement = {
  kind: 'Professional Certificate',
  title: 'Google UX Design',
  description:
    'Research, wireframes, prototypes and usability testing: taking a design from a first question to something tested with real people.',
  icon: 'design',
  tone: '#d8e3da',
};

const dataAnalytics: Achievement = {
  kind: 'Professional Certificate',
  title: 'Google Data Analytics',
  description:
    'Asking sharp questions, then cleaning, analysing and visualising data with spreadsheets, SQL and R to answer them.',
  icon: 'data',
  tone: '#e6dccd',
};

const next: Achievement = {
  kind: 'Placeholder',
  title: 'Your next achievement',
  description:
    'Placeholder. Add an award, a certificate, a talk or any milestone you want people to see.',
  icon: 'plus',
  tone: '#d6dcea',
  placeholder: true,
};

export const achievementTiles: Tile[] = [
  // Row 1
  { type: 'card', achievement: uxDesign, start: 1, span: 5 },
  { type: 'art', variant: 'rings', start: 6, span: 4 },
  { type: 'blank', start: 10, span: 3 },
  // Row 2
  { type: 'blank', start: 1, span: 3 },
  { type: 'art', variant: 'orbs', start: 4, span: 4 },
  { type: 'card', achievement: dataAnalytics, start: 8, span: 5 },
  // Row 3
  { type: 'card', achievement: next, start: 1, span: 5 },
  { type: 'blank', start: 6, span: 3 },
  { type: 'art', variant: 'bars', start: 9, span: 4 },
];
