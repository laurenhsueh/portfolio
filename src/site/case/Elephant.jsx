import { useNearViewport } from '../hooks/useNearViewport'
import Answers from './Answers'
import PhoneClip from './PhoneClip'
import { Contents, HowMightWe, Label, Next, Opening, useWorld } from './Shell'

const IMG = '/case-studies/elephant/'

// the same line of the app before and after testing (all from the V2 and V3 screens)
const WORDS = [
  ['Your plate', 'Your tasks'],
  ['Take a bite', 'Mark as done'],
  ['Every big task starts with a bite.', 'Big task? Start small.'],
]

const WALK = `${IMG}walk/`
const SIZE = [390, 850]
// all recorded from the working app
const ADD = [
  { screen: 'add-name', ms: 1800, tap: [195, 209] },
  { screen: 'add-details', ms: 2400, tap: [337, 445] },
  { screen: 'add-steps', ms: 2000, tap: [195, 602] },
  { screen: 'add-one', ms: 1300, tap: [195, 670] },
  { screen: 'add-two', ms: 1300, tap: [195, 730] },
  { screen: 'add-three', ms: 1500, tap: [195, 796] },
  { screen: 'add-style', ms: 1700, tap: [197, 487], push: true },
  { screen: 'add-color', ms: 2200, tap: [195, 796] },
]
const DO = [
  { screen: 'do-start', ms: 2200, tap: [60, 612] },
  { screen: 'do-one', ms: 2000, tap: [60, 636] },
  { screen: 'do-two', ms: 2000, tap: [60, 696] },
  { screen: 'do-done', ms: 2800 },
]
const GROUP = [
  { screen: 'group-tab', ms: 1700, tap: [195, 472] },
  { screen: 'group-link', ms: 1900, tap: [195, 792] },
  { screen: 'group-open', ms: 2600, tap: [317, 574], push: true },
  { screen: 'group-took', ms: 2400 },
  { screen: 'group-after', ms: 2200 },
]

// what friends got stuck on in the working app, and what it does now
const STUCK = [
  [
    'They had to work out what “bites” and “plates” meant',
    'find-words',
    'It says tasks and steps',
    'The home screen, titled Your tasks',
  ],
  [
    'The tour used a sample task, then they had to start over with their own',
    'find-tour',
    'The tour is your first task',
    'The first task, with a tip pointing at its name',
  ],
  [
    'A weekly race between friends didn’t make sense to them',
    'find-group',
    'Friends share one task',
    'A group task, with everyone’s steps filling one bar',
  ],
]

const CONTENTS = [
  ['overview', 'Overview'],
  ['problem', 'Problem'],
  ['ideation', 'Ideation'],
  ['product', 'Product'],
  ['testing', 'Testing'],
  ['reflection', 'Reflection'],
]

