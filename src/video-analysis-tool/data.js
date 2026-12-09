// Option lists for the brand form, and the "Need a starting point?" videos with how they're recommended.

export const INDUSTRIES = [
  'Medical',
  'Health',
  'Food',
  'Books',
  'School',
  'Sports',
  'Science',
  'Tech',
  'Nonprofit',
  'Entertainment',
]

export const GOALS = [
  'Increase reach',
  'Build trust and credibility',
  'Sell a product',
  'Drive traffic to a site',
  'Move followers to channels you own',
]

export const AGES = ['13–17', '18–24', '25–34', '35–44', '45–54', '55+']
export const COMMUNITIES = ['BookTok', 'FoodTok', 'GymTok', 'StudyTok', 'PlantTok', 'CleanTok']
export const TEAM_SIZES = ['Just me', '2–5', '6–10', '10+']
export const TOOLS = ['Phone', 'Camera', 'Microphone', 'Lighting']
export const SKILLS = ['Video editing', 'Vector animation', 'Sound design', 'On-camera talent']

export const ELEMENT_LABELS = {
  hook: 'Hook',
  imagery: 'Imagery',
  audio: 'Audio',
  caption: 'Caption',
  cta: 'Call to action',
}

import LIBRARY from './library.json'

// Goals, shortened for matching
const REACH = 'Increase reach'
const TRUST = 'Build trust and credibility'
const SELL = 'Sell a product'
const TRAFFIC = 'Drive traffic to a site'

/**
 * Real short-form videos that worked. Instagram reels are from Wikipedia's list of most-viewed reels (Nov 2026);
 * YouTube Shorts are from brands and organizations closer to small teams. Each is tagged so Motif can recommend
 * the ones that fit a brand's industry, goal and the styles it has broken down before.
 */
const IG = [
  [
    'DPL6xC_jJQU',
    'Canva India',
    'Mom’s editing magic',
    'Tech',
    [REACH, SELL],
    ['humor', 'skit', 'product demo'],
    1.2e9,
  ],
  [
    'DN-lJPxEX-d',
    'Canva India',
    'Gen Z girlfriend vs millennial boyfriend',
    'Tech',
    [REACH],
    ['humor', 'skit', 'relatable', 'creator'],
    8.87e8,
  ],
  [
    'DKw2J6TMZd7',
    'Mastercard × Lionel Messi',
    'For every 10 that came before',
    'Sports',
    [TRUST, REACH],
    ['celebrity', 'emotional', 'story'],
    1.4e9,
  ],
  [
    'DZaO__gO0rz',
    'ChatGPT × Lionel Messi',
    'Messi tries ChatGPT',
    'Tech',
    [REACH, SELL],
    ['celebrity', 'product demo', 'reaction'],
    1.1e9,
  ],
  [
    'DXs1enKiA1A',
    'Oakley Meta × Virat Kohli',
    'This game pushes me to do more',
    'Sports',
    [SELL],
    ['celebrity', 'product demo', 'training'],
    1.1e9,
  ],
  [
    'DUJEsU3iE5C',
    'J.Mossis',
    'How to tie a tie',
    'School',
    [REACH, TRUST],
    ['tutorial', 'how-to', 'step by step'],
    8.7e8,
  ],
  [
    'DIdUQ4eMLt6',
    'Netflix India',
    'The smile challenge',
    'Entertainment',
    [REACH],
    ['trend', 'challenge', 'comparison'],
    9.03e8,
  ],
  [
    'DMmxU4bKcsR',
    'Netflix India',
    'Smooth Adi, smooth',
    'Entertainment',
    [REACH, TRAFFIC],
    ['clip', 'romance', 'story'],
    1.1e9,
  ],
  [
    'DKcalTzoftf',
    'Martin Garrix',
    'Behind the scenes of MAD',
    'Entertainment',
    [REACH, TRAFFIC],
    ['behind the scenes', 'music'],
    6.32e8,
  ],
  [
    'DQCkNLtgqEe',
    'Ed Sheeran',
    'Symmetry with Karan Aujla',
    'Entertainment',
    [TRAFFIC, REACH],
    ['music', 'launch', 'collab'],
    7.77e8,
  ],
].map(([id, org, title, industry, goals, tags, n]) => ({
  id,
  platform: 'Instagram',
  needs: tags.includes('celebrity') ? ['on-camera talent', 'special gear'] : ['on-camera talent'],
  url: `https://www.instagram.com/reel/${id}/`,
  org,
  title,
  industry,
  goals,
  tags,
  n,
}))

