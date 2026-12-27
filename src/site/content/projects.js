// Featured work: Lauren's top six, in the order they show on the homepage.
// Each card: the art, then "title — short" with the year on the right. Keep `short` to a few words so
// it fits on one line. (`dates`, `role` and `line` aren't on the cards; the old homepage uses them.) Add `href`
// once a case study page exists, and `image` (path in /public) once there is art, plus `video` to play on hover. Bracketed values are
// for Lauren to fill in.
//
// On laptops the grid is staggered: the 1st and 4th projects share the first column, the 2nd and 5th the
// second, the 3rd and 6th the third. `ratio` is the art's shape there (width / height) and `focus` is
// which part of the square art stays in view. Keep each column's two heights adding up to the same
// total (2 x the width now), so the columns end level. Tablets and phones show square cards.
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
    ratio: '5 / 6',
    focus: '63% 50%',
  },
  {
    id: 'qwesty',
    tags: ['Product', 'Brand'],
    title: 'Qwesty',
    short: 'AR smart toy for kids',
    year: '2025–26',
    dates: 'Feb 2025 – Jan 2026',
    role: 'Co-Founder',
    line: "Redefining children's play through imagination.",
    href: '/work/qwesty',
    image: '/case-studies/qwesty/art/cover.webp',
    video: '/case-studies/qwesty/art/hover.mp4',
    ratio: '4 / 3',
  },
  {
    id: 'annenberg',
    tags: ['Product'],
    title: 'Annenberg Media',
    short: 'News site',
    year: '2026',
    dates: 'Sep 2026 – present',
    role: 'Web Lead & UX Lead',
    line: "Leading UX for USC's student newsroom site, with about 20 people on three teams.",
    href: '/work/annenberg',
    image: '/case-studies/annenberg-media/art/cover.webp', // Blender render, case-studies/annenberg-media/blender
    video: '/case-studies/annenberg-media/art/hover.mp4',
    ratio: '1',
  },
  // draft for Lauren to confirm. Cover: frame 227 (7.57 s) of case-studies/beatmap/assets/beatmap-ar-walk_1.mp4;
  // the hover clip is that whole video from the beginning.
  {
    id: 'beatmap',
    tags: ['Spatial', 'UX/UI'],
    title: 'BeatMap',
    short: 'AR music map',
    year: '2026',
    dates: '2026',
    role: 'XR Designer & Developer', // made at MIT Reality Hack, on Meta Quest 3
    href: '/work/beatmap',
    line: 'An augmented reality map that turns music into motion graphics around you.',
    image: '/case-studies/beatmap/art/cover.webp',
    video: '/case-studies/beatmap/art/hover.mp4',
    ratio: '5 / 4',
    focus: '18% 50%', // the 16:9 frame is cropped at the sides: as far right as keeps the route pill in view
    // the hover video pans with the phone: framed right on the hand and "Take me to Grand Park" while it
    // looks down, then glides left as it lifts (5.4 to 6.8 s) to the same framing as the cover
    pan: [
      [0, 95],
      [5.4, 95],
      [6.8, 18],
    ],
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
    ratio: '4 / 5',
    focus: '48% 50%',
  },
  {
    id: 'record-player-lamp',
    tags: ['Hardware'],
    title: 'Record Player Lamp',
    short: 'Glowing turntable',
    year: '2026',
    dates: 'December 2026',
    role: 'Designer & Maker',
    href: '/work/record-player-lamp',
    line: 'A lamp that spins and glows like a record player.',
    art: 'lamp',
    ratio: '1',
  },
]
