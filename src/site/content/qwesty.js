// Qwesty case study. This file is the page's text, written from the Qwesty tab of the "Portfolio
// Case Studies" Google Doc plus a short section on the website (Figma: Snapquest-Qwesty Website).
// Text supports **bold** only. Media slots: set `src` (a path under /public) once the file
// exists; until then the slot shows a labeled placeholder. `ratio` is width / height.

const IMG = '/case-studies/qwesty/'
const M = (kind, file, label, ratio, extra = {}) => ({ type: 'media', kind, file, label, ratio, ...extra })
/** an image that's already in /public/case-studies/qwesty */
const I = (file, label, ratio) => M('image', file, label, ratio, { src: `${IMG}${file}` })

export const QWESTY = {
  id: 'qwesty',
  title: 'Qwesty',
  summary:
    'Qwesty is a smart toy that brings pretend play to kids through interactive stories and computer-vision hand gestures.',
  link: { href: 'https://qwesty.framer.website', label: 'Visit the website' },
  hero: I('site-hero.jpg', 'The Qwesty website hero', 1600 / 926),
  // [label, value or list of lines]
  meta: [
    ['Timeline', 'Feb 2025 – Jan 2026'],
    ['Role', ['Co-founder']],
    ['Team', ['2 co-founders']],
    ['Skills', ['Brand', 'User research', 'Product validation', 'UI/UX design']],
  ],
  sections: [
    {
      id: 'background',
      title: 'Background',
      blocks: [
        {
          type: 'p',
          text: 'Qwesty started with something I noticed. When I taught dance to 3 to 8 year olds, a lot of kids got restless, unmotivated, or even upset because they would rather be on their screens. Before and after class their faces were buried in devices until a parent had to gently pry them away.',
        },
        {
          type: 'p',
          text: 'Tech is only going to shape kids’ lives more, so we wanted to help them use it in a healthy way that supports imagination. That’s why my cofounder and I started Qwesty.',
        },
      ],
    },
    {
      id: 'problem',
      title: 'The problem isn’t screens, it’s what’s on them',
      blocks: [
        {
          type: 'list',
          items: [
            '**Most content isn’t made for kids.** It’s built for engagement, so it leans on high-stimulation entertainment that works against healthy development.',
            '**Kids’ attention is being exploited.** Fast, low-effort content is cheap to make and very profitable, especially with AI, and algorithms reward whatever gets clicks.',
            '**It kills creativity.** Kids lose patience for active, creative play. They don’t want to paint, build, or explore. They just want iPad time.',
          ],
        },
        { type: 'p', text: 'And as more young kids get their own devices, parents are worried.' },
        I('chart-devices.png', 'Device ownership of 0 to 8 year olds, 2011 to 2024 (Common Sense Media)', 1088 / 822),
        I('chart-parents.png', 'What parents of 0 to 8 year olds are concerned about (Common Sense Media)', 1260 / 710),
      ],
    },
    {
      id: 'research',
      title: 'What we heard',
      blocks: [
        { type: 'p', text: 'We interviewed 20 parents and teachers of kids ages 0 to 8.' },
        {
          type: 'quote',
          text: '"I do try to set some limits, but deep down, I feel that two children playing games together is a perfectly normal and happy experience. The key is just to manage the time and balance." Daisy, mom of a 7 year old',
        },
        {
          type: 'quote',
          text: '"In 2012, we would play, get messy... Fast forward to 2017 there\'s almost a phobia of finger painting or getting messy because children are now used to scrolling on screens." Dani, teacher of 3 to 8 year olds',
        },
        {
          type: 'list',
          items: [
            '**Parents want balanced, purposeful screen time,** not zero screen time.',
            '**Screen time causes fights at home.** Kids argue, complain, and negotiate.',
            '**Hands-on fun is disappearing.**',
          ],
        },
        {
          type: 'p',
          text: 'Balancing it is hard, especially for busy parents. According to Common Sense Media, 66% of parents use screens to keep their kid occupied so they can get things done or take a break.',
        },
        {
          type: 'hmw',
          text: 'How might we help parents promote healthy screen time with their kids through meaningful play?',
        },
      ],
    },
    {
      id: 'solution',
      title: 'Use stories to get kids moving',
      blocks: [
        {
          type: 'p',
          text: 'Kids already love stories. So instead of fighting screen time, Qwesty uses interactive storytelling to inspire kids to play and do their routines in the real world. The story only moves forward when the child does something.',
        },
        {
          type: 'quote',
          text: '"Cinderella sat by the fireplace, wishing she could feel a touch of the magic her mother once spoke of. Would you put your hands together and wish with her, to help her find that magic?"',
        },
        I('product-room.jpg', 'The Qwesty toy at home', 1600 / 900),
      ],
    },
    {
      id: 'walkthrough',
      title: 'How a Qwest works',
      blocks: [
        {
          type: 'ol',
          items: [
            '**The parent assigns tasks,** like "Make bed, clean toys."',
            '**Qwesty turns them into story Qwests.** "Help Cinderella clean up the toys scattered around the house so she can finish her chores and still make it to the ball."',
            '**The child gets their Qwests.** "Hello Princess! Your Cinderella adventure is beginning. You have two royal Qwests today."',
            '**The story plays out as they do it.** Gus and Jaq the mice show up to help gather the toys, and hand gestures move the story along.',
            '**Finishing unlocks SideQwests,** so the adventure keeps going.',
            '**The parent gets insights** and a summary of what their kid did.',
          ],
        },
        M('image', 'qwest-walkthrough.png', 'Storyboard of a Cinderella Qwest from the child’s point of view', 16 / 9),
      ],
    },
    {
      id: 'features',
      title: 'Features',
      blocks: [
        {
          type: 'p',
          text: '**Hand-gesture interaction.** Computer vision tracks the child’s hands, so wishing, waving, or reaching is how they talk to the story.',
        },
        {
          type: 'p',
          text: '**Interactive story packs.** Each pack is split into chapters, and each chapter holds Qwests, the tasks a parent assigns, like cleaning up or doing homework. AI turns those tasks into story-driven adventures, and a chapter ends once the child finishes all their Qwests.',
        },
        I('product-story.jpg', 'A story pack scene playing on the toy', 1),
        {
          type: 'p',
          text: '**Parent insights.** Parents see what their child completed and how they’re doing.',
        },
        M('image', 'app-screens.png', 'Parent app and story pack screens', 16 / 9),
      ],
    },
    {
      id: 'visual',
      title: 'Visual design',
      blocks: [
        {
          type: 'p',
          text: 'My cofounder and I designed the look together. We wanted it playful, cute, and inviting to young kids while staying gender-neutral. The magnifying glass shape says curiosity and exploration. Bright, warm colors, soft bubbly type, and gentle gradients keep it fun, modern, and tactile.',
        },
        I('brand-moodboard.jpg', 'Early brand moodboard with type, palettes, and references', 1600 / 900),
        M('image', 'logo-mascot.png', 'Final logo, mascot, and design system', 16 / 9),
      ],
    },
    {
      id: 'website',
      title: 'The website',
      blocks: [
        {
          type: 'p',
          text: 'I designed the website in Figma and built it in Framer. Qwesty was a new kind of product, so the site had to explain it fast and get parents onto the waitlist. Early versions read like a product page. The final one tells the story as you scroll, with illustrations that make it feel like a kid’s world.',
        },
        I('site-earlier-vs-final.jpg', 'The top of an earlier version (left) and the final site (right)', 1500 / 1483),
      ],
    },
    {
      id: 'learned',
      title: 'What I learned',
      blocks: [
        {
          type: 'p',
          text: '**Talk to users, and test with them.** The interviews changed what we built, from limiting screen time to using stories to make it purposeful.',
        },
        {
          type: 'p',
          text: '**Design for two users.** Parents buy it and kids use it. Every feature had to give kids something fun and give parents something they trust.',
        },
      ],
    },
  ],
}
