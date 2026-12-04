// Elephant case study. Written from the class docs ("Project 5d - Evaluation" and "Project 5e -
// Final Timeline/Other") and the "Lauren's Elephant" Figma file (Moodboard, Final Mockup, v2, v3).
// The story: class project → my own redesign → a real app built to test with → v3 from that testing.
// Text supports **bold** only. `ratio` is width / height.

const IMG = '/case-studies/elephant/'
const M = (kind, file, label, ratio, extra = {}) => ({ type: 'media', kind, file, label, ratio, ...extra })
/** an image that's already in /public/case-studies/elephant */
const I = (file, label, ratio) => M('image', file, label, ratio, { src: `${IMG}${file}` })
/** a row of phone screens: P('label', ['v3-pitch', 'Pitch'], …) */
const P = (label, ...shots) => ({
  type: 'media',
  kind: 'phones',
  label,
  screens: shots.map(([f, caption]) => ({ src: `${IMG}${f}.webp`, caption })),
})

export const ELEPHANT = {
  id: 'elephant',
  title: 'Elephant',
  summary:
    'Elephant is a to-do app for big tasks. You add one, break it into small steps, and do it one step at a time, alone or with friends.',
  link: { href: '/garden/elephant', label: 'Try the app' },
  hero: P(null, ['v3-pitch'], ['v3-start-here'], ['v3-group']),
  // [label, value or list of lines]
  meta: [
    ['Timeline', ['Fall 2025 (class project)', 'Fall 2026 (app and V3)']],
    ['Role', ['Product Designer', 'Designer and builder (app)']],
    ['Team', ['5 students in class', 'Just me after']],
    ['Tools', ['Figma', 'React', 'Claude Code']],
  ],
  sections: [
    {
      id: 'background',
      title: 'Background',
      blocks: [
        {
          type: 'p',
          text: 'Elephant started as a group project for a design class. Five of us worked through a creative problem-solving process, from research to a tested prototype, and I led the visual design with my teammate Mina.',
        },
        {
          type: 'p',
          text: 'After the class ended I kept going. I redesigned it on my own, built it as a real app so people could actually use it, tested it with people around me, and turned what I learned into V3.',
        },
      ],
    },
    {
      id: 'problem',
      title: 'Big tasks are hard to start',
      blocks: [
        {
          type: 'p',
          text: '**47 seconds.** That’s how long the average person focuses on a screen before their attention shifts, down from 2.5 minutes in 2004 (TIME). And 1 in 6 desk workers lose 2+ hours a day to distractions, about **74 working days a year** (Flown).',
        },
        { type: 'p', text: 'We talked to students about why they put things off.' },
        {
          type: 'quote',
          text: '"I feel intimidated when a task has no clear goal. That makes me want to procrastinate more." Milton, high school senior',
        },
        {
          type: 'quote',
          text: '"I find it hard to start, but once I do, I don’t get distracted as much." Masa, college sophomore',
        },
        {
          type: 'p',
          text: 'Research backed it up: goals broken into smaller steps make people more productive. The hard part isn’t the work, it’s starting something that feels too big.',
        },
        {
          type: 'hmw',
          text: 'How might we quickly engage people with short attention spans to boost focus and productivity?',
        },
      ],
    },
    {
      id: 'idea',
      title: 'How do you eat an elephant?',
      blocks: [
        {
          type: 'p',
          text: 'One bite at a time. We brainstormed "what if" ideas on sticky notes, each voted for our top three, and landed on a task visualizer built on that saying: a big task is an elephant, each small step is a bite, and finishing steps eats the elephant. Study groups with friends added accountability.',
        },
      ],
    },
    {
      id: 'brand',
      title: 'Finding the look',
      blocks: [
        {
          type: 'p',
          text: 'We made three moodboards: grotesk Japandi, cute and handwritten, and dark astral. We went with Japandi. It felt calm and focused, which is what you want when a task already feels like a lot.',
        },
        I('moodboards.webp', 'Three moodboards: grotesk Japandi, cute and handwritten, and dark astral', 3040 / 1000),
        {
          type: 'p',
          text: 'The logo is a geometric elephant made of simple shapes, which later became the elephants on each task card. Headers are Space Grotesk Bold and body text is Roboto. Our professor said the palette was too soft, so I added a maroon (#852727) to give it some energy.',
        },
        I('brand-board.webp', 'The final brand board: palette, logo, and type', 1391 / 1220),
      ],
    },
    {
      id: 'v1',
      title: 'Version 1',
      blocks: [
        {
          type: 'p',
          text: 'The first mockups covered the core loop: see your elephants, create one by typing out its bites, check bites off as the elephant disappears, and compete on a leaderboard.',
        },
        P(null, ['v1-home', 'Home'], ['v1-eat', 'Eat'], ['v1-new', 'New elephant'], ['v1-leaderboard', 'Leaderboard']),
      ],
    },
    {
      id: 'class-testing',
      title: 'Testing it in class',
      blocks: [
        {
          type: 'p',
          text: 'We had 10+ people use the prototype while thinking out loud, then asked about pain points and what they wished it did. People loved the elephant metaphor, the calm colors, and the animations. The rest gave us a clear list.',
        },
        {
          type: 'table',
          head: ['What we heard', 'What we changed'],
          rows: [
            ['Adding every bite yourself takes too long', 'An AI mode that breaks the task down for you'],
            ['The home page is busy', 'Lower-contrast elephants and clear sections'],
            ['The leaderboard is confusing, and strangers aren’t motivating', 'Friends-only study groups with a dropdown'],
            ['There’s nowhere to set a deadline', 'A deadline picker'],
            ['It’s hard to edit or find your way around', 'A three-dot menu on each card and a bottom nav bar'],
          ],
        },
        P(
          'The class final',
          ['class-home', 'Home'],
          ['class-eat', 'Eat'],
          ['class-ai', 'AI breakdown'],
          ['class-group', 'Study group'],
        ),
      ],
    },
    {
      id: 'v2',
      title: 'Making it mine',
      blocks: [
        {
          type: 'p',
          text: 'Some of our professor’s feedback stuck with me after the class: give it more personality, make it more about accountability, and **make the actual app**. So I redesigned it on my own.',
        },
        {
          type: 'list',
          items: [
            '**Talk it through or add a file.** Record a voice note or upload a rubric, and get suggested bites from it.',
            '**Pinned elephants up top,** with a button to take the next bite right from the card.',
            '**A guided tour** that walked you through pinning, eating, and clearing a sample elephant.',
            '**Groups as a friendly race:** a weekly bite goal, a podium, nudges, and a recap at the end of the week.',
          ],
        },
        P(null, ['v2-intro', 'Intro'], ['v2-home', 'Home'], ['v2-create', 'New elephant'], ['v2-group', 'Group race']),
      ],
    },
    {
      id: 'app',
      title: 'Building it to test it',
      blocks: [
        {
          type: 'p',
          text: 'A Figma prototype can’t tell you if someone will actually type in their own task, so I built V2 as a real React app with Claude Code and put it in the Garden on this site. Voice notes really transcribe, files really get read for suggested steps, and group friends are simulated so you can see a group come alive. It resets every time you leave, so each tester starts fresh.',
        },
        {
          type: 'p',
          text: 'Then I handed my phone to friends and classmates, watched them use it, and wrote down where they got stuck.',
        },
      ],
    },
    {
      id: 'findings',
      title: 'What testing showed',
      blocks: [
        {
          type: 'p',
          text: 'The biggest surprise: the metaphor that everyone loved in class got in the way once people had to use the app. They knew what a task was. They had to stop and translate bites, plates, and eating.',
        },
        {
          type: 'table',
          head: ['What I saw', 'What I changed'],
          rows: [
            ['People still weren’t sure what the app was for', 'One pitch screen with three steps: add a big task, break it into small steps, do it one step at a time'],
            ['Bites, plates, and eating needed translating', 'Plain words: tasks and steps. The elephant stays as the brand'],
            ['The tour used a sample task, then people had to start over with their own', 'Your first task is your own, with spotlight tips on only the next thing to tap'],
            ['A weekly bite race didn’t click for groups', 'A group is one shared task. Everyone claims steps, and done steps fill one bar'],
            ['"Take a bite" didn’t say what it did', '"Mark as done," with Undo on every action'],
            ['Picking a date didn’t work on phones', 'The phone’s own date picker, and a shell that feels like an app, not a webpage'],
          ],
        },
      ],
    },
    {
      id: 'v3',
      title: 'Version 3',
      blocks: [
        {
          type: 'p',
          text: '**Start with your real task.** The pitch says what Elephant does in three lines, then you make your first task right away. A spotlight shows one thing at a time: name it, then talk it through or add a file.',
        },
        P(null, ['v3-pitch', 'Pitch'], ['v3-name-tip', 'Name it'], ['v3-details-tip', 'Add details']),
        {
          type: 'p',
          text: '**One step at a time.** Open a task and the first step is lit up. Swipe the sheet up to full screen to add more details and get more suggested steps.',
        },
        P(null, ['v3-start-here', 'First step'], ['v3-more-steps', 'Get more steps']),
        {
          type: 'p',
          text: '**Groups are one shared task.** This also answers our professor’s old note about group projects. Instead of racing your friends, you split one big task: tap “I’ll take it” to claim a step, and everyone’s done steps fill the bar.',
        },
        { type: 'media', kind: 'interactive', widget: 'elephantGroups' },
        P(null, ['v3-group-tip', 'Take a step'], ['v3-group', 'Group progress']),
        {
          type: 'p',
          text: 'Once the app was settled, I brought it back into Figma as Final Mockup V3, reusing the same components and tokens so the design file matches what’s live.',
        },
      ],
    },
    {
      id: 'learned',
      title: 'What I learned',
      blocks: [
        {
          type: 'p',
          text: '**A real app tests things a prototype can’t.** People skimmed the Figma screens, but typed their actual homework into the app. That’s where the confusing words and the broken date picker showed up.',
        },
        {
          type: 'p',
          text: '**A good metaphor can still cost clarity.** The elephant made Elephant memorable. Using it for every label made it harder to use, so it became the brand, not the vocabulary.',
        },
        {
          type: 'p',
          text: '**Social features need a shared goal.** A leaderboard asks who’s winning. A shared task asks what’s left and who’s on it, which is what a group project actually needs.',
        },
      ],
    },
  ],
}
