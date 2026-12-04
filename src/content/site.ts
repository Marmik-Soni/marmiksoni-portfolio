/**
 * Single source of truth for the details that appear in more than one place.
 * Change a link or label here and it updates everywhere.
 */
export const site = {
  name: 'Marmik Soni',
  email: 'hello@marmiksoni.co',
  /** The one call to action, used by the navbar and the footer button. */
  contact: { href: '/contact', label: 'Let’s talk' },
  footerHeading: 'Have a project in mind? I’d love to hear about it.',
  /** The small labels over the footer's bottom row. */
  footerLabels: { copyright: 'Copyright', time: 'Local time', socials: 'Socials' },
  introCall: { href: 'https://calendar.app.google/XwTzec2SdUAKvJTN6', label: 'Intro Call' },
  socials: [
    { href: 'https://linkedin.com/in/marmiksoni', label: 'LinkedIn' },
    { href: 'https://bsky.app/profile/marmiksoni.co', label: 'Bluesky' },
  ],
  /** Where the "local time" on the contact page comes from. */
  timeZone: { id: 'Asia/Kolkata', place: 'India' },
  /** The pages in the navbar, in order (the contact link follows them). */
  pages: [
    { href: '/about', label: 'About' },
    { href: '/work', label: 'Work' },
  ],
} as const;
