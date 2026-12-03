/**
 * The projects shown on the home page and in /work/[slug].
 *
 * ⚠️ PLACEHOLDERS. Every entry below is a stand-in so the layout can be judged.
 * Replace the text, the images and the links with the real projects, and add
 * your own pictures to public/images. Nothing here describes real work.
 *
 * The home page shows the first two (see `featured`). Each project's page is
 * /work/<slug>. Order matters: the last project links back to the first.
 *
 * Images: wide ones work best (the home page crops them to whatever room the
 * screen leaves, often about 3:1), with the subject near the middle.
 */
import type { StaticImageData } from 'next/image';
import placeholderOne from '../../public/images/service-motion.jpg';
import placeholderTwo from '../../public/images/service-package.jpg';
import placeholderThree from '../../public/images/service-design.jpg';
import placeholderFour from '../../public/images/service-dev.jpg';
import placeholderFive from '../../public/images/service-strategy.jpg';

export interface ProjectImage {
  src: StaticImageData;
  alt: string;
}

/**
 * One picture in the case study, shown on its own full-width band.
 * "framed" sets the picture in the middle of the band (a screenshot or device
 * mockup); "full" fills the band edge to edge (a photo or a wide layout).
 */
export interface Scene extends ProjectImage {
  fit?: 'framed' | 'full';
  /**
   * The band's colour, any CSS colour. Pick one from the project's own palette.
   * Left out, the band is a soft tint of the page colour that follows light and
   * dark mode.
   */
  tone?: string;
}

export interface Project {
  /** The address: /work/<slug>. Lowercase, with hyphens. */
  slug: string;
  /** Shown very large, so one short word reads best. */
  title: string;
  year: string;
  role: string;
  /** A short description (two or three lines), beside the title on the home page. */
  tagline: string;
  stack: string[];
  /** The live site, if there is one. */
  liveUrl?: string;
  /** The wide image on the home page and at the top of the case study. */
  image: ProjectImage;
  /** The case study text, in order. */
  story: { heading: string; body: string }[];
  /** The pictures after the intro, one band each, top to bottom. */
  scenes: Scene[];
}

export const projects: Project[] = [
  {
    slug: 'project-one',
    title: 'Project One',
    year: '2026',
    role: 'Design and development',
    tagline:
      'A placeholder description of this project: what it is, who it was for and what I did, in two or three short lines.',
    stack: ['Next.js', 'GSAP'],
    liveUrl: 'https://example.com',
    image: { src: placeholderOne, alt: 'Placeholder image for Project One' },
    story: [
      {
        heading: 'The problem',
        body: 'Placeholder. Say what the client needed and what was not working before: a slow site, an unclear message, a design that no longer fit the business.',
      },
      {
        heading: 'What I did',
        body: 'Placeholder. Explain the approach in plain words: what was designed, what was built, and the choices that mattered most.',
      },
      {
        heading: 'The result',
        body: 'Placeholder. Say what changed once it launched, such as speed, enquiries or feedback. Use real numbers only.',
      },
    ],
    scenes: [
      { src: placeholderThree, alt: 'Placeholder picture 1 for Project One', tone: '#c0cac9' },
      { src: placeholderFour, alt: 'Placeholder picture 2 for Project One', fit: 'full' },
      { src: placeholderFive, alt: 'Placeholder picture 3 for Project One' },
    ],
  },
  {
    slug: 'project-two',
    title: 'Project Two',
    year: '2025',
    role: 'Design',
    tagline:
      'Another placeholder description, a little shorter than the first, to see how the layout copes.',
    stack: ['Figma'],
    image: { src: placeholderTwo, alt: 'Placeholder image for Project Two' },
    story: [
      {
        heading: 'The problem',
        body: 'Placeholder. Say what the client needed and what was not working before.',
      },
      {
        heading: 'What I did',
        body: 'Placeholder. Explain the approach in plain words.',
      },
      {
        heading: 'The result',
        body: 'Placeholder. Say what changed once it launched. Use real numbers only.',
      },
    ],
    scenes: [
      { src: placeholderFive, alt: 'Placeholder picture 1 for Project Two' },
      { src: placeholderThree, alt: 'Placeholder picture 2 for Project Two', fit: 'full' },
    ],
  },
  // Projects three to nine exist only so the Work page's grid and its "Show
  // more" button have something to show. They are generated from the numbers
  // below; replace each with a real project, in the shape above.
  ...[
    { n: 'Three', year: '2025', role: 'Design', image: placeholderThree },
    { n: 'Four', year: '2025', role: 'Development', image: placeholderFour },
    { n: 'Five', year: '2024', role: 'Design and development', image: placeholderFive },
    { n: 'Six', year: '2024', role: 'Strategy', image: placeholderOne },
    { n: 'Seven', year: '2024', role: 'Design', image: placeholderTwo },
    { n: 'Eight', year: '2023', role: 'Development', image: placeholderThree },
    { n: 'Nine', year: '2023', role: 'Design and development', image: placeholderFour },
  ].map(({ n, year, role, image }): Project => {
    const title = `Project ${n}`;
    return {
      slug: `project-${n.toLowerCase()}`,
      title,
      year,
      role,
      tagline: 'A placeholder description of this project, in two or three short lines.',
      stack: ['Placeholder'],
      image: { src: image, alt: `Placeholder image for ${title}` },
      story: [
        { heading: 'The problem', body: 'Placeholder. Say what the client needed.' },
        { heading: 'What I did', body: 'Placeholder. Explain the approach in plain words.' },
        { heading: 'The result', body: 'Placeholder. Say what changed. Use real numbers only.' },
      ],
      scenes: [{ src: image, alt: `Placeholder picture for ${title}` }],
    };
  }),
];

/** The two shown on the home page. */
export const featured = projects.slice(0, 2);

export function getProject(slug: string) {
  return projects.find((project) => project.slug === slug);
}

/** The project after this one, wrapping to the first. Null when there is only one. */
export function getNextProject(slug: string) {
  const index = projects.findIndex((project) => project.slug === slug);
  if (index === -1 || projects.length < 2) return null;
  return projects[(index + 1) % projects.length];
}
