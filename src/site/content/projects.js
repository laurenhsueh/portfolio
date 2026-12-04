// Featured work: one card per project, three short lines each (title, dates | role, one line).
// Add `href` once a case study page exists, and `image` (path in /public) once there is art.
// Bracketed values and the Huddle / Elephant lines are drafts for Lauren to confirm.
// `tags` drive the homepage filters (FILTERS below, in that order); drafts too.
export const PROJECTS = [
  {
    id: 'huddle',
    shape: 'tall', // homepage masonry tile: tall 4:5 · square · wide 4:3
    tags: ['Product', 'UX/UI'],
    title: 'Huddle',
    dates: 'Jun – Jul 2026',
    role: 'Product Manager & Designer',
    line: 'Keeping a construction company connected across job sites.',
    href: '/work/huddle',
    art: 'huddle',
  },
  {
    id: 'qwesty',
    shape: 'wide', // homepage masonry tile: tall 4:5 · square · wide 4:3
    tags: ['Product', 'Brand'],
    title: 'Qwesty',
    dates: 'Feb 2025 – Jan 2026',
    role: 'Co-Founder',
    href: '/work/qwesty',
    art: 'qwesty',
    line: "Redefining children's play through imagination.",
  },
  {
    id: 'elephant',
    shape: 'square', // homepage masonry tile: tall 4:5 · square · wide 4:3
    tags: ['UX/UI', 'Product'],
    title: 'Elephant',
    dates: 'Fall 2025 – 2026',
    role: 'Product Designer',
    line: 'Making big tasks feel like one step at a time.',
    href: '/work/elephant',
    art: 'elephant',
  },
  {
    id: 'beatmap',
    shape: 'tall', // homepage masonry tile: tall 4:5 · square · wide 4:3
    tags: ['Spatial', 'UX/UI'],
    title: 'Beatmap',
    dates: '[Date]',
    role: '[Role]',
    line: 'Spatial UX for Meta Quest 3.',
  },
]

// the homepage work filters, in order ('All' comes first on its own)
export const FILTERS = ['Product', 'UX/UI', 'Brand', 'Spatial']

// Placeholder tiles so the homepage masonry feels full until real work replaces them. Each one is
// a soft gradient (`ph`: two colours) with no link, so it shows "soon". Delete an entry, or give
// it `image` and `href`, as real work comes in. Titles are drafts from Lauren's other work.
export const PLACEHOLDERS = [
  { id: 'ph-dance', title: 'Hip-hop club graphics', tags: ['Brand'], shape: 'tall', ph: ['#2b1b2e', '#c2577f'] },
  { id: 'ph-school', title: 'School news platform', tags: ['Product'], shape: 'wide', ph: ['#d9c7e8', '#f3d9e4'] },
  { id: 'ph-client', title: 'Design club client app', tags: ['UX/UI'], shape: 'square', ph: ['#f0c9b8', '#e7a1b6'] },
  { id: 'ph-posters', title: 'Poster series', tags: ['Brand'], shape: 'wide', ph: ['#1d2a38', '#5d7f99'] },
  { id: 'ph-site', title: 'This website', tags: ['UX/UI', 'Spatial'], shape: 'tall', ph: ['#f6dfe9', '#c9a3d6'] },
  { id: 'ph-system', title: 'Design system', tags: ['Product', 'UX/UI'], shape: 'square', ph: ['#ead9c6', '#c9b29a'] },
]
