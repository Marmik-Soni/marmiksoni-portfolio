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
 *
 * The case studies of projects one and two show screens of two made-up websites
 * (public/images/placeholders), so the layout can be judged with something website-like
 * in it.
 *
 * Projects one and two show a flat pastel panel instead of their image
 * (`preview`), with a made-up brand name faint in the middle. Give any project a
 * `preview: { tone, brand }` to do the same, or remove it to show the photo again.
 */
import type { StaticImageData } from 'next/image';
import placeholderOne from '../../public/images/service-motion.jpg';
import placeholderTwo from '../../public/images/service-package.jpg';
import placeholderThree from '../../public/images/service-design.jpg';
import placeholderFour from '../../public/images/service-dev.jpg';
import placeholderFive from '../../public/images/service-strategy.jpg';
import fernhavenHome from '../../public/images/placeholders/fernhaven-desktop-1.webp';
import fernhavenShop from '../../public/images/placeholders/fernhaven-desktop-2.webp';
import fernhavenWide from '../../public/images/placeholders/fernhaven-wide.webp';
import fernhavenPhoneHome from '../../public/images/placeholders/fernhaven-phone-1.webp';
import fernhavenPhoneShop from '../../public/images/placeholders/fernhaven-phone-2.webp';
import fernhavenPhoneMenu from '../../public/images/placeholders/fernhaven-phone-3.webp';
import quillstoneHome from '../../public/images/placeholders/quillstone-desktop-1.webp';
import quillstoneShop from '../../public/images/placeholders/quillstone-desktop-2.webp';
import quillstoneWide from '../../public/images/placeholders/quillstone-wide.webp';
import quillstonePhoneHome from '../../public/images/placeholders/quillstone-phone-1.webp';
import quillstonePhoneShop from '../../public/images/placeholders/quillstone-phone-2.webp';
import quillstonePhoneMenu from '../../public/images/placeholders/quillstone-phone-3.webp';

export interface ProjectImage {
  src: StaticImageData;
  alt: string;
}

/**
 * One way of showing the website in a case study, on a full-width band of the
 * project's colour:
 * - "laptop": a desktop screenshot inside a drawn laptop (16:10, 1600px wide or more)
 * - "screen": a desktop screenshot on its own (16:10, 1600px wide or more)
 * - "full": a picture that fills the band edge to edge (16:10, 2000px wide or more)
 * - "phones": three phone screenshots side by side (390 by 844, at twice the size)
 */
export type Scene =
  | ({ show: 'laptop' | 'screen' | 'full' } & ProjectImage)
  | { show: 'phones'; screens: [ProjectImage, ProjectImage, ProjectImage] };

/** One part of the case study: a short title beside its text, then its pictures. */
export interface Chapter {
  /** The small grey word above the title: "The problem". */
  label: string;
  /** One plain sentence that says the point, so skimming the titles tells the story. */
  title: string;
  /** The paragraphs. One to three, 40 to 80 words each, read best. */
  body: string[];
  /** The website, shown under the text. Leave out for a chapter of text only. */
  scenes?: Scene[];
}

export interface Project {
  /** The address: /work/<slug>. Lowercase, with hyphens. */
  slug: string;
  /** Shown very large, so one short word reads best. */
  title: string;
  year: string;
  /** What you did on it. Shown as "Role" on /work. */
  role: string;
  /** The areas of expertise it drew on, one short line each: beside its picture on the home page. */
  expertise: string[];
  /**
   * Where the client is, for the Location column on /work. Every project below
   * says "Placeholder": put the real city or country there.
   */
  location: string;
  /**
   * A short description (two or three lines): beside the title on the home page, and
   * large at the start of the case study.
   */
  tagline: string;
  stack: string[];
  /** The live site, if there is one. */
  liveUrl?: string;
  /** The wide image on the home page and at the top of the case study. */
  image: ProjectImage;
  /**
   * A flat pastel panel shown instead of `image` wherever the project is
   * previewed (home page, /work, the next-project link and the top of its case
   * study). `tone` is any CSS colour: keep it soft. `brand` is the name set faint
   * in the middle, like a client's wordmark: a MADE-UP name here, not a real brand
   * or client; replace it with the real client's name when there is one. The role
   * and year sit even fainter in the corners. Leave `preview` out and the photo
   * is shown.
   */
  preview?: { tone: string; brand: string };
  /**
   * The colour behind the website's screens in the case study, any CSS colour from the
   * project's own palette. Left out, it is a soft tint of the page that follows light
   * and dark mode.
   */
  tone?: string;
  /** The case study, top to bottom. */
  chapters: Chapter[];
}

