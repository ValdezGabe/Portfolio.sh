/** Public-facing site details. Keep in sync with data/about.md. */
export const site = {
  name: 'Gabe Valdez',
  email: 'gabemakanavaldez@gmail.com',
  linkedin: 'https://www.linkedin.com/in/gabemvaldez/',
  github: 'https://github.com/ValdezGabe',
  aegisRepo: 'https://github.com/ValdezGabe/aegis',

  /** Header nav: each item asks the AI a question. */
  nav: [
    { label: 'projects', question: 'What have you built?' },
    { label: 'experience', question: 'Walk me through your experience.' },
    { label: 'certs', question: 'What certs do you have?' },
    { label: 'contact', question: 'How do I reach you?' },
  ],

  suggestions: [
    'What have you built?',
    'Tell me about ORTSOC',
    'What certs do you have?',
    'How do I reach you?',
  ],

  /**
   * Client-side mirrors of the server limits (api/src/limits.ts). The server
   * is the source of truth; these just give faster feedback.
   */
  limits: {
    maxMessageChars: 1000,
    maxTurns: 20,
  },
} as const
