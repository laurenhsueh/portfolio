// Each page's title, description and link-preview image (what iMessage, Slack, LinkedIn etc. show when a
// link is shared). Used for the browser tab title, and at build time to write each page's own HTML
// (vite.config.js). Preview images live in /public/og: 1200×630 screenshots, refresh with `npm run og`.
// New page? Add it here, then run `npm run og` with the dev server running.
export const SITE = 'https://laurenhsueh.com'

const DEFAULT = {
  title: 'Lauren Hsueh',
  description: 'Lauren Hsueh: a multidisciplinary designer making magic with art and technology.',
}

export const PAGES = {
  '/': DEFAULT,
  '/work': { title: 'Work · Lauren Hsueh', description: 'Product and design work by Lauren Hsueh.' },
  '/garden': {
    title: 'Garden · Lauren Hsueh',
    description: 'Experiments, explorations, unfinished ideas and playful work outside my main portfolio.',
  },
  '/about': {
    title: 'About · Lauren Hsueh',
    description:
      'I work across product management and design: leading a team of PMs, building UI/UX for clients, and making graphics for my hip-hop dance club.',
  },
  '/work/huddle': {
    title: 'Huddle · Lauren Hsueh',
    description: 'Keeping a construction company connected across job sites. Product Manager & Designer.',
  },
  '/work/qwesty': {
    title: 'Qwesty · Lauren Hsueh',
    description: "Redefining children's play through imagination. Co-Founder.",
  },
  '/work/elephant': {
    title: 'Elephant · Lauren Hsueh',
    description: 'Making big tasks feel like one step at a time. Product Designer.',
  },
  '/garden/elephant': {
    title: 'Elephant app · Lauren Hsueh',
    description: 'A to-do app that breaks big tasks into bites.',
  },
  '/garden/butterfly-lab': {
    title: 'Butterfly lab · Lauren Hsueh',
    description: 'Shader experiments for my 3D butterfly.',
  },
  '/garden/video-analysis-tool': {
    title: 'Video analysis tool',
    description: 'Find the content pillars in the Instagram videos you save, and get ideas for your own brand.',
  },
}

/** '/work/huddle' → 'work-huddle'; '/' → 'home'. Names the preview image in /public/og. */
export const slug = (route) => route.slice(1).replace(/\//g, '-') || 'home'

export function pageMeta(route) {
  const known = PAGES[route] ? route : '/'
  return { ...DEFAULT, ...PAGES[known], image: `/og/${slug(known === '/work' ? '/' : known)}.png` }
}
