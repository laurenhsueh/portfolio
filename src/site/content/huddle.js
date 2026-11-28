// Huddle case study. This file is the page's text (the short, designer-facing cut). The longer
// draft with the PM detail is case-studies/huddle-mccarthy/case-study-v4.md.
// Text supports **bold** only. Media slots: set `src` (a path under /public) once the file
// exists; until then the slot shows a labeled placeholder. `ratio` is width / height.

const M = (kind, file, label, ratio, extra = {}) => ({ type: 'media', kind, file, label, ratio, ...extra })
const IMG = '/case-studies/huddle/'
/** a row of phone screens: P('label', ['home', 'Home'], ['map-selection', 'Map']) */
const P = (label, ...shots) => ({
  type: 'media',
  kind: 'phones',
  label,
  screens: shots.map(([f, caption]) => ({ src: `${IMG}${f}.png`, caption })),
})

export const HUDDLE = {
  id: 'huddle',
  title: 'Huddle',
  summary:
    'Huddle is an internal social app that helps McCarthy employees get to know the people and job sites outside their own region.',
  hero: P(null, ['home'], ['community-posts'], ['map-selection']),
  // [label, value or list of lines]
  meta: [
    ['Timeline', 'Summer 2026'],
    ['Role', ['Product Designer', 'Product Manager']],
    ['Team', ['1 Project Manager', '1 Palantir FDE', '1 PM + Designer (me!)']],
    ['Tools', ['Figma', 'Palantir Foundry']],
  ],
  sections: [
    {
      id: 'problem',
      title: 'The problem',
      blocks: [
        {
          type: 'p',
          text: "McCarthy wanted a mobile-first social app to replace Viva Engage, which barely anyone used. Field workers are on site all day, so they needed something they could check from their phone. But Teams and Outlook already handled day-to-day communication, so I started by finding out why anyone would open another app.",
        },
        {
          type: 'p',
          text: "Across 30+ interviews, from VPs to field operations to office staff, people said their teams communicated fine. What they didn't have was a way to connect with anyone outside their region.",
        },
        {
          type: 'list',
          items: [
            "**Regions are siloed.** Someone in California has no idea what's going on in Missouri.",
            '**People are curious about other job sites** but project info is buried in SharePoint docs, each with a different template.',
            "**There's no way to find people.** If you're visiting a site, figuring out who to talk to means going digging.",
          ],
        },
        {
          type: 'hmw',
          text: 'How might we help McCarthy employees feel connected to job sites and people beyond their own region?',
        },
        {
          type: 'p',
          text: "One constraint shaped everything. Workers aren't supposed to be on their phones on the job, so Huddle had to be worth opening on a break without being addictive.",
        },
      ],
    },
    {
      id: 'solution',
      title: 'Every community is a real job site',
      blocks: [
        {
          type: 'p',
          text: "Huddle works kind of like Reddit, except every community is an actual McCarthy location. You're automatically in your job site's community, your office's, and the company-wide one, all pulled from McCarthy's employee directory. You can follow any other site to see what's going on there.",
        },
        { type: 'p', text: 'Tap through it below.' },
        M('interactive', null, 'Guided clickable phone', 4 / 3, { widget: 'tour' }),
      ],
    },
    {
      id: 'decisions',
      title: 'Design decisions',
      blocks: [
        { type: 'h3', text: 'Communities are tied to real sites' },
        {
          type: 'p',
          text: "I didn't let people create their own communities, because that would turn into the same scattered mess we were trying to fix. Members can post, and followers can comment, so each community stays about the people who actually work there.",
        },
        { type: 'h3', text: 'The map connects to everything' },
        {
          type: 'p',
          text: "Leadership required a job site map. As its own tab, I don't think anyone would have opened it. So every community links to its spot on the map, and every pin on the map opens its community.",
        },
        { type: 'h3', text: 'Built for breaks' },
        {
          type: 'p',
          text: 'Home shows the two most urgent announcements and the day’s Popular Posts instead of an endless feed. You catch up, then close the app.',
        },
        { type: 'h3', text: 'Choosing Wordle' },
        {
          type: 'p',
          text: "Leadership wanted something that brings people back daily. We tested trivia, a raffle, and a Wordle with employees. Trivia wasn't relevant across every trade and the raffle needed real prizes. Wordle won because it's short and you learn something. After you solve it, it explains how the word connects to McCarthy.",
        },
        M('interactive', null, 'Playable Wordle', 4 / 3, { widget: 'wordle' }),
      ],
    },
    {
      id: 'design',
      title: 'Visual design and iteration',
      blocks: [
        { type: 'h3', text: 'Softening the brand' },
        {
          type: 'p',
          text: "McCarthy's brand has hard corners and square icons and feels very corporate. I kept the colors and type and rounded the corners so Huddle feels like something you'd open on your lunch break.",
        },
        M('interactive', null, 'Brand slider', 16 / 9, { widget: 'brand' }),
        { type: 'h3', text: 'V1 to V2' },
        {
          type: 'p',
          text: 'Second-round interviews showed people wanted to know who works on a site, so I added a People tab with the org structure. I also cleaned up tab order and information hierarchy based on what testers found confusing.',
        },
        M('interactive', null, 'V1/V2 slider', 16 / 9, { widget: 'v1v2' }),
        { type: 'h3', text: 'Working with the developer' },
        {
          type: 'p',
          text: "Our Palantir FDE built the app on Foundry with a lot of AI help, which left inconsistencies across screens. I marked up screenshots of the live build with what should change and why, so the intent behind each element made it into the build.",
        },
        M('image', 'handoff.png', 'One of my change slides for the FDE', 2345 / 1299, { src: `${IMG}handoff.png` }),
      ],
    },
    {
      id: 'outcome',
      title: 'Outcome',
      blocks: [
        {
          type: 'p',
          text: "Huddle reached a pilot with California offices and job sites in about six weeks. The team is still building from my designs, and an admin dashboard for leadership announcements is next.",
        },
        {
          type: 'p',
          text: "**What I learned.** Question the brief before designing anything. If we had built what was first asked for, McCarthy would have a fourth place to post announcements. And honestly, Huddle has more features than I'd like. Next time I'd push harder to focus on one thing, connecting people across sites.",
        },
        {
          type: 'p',
          text: '**I was also the PM.** Alongside the design, I set the product vision, turned our interviews into requirements, and pushed for the pivot from a resources hub to a social app. I ran the project with my co-PM and worked directly with our Palantir FDE through the build.',
        },
      ],
    },
  ],
}
