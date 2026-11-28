/**
 * Single source of truth for the details that appear in more than one place.
 * Change a link or label here and it updates everywhere.
 */
export const site = {
  name: 'Marmik Soni',
  email: 'hello@marmiksoni.co',
  /** The one call to action, used by the navbar and the footer button. */
  contact: { href: '/contact', label: 'Drop me a line' },
  footerHeading: 'Have a project in mind? I’d love to hear about it.',
  introCall: { href: 'https://calendar.app.google/XwTzec2SdUAKvJTN6', label: 'Intro Call' },
  socials: [
    { href: 'https://linkedin.com/in/marmiksoni', label: 'LinkedIn' },
    { href: 'https://bsky.app/profile/marmiksoni.co', label: 'Bluesky' },
  ],
  /** Sections of the home page, in the order they appear. */
  sections: [
    { id: 'about', label: 'About' },
    { id: 'work', label: 'Work' },
  ],
} as const;
