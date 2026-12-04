// Featured work: Lauren's top four, in the order they show on the homepage.
// Each card: the art, the title, role · dates, and one line. Add `href` once a case study page
// exists (without one the card says "case study soon"), and `image` (path in /public) once there
// is art. Bracketed values and the Huddle / Elephant / Annenberg lines are drafts for Lauren to confirm.
export const PROJECTS = [
  {
    id: 'huddle',
    tags: ['Product', 'UX/UI'],
    title: 'Huddle',
    dates: 'Jun – Jul 2026',
    role: 'Product Manager & Designer',
    line: 'Keeping a construction company connected across job sites.',
    href: '/work/huddle',
    art: 'huddle',
  },
  {
    id: 'annenberg',
    tags: ['Product'],
    title: 'Annenberg Media',
    dates: '[Date] – present',
    role: 'Web Product Manager',
    line: "Leading 24+ people across six teams on USC's student newsroom site.",
    ph: ['#d9c7e8', '#f3d9e4'], // placeholder art until there are screenshots
  },
  {
    id: 'elephant',
    tags: ['UX/UI', 'Product'],
    title: 'Elephant',
    dates: 'Fall 2025 – 2026',
    role: 'Product Designer',
    line: 'Making big tasks feel like one step at a time.',
    href: '/work/elephant',
    art: 'elephant',
  },
  {
    id: 'qwesty',
    tags: ['Product', 'Brand'],
    title: 'Qwesty',
    dates: 'Feb 2025 – Jan 2026',
    role: 'Co-Founder',
    line: "Redefining children's play through imagination.",
    href: '/work/qwesty',
    art: 'qwesty',
  },
]

// Beatmap (Spatial UX for Meta Quest 3) is off the homepage for now. To bring it back, add it to
// PROJECTS: { id: 'beatmap', tags: ['Spatial', 'UX/UI'], title: 'Beatmap', dates: '[Date]',
// role: '[Role]', line: 'Spatial UX for Meta Quest 3.' }
