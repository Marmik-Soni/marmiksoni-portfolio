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
  send: 'Send message',
  sending: 'Sending…',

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
    heading: 'Message sent.',
    body: (name: string) => `Thanks, ${name}. It’s on its way to me.`,
  },

  /** The column beside the form. */
  details: {
    reach: 'Reach me',
    elsewhere: 'Elsewhere',
    now: 'Right now',
    availability: 'Available for new opportunities.',
    time: 'My time',
  },
} as const;
