export const site = {
  title: 'iomz',
  field: 'Friction Engineering',
  description: 'Notes on software, systems, hardware, and ongoing work by Iori Mizutani.',
  author: {
    name: 'Iori Mizutani',
    avatar: '/avatar.webp',
  },
  question: 'Why is this harder than it needs to be?',
  intro: 'I enjoy understanding complex systems and turning that knowledge into practical software, infrastructure, and educational tools.',
  away: 'Away from the keyboard: long walks, saunas, and hazy beer.',
  links: [
    { label: 'GitHub', url: 'https://github.com/iomz' },
    { label: 'X', url: 'https://x.com/iomz' },
    { label: 'Instagram', url: 'https://instagram.com/iomz' },
    { label: 'YouTube', url: 'https://www.youtube.com/@iomz' },
    { label: 'CV', url: 'https://www.sazanka.io/assets/pdf/Iori_Mizutani-Curriculum_Vitae-current.pdf' },
  ],
} as const;

export const navigation = [
  { label: 'Work', url: '/' },
  { label: 'Posts', url: '/posts/' },
  { label: 'About', url: '/about/' },
] as const;

/**
 * Timeline channels, in display order.
 * `kinds` are the bracketed labels used in src/content/pages/about.md, such as `[Talk]`.
 * Research is my own work. Advising is helping other people with theirs.
 * The build fails on a label that no channel lists.
 */
export const channels = [
  { label: 'Writing', short: 'Writing', wave: 'spike', kinds: ['Post'] },
  { label: 'Presentations', short: 'Pres.', wave: 'burst', kinds: ['Talk', 'Demo'] },
  { label: 'Research', short: 'Res.', wave: 'decay', kinds: ['Project', 'Paper', 'Thesis', 'Defense'] },
  { label: 'Advising', short: 'Adv.', wave: 'swell', kinds: ['Supervision', 'Workshop', 'Lecture', 'Course', 'Mentoring', 'Consulting'] },
  { label: 'Code', short: 'Code', wave: 'bar', kinds: ['Code'] },
] as const;
