/**
 * Every word on the contact page, in one place. Edit it here.
 * The format (numbered prompts beside a column of details) can take
 * inspiration from elsewhere; the words are our own.
 */
export const contactCopy = {
  heading: 'Tell me what you’re building.',

  fields: {
    name: { question: 'First, who am I talking to?', placeholder: 'Your name' },
    email: { question: 'Where should my reply go?', placeholder: 'you@company.com' },
    organization: {
      question: 'Who’s this for?',
      optional: 'Skip if it’s just you',
      placeholder: 'Company or team name',
    },
    services: {
      question: 'Where can I help?',
      optional: 'A few words, or skip',
      placeholder: 'Design, development, something else…',
    },
    message: {
      question: 'So, what’s the idea?',
      placeholder: 'Goals, timing, links. Whatever helps.',
    },
  },

  requiredNote: '* Required',
  /** The Send button's words: at rest, after a failed try, while working, and the two results. */
  send: 'Send message',
  retry: 'Try again',
  sending: 'Sending…',
  delivered: 'Delivered',
  notDelivered: 'Couldn’t send',

  errors: {
    nameMissing: 'I’ll need a name to reply to.',
    emailMissing: 'Add your email so I can write back.',
    emailInvalid: 'That email address doesn’t look right.',
    messageMissing: 'Add a line or two about your idea.',
    tooLong: (limit: number) => `Please keep this to ${limit} characters or fewer.`,
  },

  notices: {
    unavailable:
      'This form can’t send yet. What you wrote is still here, so you can send it by email.',
    failed:
      'Your message didn’t send. What you wrote is still here: try again, or send it by email.',
    emailLink: 'Open in your email app',
  },

  sent: {
    /** Said to a screen reader (with `body`), so the button's "Delivered" is not the only sign. */
    heading: 'Message delivered.',
    /** Also the line that takes the place of "* Required" after a delivery. The name is optional. */
    body: (name: string) =>
      name ? `Thanks, ${name}. I’ll respond soon.` : 'Thanks. I’ll respond soon.',
  },

  /**
   * The note the visitor gets in their own inbox once their message has reached me.
   * Fixed words only: it never repeats what they wrote, so the form can't be used to
   * make this address send someone else's text.
   */
  emails: {
    confirmation: {
      subject: 'Got your message',
      body: (firstName: string) =>
        [
          `Hi ${firstName},`,
          '',
          'Thanks for getting in touch. Your message has reached me and I’ll reply as soon as I can.',
          '',
          'There’s nothing more you need to do. If you think of something to add, just reply to this email.',
          '',
          'Marmik',
        ].join('\n'),
    },
  },

  /** The column beside the form. */
  details: {
    reach: 'Reach me',
    socials: 'Socials',
    time: 'My time',
    /** Shown in place of the email address for a moment after it is copied. */
    copied: 'Copied to clipboard',
  },
} as const;