export const projects: Project[] = [
  {
    slug: 'project-one',
    title: 'Project One',
    year: '2026',
    role: 'Design and development',
    expertise: ['Design', 'Development'],
    location: 'Placeholder',
    tagline:
      'A placeholder description of this project: what it is, who it was for and what I did, in two or three short lines.',
    stack: ['Next.js', 'GSAP'],
    liveUrl: 'https://example.com',
    image: { src: placeholderOne, alt: 'Placeholder image for Project One' },
    preview: { tone: '#d7e6dd', brand: 'Fernhaven' },
    tone: '#b9cfc2',
    chapters: [
      {
        label: 'The problem',
        title: 'What was not working before, in one sentence',
        body: [
          'Placeholder. Say who the client is and what they came with: a slow site, an unclear message, a design that no longer fit the business. Keep it to what a visitor or the client could feel, and leave out the technical detail.',
          'Then say what had to be true at the end for the work to count as done. One or two clear goals are enough, and they set up the result at the bottom of the page.',
        ],
        scenes: [{ show: 'full', src: fernhavenWide, alt: 'Placeholder: Fernhaven artwork' }],
      },
      {
        label: 'The design',
        title: 'The idea that shaped every page',
        body: [
          'Placeholder. Explain the main design decision in plain words and why it fits this client. The screens below show it, so the text only has to point at what to notice: the type, the colour, the order things come in.',
          'Name one thing that was tried and dropped, if there was one. It shows the thinking better than a list of features does.',
        ],
        scenes: [
          {
            show: 'laptop',
            src: fernhavenHome,
            alt: 'Placeholder: Fernhaven home page on a laptop',
          },
          { show: 'screen', src: fernhavenShop, alt: 'Placeholder: Fernhaven shop page' },
        ],
      },
      {
        label: 'The build',
        title: 'How it works on a phone, where most people see it',
        body: [
          'Placeholder. Say how it was built and what that gives the client: fast pages, text they can change themselves, motion that stays smooth on an older phone. Mention a tool only when it explains a choice.',
        ],
        scenes: [
          {
            show: 'phones',
            screens: [
              { src: fernhavenPhoneHome, alt: 'Placeholder: Fernhaven home page on a phone' },
              { src: fernhavenPhoneShop, alt: 'Placeholder: Fernhaven shop page on a phone' },
              { src: fernhavenPhoneMenu, alt: 'Placeholder: Fernhaven menu on a phone' },
            ],
          },
        ],
      },
      {
        label: 'The result',
        title: 'What changed once it was live',
        body: [
          'Placeholder. Say what happened after launch, such as speed, enquiries or what the client said. Use real numbers only, and go back to the goals from the start.',
        ],
      },
    ],
  },
  {
    slug: 'project-two',
    title: 'Project Two',
    year: '2025',
    role: 'Design',
    expertise: ['Design'],
    location: 'Placeholder',
    tagline:
      'Another placeholder description, a little shorter than the first, to see how the layout copes.',
    stack: ['Figma'],
    image: { src: placeholderTwo, alt: 'Placeholder image for Project Two' },
    preview: { tone: '#f0ddd0', brand: 'Quillstone' },
    tone: '#e3c9b9',
    chapters: [
      {
        label: 'The problem',
        title: 'What was not working before, in one sentence',
        body: [
          'Placeholder. Say who the client is and what they came with: a slow site, an unclear message, a design that no longer fit the business. Keep it to what a visitor or the client could feel, and leave out the technical detail.',
          'Then say what had to be true at the end for the work to count as done. One or two clear goals are enough, and they set up the result at the bottom of the page.',
        ],
        scenes: [{ show: 'full', src: quillstoneWide, alt: 'Placeholder: Quillstone artwork' }],
      },
      {
        label: 'The design',
        title: 'The idea that shaped every page',
        body: [
          'Placeholder. Explain the main design decision in plain words and why it fits this client. The screens below show it, so the text only has to point at what to notice: the type, the colour, the order things come in.',
          'Name one thing that was tried and dropped, if there was one. It shows the thinking better than a list of features does.',
        ],
        scenes: [
          {
            show: 'laptop',
            src: quillstoneHome,
            alt: 'Placeholder: Quillstone home page on a laptop',
          },
          { show: 'screen', src: quillstoneShop, alt: 'Placeholder: Quillstone shop page' },
        ],
      },
      {
        label: 'The build',
        title: 'How it works on a phone, where most people see it',
        body: [
          'Placeholder. Say how it was built and what that gives the client: fast pages, text they can change themselves, motion that stays smooth on an older phone. Mention a tool only when it explains a choice.',
        ],
        scenes: [
          {
            show: 'phones',
            screens: [
              { src: quillstonePhoneHome, alt: 'Placeholder: Quillstone home page on a phone' },
              { src: quillstonePhoneShop, alt: 'Placeholder: Quillstone shop page on a phone' },
              { src: quillstonePhoneMenu, alt: 'Placeholder: Quillstone menu on a phone' },
            ],
          },
        ],
      },
      {
        label: 'The result',
        title: 'What changed once it was live',
        body: [
          'Placeholder. Say what happened after launch, such as speed, enquiries or what the client said. Use real numbers only, and go back to the goals from the start.',
        ],
      },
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
      expertise: [role],
      location: 'Placeholder',
      tagline: 'A placeholder description of this project, in two or three short lines.',
      stack: ['Placeholder'],
      image: { src: image, alt: `Placeholder image for ${title}` },
      chapters: [
        {
          label: 'The problem',
          title: 'What was not working before, in one sentence',
          body: ['Placeholder. Say what the client needed and what was in the way.'],
          scenes: [{ show: 'laptop', src: image, alt: `Placeholder picture for ${title}` }],
        },
        {
          label: 'The result',
          title: 'What changed once it was live',
          body: ['Placeholder. Say what changed. Use real numbers only.'],
        },
      ],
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