export default function Elephant() {
  useWorld('elephant')
  const near = useNearViewport('demo', '60%')
  return (
    <article className="k">
      {/* the app's own typeface, for the words lifted from it */}
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@700&display=swap" />
      <Contents items={CONTENTS} />
      <Opening
        title="Elephant: everyone loved the metaphor until they had to use it"
        video={`${IMG}art/hover.mp4`}
        poster={`${IMG}art/hero-render.webp`}
        alt="Elephant on a phone balanced on a wooden block elephant, adding a task and its steps"
        facts={[
          ['Timeline', 'Fall 2025 to fall 2026'],
          ['Role', 'Visual design with a teammate, then design and build on my own'],
          ['Team', ['Designer (me)', 'Four classmates, for the class version']],
          ['Skills', ['Branding', 'UI/UX in Figma', 'Building in React with Claude Code']],
        ]}
      />

      <section className="k-sec" id="overview">
        <Label>Overview</Label>
        <h3 className="k-h2">A to-do app that breaks one big task into small steps</h3>
        <p className="k-p">
          It started as a class project with four teammates. Afterward I redesigned it on my own, built it, and watched
          friends and classmates use it.
        </p>
        <div className="k-fig k-pair">
          <img src={`${WALK}add-three.webp`} alt="Adding a history paper and its first three steps" loading="lazy" />
          <img src={`${WALK}group-after.webp`} alt="A group task with a name on every step" loading="lazy" />
        </div>
      </section>

      <section className="k-sec" id="problem">
        <Label>Problem</Label>
        <h3 className="k-h2">Starting is the hard part</h3>
        <p className="k-p">We interviewed students about how they start and finish their work.</p>
        <div className="qw-quotes">
          <blockquote>
            <p>“I find it hard to start, but once I do, I don’t get distracted as much.”</p>
            <footer>Masa, college sophomore</footer>
          </blockquote>
          <blockquote>
            <p>“I feel intimidated when a task has no clear goal. That makes me want to procrastinate more.”</p>
            <footer>Milton, high school senior</footer>
          </blockquote>
        </div>
      </section>

      <HowMightWe>make a big task feel small enough to start</HowMightWe>

      <section className="k-sec" id="ideation">
        <Label>Ideation</Label>
        <h3 className="k-h2">How do you eat an elephant? One bite at a time.</h3>
        <p className="k-p">
          Our team brainstormed and voted. Three ideas won: a task you eat like an elephant, keeping friends
          accountable, and a wearable that tracks focus. We combined the first two. A teammate and I designed the look,
          and every piece of the logo became a piece of your task.
        </p>
        <div className="k-fig el-brand">
          <img
            src={`${IMG}brand-board.webp`}
            alt="Elephant’s brand board: earthy colors, a logo built from simple shapes, Space Grotesk and Roboto"
            loading="lazy"
            width="1391"
            height="1220"
          />
        </div>
      </section>

      <section className="k-sec" id="product">
        <Label>Product</Label>
        <div className="k-walk">
          <PhoneClip
            steps={ADD}
            base={WALK}
            size={SIZE}
            label="Naming a task, picking from suggested steps, and choosing its color"
          />
          <div>
            <h3 className="k-h2">You name the task, and it suggests the steps</h3>
            <p className="k-p">
              Type it, record yourself talking about it, or add the assignment. Take the steps you want or write your
              own.
            </p>
          </div>
        </div>
        <div className="k-walk">
          <PhoneClip steps={DO} base={WALK} size={SIZE} label="Finishing three steps while the elephant fills in" />
          <div>
            <h3 className="k-h2">Every step fills in more of the elephant</h3>
            <p className="k-p">The next step is always at the top, so you don’t have to decide where to start.</p>
          </div>
        </div>
        <div className="k-walk">
          <PhoneClip steps={GROUP} base={WALK} size={SIZE} label="Joining a group task and taking a step" />
          <div>
            <h3 className="k-h2">Groups work on one task together</h3>
            <p className="k-p">
              Tap “I’ll take it” to claim a step. Everyone can see who has what, and all the finished steps fill the
              same bar.
            </p>
          </div>
        </div>
      </section>

      <section className="k-sub" id="demo">
        <div className="k-walk el-demo">
          <div className="el-device">
            {near && <iframe src="/garden/elephant?try" title="Elephant, the working app" allow="microphone" />}
          </div>
          <div>
            <h3 className="k-h2">Interactive demo</h3>
            <p className="k-p">
              This is the real app. Add something you’ve been putting off. It forgets everything when you leave.{' '}
              <a className="k-link" href="/garden/elephant">
                Open it full size
              </a>
            </p>
          </div>
        </div>
      </section>

      <section className="k-sec" id="testing">
        <Label>Testing</Label>
        <h3 className="k-h2">People loved the prototype, then got stuck in the real app</h3>
        <p className="k-p">
          More than ten people tried our class prototype and called the elephant easy to understand. Once I built it and
          they were typing in their own homework, three things got in the way.
        </p>
        <div className="k-fig fnd">
          <Answers base={WALK} items={STUCK} />
        </div>
      </section>

      <section className="k-sub">
        <h3 className="k-h2">I took the joke out of the buttons</h3>
        <p className="k-p">The elephant is still the logo and the picture on every task. The words are plain now.</p>
        <dl className="k-fig el-swap">
          {WORDS.map(([was, now]) => (
            <div key={was}>
              <dt>
                <span className="sr-only">Before: </span>
                <s>{was}</s>
              </dt>
              <dd>
                <span className="sr-only">After: </span>
                {now}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="k-sec" id="reflection">
        <Label>Reflection</Label>
        <h3 className="k-h2">A prototype never shows you a broken date picker</h3>
        <p className="k-p">
          The confusing words and the date picker that failed on phones only showed up once people used the real thing.
          The metaphor made Elephant easy to remember. Using it for every label made it harder to use.
        </p>
      </section>

      <Next id="huddle" />
    </article>
  )
}
