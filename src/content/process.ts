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
import consultation from '../../public/images/steps/consultation.webp';
import design from '../../public/images/steps/design.webp';
import development from '../../public/images/steps/development.webp';
import launch from '../../public/images/steps/launch.webp';
import technology from '../../public/images/steps/technology.webp';
import type { ParagraphPart } from '@/components/SetParagraph/SetParagraph';

/**
 * Not shown since 2026-12-29: the owner replaced it with the About intro (`aboutIntro`),
 * which now leads into the steps. To bring it back, pass it to SetParagraph in Process.tsx.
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
   * Shown beside the text from 1024px up. One set: this website itself, from its brief to its
   * launch, drawn from its own screens on the same grey as the portrait's wall. 2400 x 1458,
   * the subject near the middle (cropped to 16:9). Nothing in them is a made-up client.
   */
  photo: StaticImageData;
}

export const processSteps: ProcessStep[] = [
  {
    title: 'Consultation',
    photo: consultation,
    description:
      'I start by learning about your vision, goals and audience, then turn them into a clear brief covering requirements, user flows, content and technical constraints.',
  },
  {
    title: 'Design & Concept',
    photo: design,
    description:
      'I design the interface in Figma, from wireframes to high-fidelity prototypes with real content, so you can click through the experience and give feedback before any code is written.',
  },
  {
    title: 'Technology Selection',
    photo: technology,
    description:
      'I choose the stack that fits your project: framework, CMS, hosting and animation tools, balancing performance, security and how easily it can be maintained and grown.',
  },
  {
    title: 'Development',
    photo: development,
    description:
      'I build it in clean, accessible, component-based code, responsive on every screen and tested across browsers and devices, with a live staging link so you can follow every step.',
  },
  {
    title: 'Launch',
    photo: launch,
    description:
      'I run final checks on speed, accessibility and SEO, deploy, and set up analytics and structured data for search and AI visibility, then hand over documentation and ongoing support.',
  },
];
