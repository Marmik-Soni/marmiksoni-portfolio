/**
 * The About page's achievements: three columns under a heading, each with a
 * small line of kind, a title and a description.
 *
 * ⚠️ The two certificates are real (the owner holds them); the DESCRIPTIONS are a
 * first draft written for the layout, in plain words. Edit them. The third entry
 * is a placeholder that says so on screen: replace it with a real achievement or
 * delete it (the columns then share the width between the ones that are left).
 * No dates, grades or credential IDs are shown because none were given; add them
 * to the description if you want them.
 */
export interface Achievement {
  /** A short line above the title: what kind of recognition it is. */
  kind: string;
  title: string;
  description: string;
}

export const achievementsHeading = 'Achievements';

export const achievements: Achievement[] = [
  {
    kind: 'Professional Certificate',
    title: 'Google UX Design',
    description:
      'Research, wireframes, prototypes and usability testing: taking a design from a first question to something tested with real people.',
  },
  {
    kind: 'Professional Certificate',
    title: 'Google Data Analytics',
    description:
      'Asking sharp questions, then cleaning, analysing and visualising data with spreadsheets, SQL and R to answer them.',
  },
  {
    kind: 'Placeholder',
    title: 'Your next achievement',
    description:
      'Placeholder. Add an award, a certificate, a talk or any milestone you want people to see.',
  },
];