// The most-watched Shorts from well-known organizations, tagged by Claude (server/build_library.py makes this file)
const YT = LIBRARY.map((v) => ({
  ...v,
  url: `https://www.youtube.com/shorts/${v.id}`,
  thumb: `https://i.ytimg.com/vi/${v.id}/oar2.jpg`, // 9:16
  fallback: `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`,
}))

export const SUGGESTIONS = [...IG, ...YT].map((s) => ({
  ...s,
  views: Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(s.n),
}))

// industries close enough that their videos transfer
const NEAR = {
  Medical: ['Health', 'Science'],
  Health: ['Medical', 'Food', 'Sports'],
  Food: ['Health'],
  Books: ['School', 'Entertainment'],
  Entertainment: ['Books', 'Sports'],
  School: ['Books', 'Science'],
  Sports: ['Health'],
  Science: ['School', 'Medical', 'Tech'],
  Tech: ['Science'],
  Nonprofit: ['Health', 'School'],
}

const COMMUNITY_INDUSTRY = {
  BookTok: ['Books'],
  FoodTok: ['Food'],
  GymTok: ['Health', 'Sports'],
  StudyTok: ['School'],
  PlantTok: ['Science'],
  CleanTok: ['Health'],
}
const STOP = new Set(
  'about their there these those which where while would could should people through really other every'.split(' '),
)
const words = (text) =>
  new Set(
    (text || '')
      .toLowerCase()
      .match(/[a-z]{5,}/g)
      ?.filter((w) => !STOP.has(w)) || [],
  )

/**
 * Ranks the starting points for one brand: its industry (and close ones), goal, communities, what it does and
 * who it's for, and what its team can make. Styles already broken down count a little too. Each pick says why,
 * in terms of the brand. With no brand, the most-watched come first.
 */
export function recommend({ brand, history = [], exclude = new Set(), count = 12 }) {
  const seen = (history || [])
    .flatMap((r) => [...(r.tags || []), r.format || ''])
    .join(' ')
    .toLowerCase()
  const team = brand?.team || {}
  const skills = team.skills || []
  const tools = team.tools || []
  const knowsTeam = skills.length > 0 || tools.length > 0 || !!team.size
  const near = new Set([
    ...(NEAR[brand?.industry] || []),
    ...(brand?.demographics?.communities || []).flatMap((c) => COMMUNITY_INDUSTRY[c] || []),
  ])
  const theirs = words(`${brand?.about} ${brand?.audience}`)

  const scored = SUGGESTIONS.filter((s) => !exclude.has(s.url)).map((s) => {
    const why = []
    let score = Math.log10(s.n) / 5 // popularity breaks ties and nudges
    if (brand?.industry && s.industry === brand.industry) {
      score += 4
      why.push(`${s.industry}, like ${brand.name}`)
    } else if (near.has(s.industry)) {
      score += 2
      why.push(`Close to what ${brand.name} does`)
    }
    if (brand?.goal && s.goals.includes(brand.goal)) {
      score += 2
      why.push(`Good for: ${brand.goal.toLowerCase()}`)
    }
    const shared = [...words(`${s.title} ${s.tags.join(' ')}`)].filter((w) => theirs.has(w))
    if (shared.length) {
      score += Math.min(shared.length, 3) * 0.5
      why.push(`About ${shared[0]}, like ${brand.name}`)
    }
    const needs = s.needs || []
    if (knowsTeam) {
      if (needs.includes('on-camera talent') && !skills.includes('On-camera talent')) score -= 1
      if (needs.includes('animation') && !skills.includes('Vector animation')) score -= 1
      if (needs.includes('special gear') && tools.length && tools.every((t) => t === 'Phone')) score -= 1
      if (needs.includes('phone only')) {
        score += 0.75
        why.push('Your team can make this with a phone')
      }
    }
    const liked = s.tags.filter((t) => seen.includes(t))
    if (liked.length) {
      score += Math.min(liked.length, 2) * 0.75
      why.push(`Like the ${liked[0]} videos you broke down`)
    }
    return { ...s, score, why: why[0] || null }
  })
  scored.sort((a, b) => b.score - a.score)
  // no more than 2 from one organization, and keep both platforms in view
  const perOrg = {}
  const top = []
  for (const s of scored) {
    if ((perOrg[s.org] = (perOrg[s.org] || 0) + 1) > 2) continue
    top.push(s)
    if (top.length === count) break
  }
  if (!top.some((s) => s.platform === 'Instagram')) {
    const ig = scored.find((s) => s.platform === 'Instagram')
    if (ig) top[top.length - 1] = ig
  }
  return top
}
