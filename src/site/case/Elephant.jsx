import PhoneClip from './PhoneClip'
import { Contents, HowMightWe, Label, Next, Opening, Takeaways, useWorld } from './Shell'

const IMG = '/case-studies/elephant/'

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

const SHEET = [
  { screen: 'home', ms: 1600, tap: [195, 230] },
  { screen: 'sheet-essay', ms: 2200, tap: [195, 60] },
  { screen: 'home', ms: 1300, tap: [195, 493] },
  { screen: 'sheet-python', ms: 2600 },
]

// finishing a task without opening it
const PIN = [
  { screen: 'home', ms: 1800, tap: [107, 338] },
  { screen: 'pin-one', ms: 1700, tap: [107, 338] },
  { screen: 'pin-two', ms: 1700, tap: [107, 318] },
  { screen: 'pin-done', ms: 2400 },
]
const HISTORY = [
  { screen: 'past-start', ms: 1800, tap: [195, 276] },
  { screen: 'past-hold', ms: 1300, tap: [330, 424] },
  { screen: 'past-gone', ms: 1800, tap: [342, 80] },
  { screen: 'past-list', ms: 2600, tap: [283, 380], push: true },
  { screen: 'past-back', ms: 2200 },
]

const DIRECTIONS = [
  ['Grotesque Japandi', 'japandi', 'By me'],
  ['Cute, handwritten, cozy', 'cozy', 'By a teammate'],
  ['Dark astral', 'astral', 'By me'],
]

const MIDFI = [
  ['class-home', 'The class version’s home screen, titled Bew Bew’s Elephants'],
  ['class-ai', 'Creating an elephant and breaking it into bites'],
  ['class-eat', 'An English essay with its list of bites taken'],
  ['class-group', 'A study group ranked by elephants eaten'],
]

// the colors in the app's own Figma variables, with what each one is for
const BRAND = [
  ['Maroon', '#852727'],
  ['Mustard', '#b48954'],
  ['Forest', '#6c7b58'],
  ['Brown', '#5b4d45'],
]
const APP = [
  ['Mustard', '#e8cd9c'],
  ['Periwinkle', '#b4bec7'],
  ['Mint', '#a4b38e'],
  ['Pink', '#c8a5a5'],
  ['Tan', '#d4c7b4'],
]
const ONBOARDING = [
  [
    'Class version',
    [
      ['class-tour-1', 'Big tasks can feel overwhelming. We call them elephants.'],
      ['class-tour-2', 'Break them into smaller bites'],
      ['class-tour-3', 'Join study groups and compete with friends'],
    ],
  ],
  [
    'Redesign',
    [
      ['walk/onb-intro', 'Big task? Start small, with three short steps'],
      ['walk/onb-account', 'Setting up an account while the elephant comes apart'],
      ['walk/onb-first', 'Adding your first big task, with a tip pointing at its name'],
    ],
  ],
]

const LEARNED = [
  [
    'A metaphor has to explain itself',
    'People should know what the app does and what each part means without learning our words first. If I have to explain the metaphor, it isn’t helping.',
  ],
  [
    'Small tasks still need a place',
    'Elephant is built for big tasks, so you’d still need another app for the small ones. Next, I’d find a way to hold both, so it can be the one place for everything you have to do.',
  ],
  [
    'A design system keeps a build consistent',
    'Setting up tokens in Figma first gave Claude Code rules to follow, like a 4-point grid and named colors. I’ll start future projects this way.',
  ],
]

const CONTENTS = [
  ['overview', 'Overview'],
  ['problem', 'Problem'],
  ['ideation', 'Ideation'],
  ['testing', 'Testing'],
  ['product', 'Product'],
  ['decisions', 'Decisions'],
  ['reflection', 'Reflection'],
]

function Swatches({ label, items }) {
  return (
    <div>
      <h4>{label}</h4>
      <ul>
        {items.map(([name, hex]) => (
          <li key={name}>
            <span style={{ background: hex }} />
            {name}
          </li>
        ))}
      </ul>
    </div>
  )
}

