/**
 * The "process" section on the home page: an intro line, then the steps of how
 * a project runs from first call to launch.
 *
 * ⚠️ DRAFT COPY. The intro is a first-person paraphrase of the reference's
 * wording and the step descriptions are written to be technical, but none of it
 * has been reviewed. Edit freely; the layout adapts to any length.
 *
 * Keep the number of steps small (five reads well). Each title is shown very
 * large, so short words work best.
 */

import type { StaticImageData } from 'next/image';
import consultation from '../../public/images/services/consultation.webp';
import design from '../../public/images/services/design.webp';
import development from '../../public/images/services/development.webp';
import launch from '../../public/images/services/launch.webp';
import technology from '../../public/images/services/technology.webp';
import type { ParagraphPart } from '@/components/SetParagraph/SetParagraph';

/**
 * Not shown since 2026-12-29: the owner replaced it with the About intro (`aboutIntro`),
 * beside the portrait. To bring it back, pass it to SetParagraph in Editorial.tsx.
 */
export const processIntro: ParagraphPart[] = [
  { text: 'I prioritise ' },
  { text: 'close collaboration', soft: true },
  { text: ' with you at every step, giving your preferences personal attention ' },
  { text: 'so you never have to worry', soft: true },
  { text: ' about being left out of the process or ending up disappointed.' },
];

export interface ProcessStep {
  title: string;
  description: string;
  /**
   * Shown when the service is chosen (16:9, cropped to 5:4 or 4:3). One set: hands in silhouette holding a device, with this
   * website's own brief, design, tools and pages on it. Photos: Lorin Both, Unsplash License.
   */
  picture: { src: StaticImageData; alt: string };
}

export const processSteps: ProcessStep[] = [
  {
    title: 'Consultation',
    picture: {
      src: consultation,
      alt: 'Two hands holding a tablet with a project brief and a plan of the pages',
    },
    description:
      'I start by learning about your vision, goals and audience, then turn them into a clear brief covering requirements, user flows, content and technical constraints.',
  },
  {
    title: 'Design & Concept',
    picture: {
      src: design,
      alt: 'A hand holding a tablet with the structure, type and finished screen of a home page',
    },
    description:
      'I design the interface in Figma, from wireframes to high-fidelity prototypes with real content, so you can click through the experience and give feedback before any code is written.',
  },
  {
    title: 'Technology Selection',
    picture: {
      src: technology,
      alt: 'A hand holding a tablet with the tools a website is built with',
    },
    description:
      'I choose the stack that fits your project: framework, CMS, hosting and animation tools, balancing performance, security and how easily it can be maintained and grown.',
  },
  {
    title: 'Development',
    picture: {
      src: development,
      alt: 'Two hands holding a laptop with one page on a laptop, a tablet and a phone',
    },
    description:
      'I build it in clean, accessible, component-based code, responsive on every screen and tested across browsers and devices, with a live staging link so you can follow every step.',
  },
  {
    title: 'Launch',
    picture: { src: launch, alt: 'A hand holding a phone with the finished website' },
    description:
      'I run final checks on speed, accessibility and SEO, deploy, and set up analytics and structured data for search and AI visibility, then hand over documentation and ongoing support.',
  },
];
