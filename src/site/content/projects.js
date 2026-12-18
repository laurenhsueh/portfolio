// Featured work: Lauren's top six, in the order they show on the homepage.
// Each card: the art, then "title — short" with the year on the right. Keep `short` to a few words so
// it fits on one line. (`dates`, `role` and `line` aren't on the cards; the old homepage uses them.) Add `href`
// once a case study page exists, and `image` (path in /public) once there is art. Bracketed values are
// for Lauren to fill in.
export const PROJECTS = [
  {
    id: 'huddle',
    tags: ['Product', 'UX/UI'],
    title: 'Huddle',
    short: 'Employee social app',
    year: '2026',
    dates: 'Jun – Jul 2026',
    role: 'Product Manager & Designer',
    line: 'Keeping a construction company connected across job sites.',
    href: '/work/huddle',
    art: 'huddle',
  },
  {
    id: 'record-player-lamp',
    tags: ['Hardware'],
    title: 'Record Player Lamp',
    short: 'Glowing turntable',
    year: '2026',
    dates: '2026',
    role: '[Role]',
    line: 'A lamp that spins and glows like a record player.',
    art: 'lamp',
  },
  {
    id: 'elephant',
    tags: ['UX/UI', 'Product'],
    title: 'Elephant',
    short: 'App for big tasks',
    year: '2025–26',
    dates: 'Fall 2025 – 2026',
    role: 'Product Designer',
    line: 'Making big tasks feel like one step at a time.',
    href: '/work/elephant',
    art: 'elephant',
  },
  {
    id: 'annenberg',
    tags: ['Product'],
    title: 'Annenberg Media',
    short: 'News site',
    year: '2026',
    dates: '[Date] – present',
    role: 'Web Product Manager',
    line: "Leading 24+ people across six teams on USC's student newsroom site.",
    image: '/case-studies/annenberg-media/art/cover.webp', // Blender render, case-studies/annenberg-media/blender
  },
  {
    id: 'qwesty',
    tags: ['Product', 'Brand'],
    title: 'Qwesty',
    short: 'Smart toy for kids',
    year: '2025–26',
    dates: 'Feb 2025 – Jan 2026',
    role: 'Co-Founder',
    line: "Redefining children's play through imagination.",
    href: '/work/qwesty',
    art: 'qwesty',
  },
  // drafts for Lauren to confirm. Placeholder colours until there's art.
  {
    id: 'beatmap',
    tags: ['Spatial', 'UX/UI'],
    title: 'BeatMap',
    short: 'AR music map',
    year: '2026',
    dates: '[Date]',
    role: '[Role]', // made at MIT Reality Hack, on Meta Quest 3
    line: 'An augmented reality map that turns music into motion graphics around you.',
    ph: ['#a9b8ef', '#d6c3f2'],
  },
]