export default function Elephant() {
  useWorld('elephant')
  return (
    <article className="k">
      <Contents items={CONTENTS} />
      <Opening
        title="Elephant: a productivity app that breaks big tasks into small steps"
        video={`${IMG}art/hover.mp4`}
        poster={`${IMG}art/hero-render.webp`}
        alt="Elephant on a phone balanced on a wooden block elephant, adding a task and its steps"
        facts={[
          ['Timeline', ['Fall 2025', 'Fall 2026 (edited)']],
          ['Role', ['Product designer', 'Brand designer']],
          ['Team', ['Designer (me)', 'Four classmates, for the class version']],
          ['Skills', ['Branding', 'UI/UX', 'Figma design system', 'Claude Code']],
        ]}
      />

      <section className="k-sec" id="overview">
        <Label>Overview</Label>
        <h3 className="k-h2">Big tasks are hard to tackle, so Elephant breaks them into small steps</h3>
        <p className="k-p">
          Looking at a big task all at once is overwhelming, so people put off starting it. Elephant began as a class
          project with four teammates. Afterward, I redesigned it on my own and built it in React with Claude Code.{' '}
          <a className="k-link" href="/garden/elephant">
            Live app
          </a>
        </p>
        <p className="k-p qw-after">
          The hardest part was using the elephant idea without confusing people, so I took out the words they had to
          learn. It went from a class prototype to a working app that anyone can try.
        </p>
        <div className="k-fig k-pair">
          <img
            src={`${WALK}home.webp`}
            alt="The home page, with an essay pinned above three other tasks"
            loading="lazy"
          />
          <img src={`${WALK}add-three.webp`} alt="A history paper broken into its first three steps" loading="lazy" />
        </div>
      </section>

      <section className="k-sec" id="problem">
        <Label>Problem</Label>
        <h3 className="k-h2">Starting is the hard part</h3>
        <p className="k-p">
          Looking at a large task as a whole is overwhelming, and that often leads to procrastination. Once people get
          started, it gets easier. We heard this when we interviewed students about how they work.
        </p>
        <ul className="qw-found el-found">
          <li>
            <blockquote>
              <p>“I find it hard to start, but once I do, I don’t get distracted as much.”</p>
              <footer>Masa, college sophomore</footer>
            </blockquote>
            <h4>The first step matters most</h4>
          </li>
          <li>
            <blockquote>
              <p>“I feel intimidated when a task has no clear goal. That makes me want to procrastinate more.”</p>
              <footer>Milton, high school senior</footer>
            </blockquote>
            <h4>People need to see what to do next</h4>
          </li>
        </ul>
      </section>

      <HowMightWe>
        break big tasks into small steps for high school and college students, so that they know where to start
      </HowMightWe>

      <section className="k-sec" id="ideation">
        <Label>Ideation</Label>
        <h3 className="k-h2">We started with “what if” questions</h3>
        <p className="k-p">
          Each one led to product ideas, and everyone on the team voted for their top three. The yellow note is mine.
        </p>
        <img
          className="k-fig el-wide"
          src={`${IMG}ideas/what-if.webp`}
          alt="Nine product ideas on sticky notes, with stars, hearts and thumbs up for votes"
          loading="lazy"
          width="1143"
          height="515"
        />
      </section>

      <section className="k-sub">
        <h3 className="k-h2">We wanted something catchy that made sense</h3>
        <p className="k-p">
          We chose the elephant metaphor: “How do you eat an elephant? One bite at a time.” A huge task gets done the
          same way, in small pieces. We also wanted to connect it to friends keeping each other accountable.
        </p>
        <img
          className="k-fig el-wide"
          src={`${IMG}ideas/winners.webp`}
          alt="The ideas we chose, with a drawing of an elephant split into pieces that says one bite at a time"
          loading="lazy"
          width="1343"
          height="502"
        />
      </section>

      <section className="k-sub">
        <h3 className="k-h2">We explored three directions and settled on Grotesque Japandi</h3>
        <p className="k-p">It was the calmest of the three, which is how we wanted a big task to feel.</p>
        <ul className="el-dirs">
          {DIRECTIONS.map(([name, id, by]) => (
            <li key={id}>
              <h4>{name}</h4>
              <img
                src={`${IMG}brand/${id}-mood.webp`}
                alt={`${name} mood board`}
                loading="lazy"
                width="900"
                height="900"
              />
              <img
                src={`${IMG}brand/${id}-board.webp`}
                alt={`${name} brand board`}
                loading="lazy"
                width="900"
                height="1256"
              />
              <p>{by}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="k-sec" id="testing">
        <Label>Testing</Label>
        <h3 className="k-h2">We tested a mid-fidelity version with more than ten people</h3>
        <p className="k-p">
          It was simpler and less polished than the final app. People liked the elephant, but two things got in the way.
        </p>
        <div className="k-fig el-shots el-four">
          {MIDFI.map(([img, alt]) => (
            <img key={img} src={`${IMG}${img}.webp`} alt={alt} loading="lazy" width="390" height="850" />
          ))}
        </div>
        <div className="el-findings">
          <div>
            <h3 className="k-h2">The metaphor was hard to use</h3>
            <p className="k-p">
              People had to work out what “bites” and “plates” meant, and how the elephant fit their own work. The app
              now says “steps” and “tasks.”
            </p>
          </div>
          <div>
            <h3 className="k-h2">Competing with friends wasn’t fair</h3>
            <p className="k-p">
              Some tasks are much harder than others, so anyone could win by adding easy ones. A shared group task made
              more sense.
            </p>
          </div>
        </div>
      </section>

      <section className="k-sec" id="product">
        <Label>Product</Label>
        <h3 className="k-h2">I brought the final product to high fidelity</h3>
        <div className="k-walk">
          <PhoneClip
            steps={ADD}
            base={WALK}
            size={SIZE}
            label="Naming a task, picking from suggested steps, and choosing its color"
          />
          <div>
            <h3 className="k-h2">Define your task and the app suggests the steps</h3>
            <p className="k-p">
              Type it or record yourself talking about it. Then write your own steps or use the ones the app suggests.
            </p>
          </div>
        </div>
        <div className="k-walk">
          <PhoneClip steps={DO} base={WALK} size={SIZE} label="Finishing three steps while the elephant fills in" />
          <div>
            <h3 className="k-h2">Every step completed fills in more of the elephant</h3>
            <p className="k-p">The next step is always at the top, so you always know where to start.</p>
          </div>
        </div>
        <div className="k-walk">
          <PhoneClip steps={GROUP} base={WALK} size={SIZE} label="Joining a group task and taking a step" />
          <div>
            <h3 className="k-h2">Groups share one big task</h3>
            <p className="k-p">
              This replaced the leaderboard. Everyone claims a step from the same task, and each finished step fills one
              shared bar.
            </p>
          </div>
        </div>
        <div className="k-walk">
          <PhoneClip
            steps={HISTORY}
            base={WALK}
            size={SIZE}
            label="Clearing a finished task, finding it in the archive, and bringing another task back"
          />
          <div>
            <h3 className="k-h2">Your history keeps everything you’ve finished</h3>
            <p className="k-p">
              Clearing a task moves it to the archive. You can look back at what you’ve done, or bring a task back if
              you still need it.
            </p>
          </div>
        </div>
        <p className="k-p el-try">
          There’s also an interactive demo, with a few tasks already in it.{' '}
          <a className="k-link" href="/garden/elephant?try">
            Try the demo
          </a>
        </p>
      </section>

      <section className="k-sec" id="decisions">
        <Label>Decisions</Label>
        <h3 className="k-h2">The logo is an elephant made of balanced blocks</h3>
        <p className="k-p">
          I was inspired by balancing stones, abstract shapes and Japandi design. Each block is also a piece of your
          task, so finishing a step puts one back.
        </p>
        <div className="k-fig el-logo">
          <figure>
            <img src={`${IMG}brand/stones.webp`} alt="Smooth stones balanced in a stack" loading="lazy" />
            <figcaption>Balanced stones, from my mood board</figcaption>
          </figure>
          <figure>
            <img src={`${IMG}brand/autumnal.webp`} alt="Abstract shapes in warm browns and greens" loading="lazy" />
            <figcaption>
              Palette by @rubythe
              <wbr />
              designergal and @squarebase.co
            </figcaption>
          </figure>
          <figure>
            <img src={`${IMG}brand/logo.webp`} alt="The Elephant logo, built from four simple shapes" loading="lazy" />
            <figcaption>The Elephant logo</figcaption>
          </figure>
        </div>
      </section>

      <section className="k-sub">
        <h3 className="k-h2">The branding is earthy, and the app is softer</h3>
        <p className="k-p">
          Earthy colors feel calming and grounding, so people can stay calm while they work through their tasks. Inside
          the app, I made them more pastel. Each task also gets its own color, so you can tell which is which.
        </p>
        <div className="k-fig el-colors">
          <Swatches label="Branding" items={BRAND} />
          <Swatches label="In the app" items={APP} />
        </div>
      </section>

      <section className="k-sub">
        <h3 className="k-h2">I made an AI skill to turn my Figma file into a design system</h3>
        <p className="k-p">
          I made the design decisions, then built a Claude skill that takes the colors in my Figma file and turns them
          into a design system with matching tokens. Claude Code followed those tokens to build my React app, so I could
          go from design to code faster and keep everything consistent.{' '}
          <a
            className="k-link"
            href="https://www.figma.com/design/zjgO0MwitxlQO31FAobLZq/Lauren-s-Elephant?node-id=2035-2"
            target="_blank"
            rel="noreferrer"
          >
            See the Figma file
          </a>
        </p>
      </section>

      <section className="k-sub">
        <h3 className="k-h2">I redid onboarding so you start with a real task</h3>
        <p className="k-p">
          The original explained elephants and bites over three slides. Now one screen says what the app does, then
          helps you add your first task.
        </p>
        <div className="k-fig el-onb">
          {ONBOARDING.map(([label, shots]) => (
            <div key={label}>
              <h4>{label}</h4>
              <div className="el-shots">
                {shots.map(([img, alt]) => (
                  <img key={img} src={`${IMG}${img}.webp`} alt={alt} loading="lazy" width="390" height="850" />
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="k-sub">
        <h3 className="k-h2">You can finish a step right from the pinned card</h3>
        <p className="k-p">
          The original cards didn’t show much. Pinning now does more than move a task up: the card shows your next step
          and lets you mark it done.
        </p>
        <div className="k-fig el-shots el-two el-pin">
          <figure>
            <figcaption>Class version</figcaption>
            <img
              src={`${IMG}class-home.webp`}
              alt="Small cards with only a name and a due date"
              loading="lazy"
              width="390"
              height="850"
            />
          </figure>
          <figure>
            <figcaption>Redesign</figcaption>
            <PhoneClip
              steps={PIN}
              base={WALK}
              size={SIZE}
              label="Marking each step done from the pinned card until the task is finished"
            />
          </figure>
        </div>
      </section>

      <section className="k-sub">
        <div className="k-walk">
          <PhoneClip
            steps={SHEET}
            base={WALK}
            size={SIZE}
            label="Opening one task in a sheet, closing it, and opening another"
          />
          <div>
            <h3 className="k-h2">Tasks open in a sheet, so it’s easy to switch</h3>
            <p className="k-p">
              Opening a task used to take you to another page. Now your list stays right behind it, and you can jump to
              a different task.
            </p>
          </div>
        </div>
      </section>

      <section className="k-sec" id="reflection">
        <Label>Reflection</Label>
        <Takeaways items={LEARNED} />
      </section>

      <Next id="huddle" />
    </article>
  )
}
