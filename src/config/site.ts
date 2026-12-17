/** Public-facing site details. Keep in sync with data/about.md. */
export const site = {
  name: 'Gabe Valdez',
  email: 'gabemakanavaldez@gmail.com',
  linkedin: 'https://www.linkedin.com/in/gabemvaldez/',
  github: 'https://github.com/ValdezGabe',

  /**
   * Sidebar. Clicking an entry asks the AI its question. A section can list
   * child entries (one per job or project). Keep in sync with data/about.md.
   */
  sidebar: [
    { id: 'about', label: 'about', question: 'Give me the quick version: who are you?' },
    {
      id: 'experience',
      label: 'experience',
      question: 'Walk me through your experience.',
      items: [
        { id: 'concora', label: 'concora credit', question: 'What did you do as an InfoSec intern at Concora Credit?' },
        { id: 'ortsoc', label: 'ortsoc', question: 'Tell me about your work as a cybersecurity analyst at ORTSOC.' },
        { id: 'osu-it', label: 'osu it', question: 'What do you do as an IT technician at Oregon State?' },
        { id: 'ula', label: 'sysadmin ula', question: 'What do you do as a System Administration learning assistant?' },
        { id: 'damsec', label: 'damsec', question: 'What do you do on the DAMSEC CCDC and CyberForce teams?' },
      ],
    },
    {
      id: 'projects',
      label: 'projects',
      question: 'What have you built?',
      items: [
        { id: 'homelab', label: 'detection homelab', question: 'Tell me about your detection engineering homelab.' },
        { id: 'secureflow', label: 'secureflow', question: 'Tell me about SecureFlow.' },
        { id: 'computa', label: 'computa', question: 'Tell me about Computa.' },
        { id: 'ml-ids', label: 'ml-ids', question: 'Tell me about your ML network intrusion detection system.' },
        { id: 'dubbetter', label: 'dubbetter ring', question: 'Tell me about DubBetter Ring.' },
        { id: 'game-server', label: 'game server iac', question: 'Tell me about your game server automation project.' },
        { id: 'brainburst', label: 'brainburst', question: 'Tell me about BrainBurst.' },
        { id: 'this-site', label: 'this site', question: 'How did you build this site?' },
      ],
    },
    { id: 'certs', label: 'certs', question: 'What certs do you have?' },
    { id: 'skills', label: 'skills', question: 'What are your strongest technical skills?' },
    { id: 'contact', label: 'contact', question: 'How do I reach you?' },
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
