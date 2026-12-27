// Each page's title, description and link-preview image (what iMessage, Slack, LinkedIn etc. show when a
// link is shared). Used for the browser tab title, and at build time to write each page's own HTML
// (vite.config.js). Preview images live in /public/og: 1200×630 screenshots, refresh with `npm run og`.
// New page? Add it here, then run `npm run og` with the dev server running.
export const SITE = 'https://laurenhsueh.com'

const DEFAULT = {
  title: 'Lauren Hsueh',
  description: 'Lauren Hsueh: a multidisciplinary designer who makes dreams come to life with art and technology.',
}

export const PAGES = {
  '/': DEFAULT,
  '/work': { title: 'Work · Lauren Hsueh', description: 'Product and design work by Lauren Hsueh.' },
  '/garden': {
    title: 'Garden · Lauren Hsueh',
    description: 'More work, experiments, and explorations.',
  },
  '/about': {
    title: 'About · Lauren Hsueh',
    description: 'How I went from traditional art to coding, and why I love making the things in my head real.',
  },
  '/work/huddle': {
    title: 'Huddle · Lauren Hsueh',
    description:
      'An internal social app that gets a construction company’s job sites to meet each other. Product Manager & Designer.',
  },
  '/work/qwesty': {
    title: 'Qwesty · Lauren Hsueh',
    description:
      'A tech toy that turns quests from parents into stories kids act out in the real world. Co-Founder & Product Designer.',
  },
  '/work/annenberg': {
    title: 'Annenberg Media · Lauren Hsueh',
    description: 'A new homepage for USC’s student newsroom that’s easier to read and explore. Web Lead & UX Lead.',
  },
  '/work/beatmap': {
    title: 'BeatMap · Lauren Hsueh',
    description: 'Walking directions that move to your music, in mixed reality on Meta Quest 3.',
  },
  '/work/record-player-lamp': {
    title: 'Record Player Lamp · Lauren Hsueh',
    description: 'A lamp that changes color when you switch the record. Designed and built by Lauren Hsueh.',
  },
  '/work/elephant': {
    title: 'Elephant · Lauren Hsueh',
    description: 'A to-do app that breaks one big task into small steps. Designed and built by Lauren Hsueh.',
  },
  '/garden/soul-cal': {
    title: 'Soul Cal · Lauren Hsueh',
    description: 'Posters and videos for my hip-hop dance club at USC.',
  },
  '/garden/robot-game': {
    title: 'Robot Game · Lauren Hsueh',
    description: 'World building and concept art for a game about the last robot left behind.',
  },
  '/garden/escape-room': {
    title: 'Cat escape room · Lauren Hsueh',
    description: 'A VR escape room run by cats. Meow to open the doors.',
  },
  '/garden/gnoceipt': {
    title: 'Gnoceipt · Lauren Hsueh',
    description: 'A gnome scores how sustainable your groceries are. Try the app.',
  },
  '/garden/original-characters': {
    title: 'Original characters · Lauren Hsueh',
    description: 'Characters I made up and painted.',
  },
  '/garden/kendrick-lamar': {
    title: 'Kendrick Lamar album cover · Lauren Hsueh',
    description: 'My own cover for good kid, m.A.A.d city.',
  },
  '/garden/water-polo': {
    title: 'West Valley Water Polo · Lauren Hsueh',
    description: 'A website redesign for a youth water polo club.',
  },
  '/garden/teadrops': {
    title: 'Teadrops · Lauren Hsueh',
    description: 'A mobile app for ordering tea, made for a design challenge.',
  },
  '/garden/blaze-pizza': {
    title: 'Blaze Pizza · Lauren Hsueh',
    description: 'My version of a mural for Blaze Pizza.',
  },
  '/garden/paintings': {
    title: 'Paintings and drawings · Lauren Hsueh',
    description: 'Fragmentation, a drawing about how you see yourself, and other work over the years.',
  },
  '/garden/felt-shoe': {
    title: 'Felt shoe · Lauren Hsueh',
    description: 'A shoe made of felt, from sketch to pattern to finished shoe.',
  },
  '/garden/spice-rack': {
    title: 'Spice rack · Lauren Hsueh',
    description: 'A corner spice rack made from wood and aluminum.',
  },
  '/garden/formula-electric': {
    title: 'Formula Electric · Lauren Hsueh',
    description: 'Motion graphics and VFX for USC’s electric race car team.',
  },
  '/garden/wip': {
    title: 'WIP · Lauren Hsueh',
    description: 'Motion graphics for a student marketplace.',
  },
  '/garden/motion': {
    title: 'Motion graphics · Lauren Hsueh',
    description: 'Moving type and a looping animation.',
  },
  '/garden/character-art': {
    title: 'Character art · Lauren Hsueh',
    description: 'Characters painted digitally.',
  },
  '/garden/elephant': {
    title: 'Elephant app · Lauren Hsueh',
    description: 'A to-do app that breaks big tasks into small steps.',
  },
  '/garden/butterfly-lab': {
    title: 'Butterfly lab · Lauren Hsueh',
    description: 'Shader experiments for my 3D butterfly.',
  },
}

/** '/work/huddle' → 'work-huddle'; '/' → 'home'. Names the preview image in /public/og. */
export const slug = (route) => route.slice(1).replace(/\//g, '-') || 'home'

export function pageMeta(route) {
  const known = PAGES[route] ? route : '/'
  const page = PAGES[route] ?? { title: 'Page not found · Lauren Hsueh' }
  return { ...DEFAULT, ...page, image: `/og/${slug(known === '/work' ? '/' : known)}.png` }
}
