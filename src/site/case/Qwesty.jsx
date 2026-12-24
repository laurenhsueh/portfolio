import { lazy, Suspense, useRef } from 'react'
import SafeBoundary from '../SafeBoundary'
import { useNearViewport } from '../hooks/useNearViewport'
import PhoneClip from './PhoneClip'
import { Contents, HowMightWe, Label, Next, Opening, useWorld, Takeaways } from './Shell'

const QwestyToy = lazy(() => import('./QwestyToy'))
const IMG = '/case-studies/qwesty/'

// The story a parent's request turns into, one per pose in QwestyToy.jsx, in the same order.
// Each is a title that explains the step by itself, then what the toy says out loud.
const STEPS = [
  ['Parents type in what needs to get done'],
  ['Qwesty turns the tasks into a story', 'Hello, Princess! Your Cinderella adventure is beginning.'],
  [
    'Kids do their tasks to progress the story',
    'Oh no! Her stepmother won’t let her go to the ball until the house is clean. Can you help?',
  ],
  [
    'Qwesty takes a picture of the finished tasks',
    'You made your bed and cleaned your room! Hold me up for a picture.',
  ],
  [
    'Unique interactions make the experience fun',
    'Great job! Now let’s put our hands together and wish to go to the ball.',
  ],
  ['When they finish, their parent gets a notification'],
  ['Parents see what their child got done'],
]

// where each star lands around the toy (% of its area), its size, tilt and color
const STARS = [
  [14, 30, 40, -14, 0],
  [27, 9, 28, 10, 1],
  [76, 8, 36, 16, 0],
  [90, 27, 28, -10, 1],
  [92, 52, 40, 12, 0],
  [10, 56, 28, 18, 1],
  [79, 70, 24, -16, 0],
  [24, 74, 32, 8, 0],
]

// Common Sense Media's survey, as in the Qwesty launch deck
const WORRIES = [
  ['Spending too much time on screens', 80],
  ['What screens do to attention spans', 79],
  ['What screens do to mental health', 75],
]

// what people said, and what we took from it
const FOUND = [
  ['“My kid will try to argue, complain, or negotiate a lot.”', 'Alvin, dad', 'Limiting screen time wears parents out'],
  [
    '“There’s almost a phobia of finger painting or getting messy because children are now used to scrolling on screens.”',
    'Dani, teacher',
    'A device is the first thing kids reach for',
  ],
  [
    '“The key is just to manage the time and balance other activities.”',
    'Daisy, mom of a 7 year old',
    'Parents still think some screen time is fine',
  ],
]

const COLORS = ['#65c0b7', '#ff7f50', '#ffd671', '#ffd5a8', '#015c6c']

// the website, scrolled from the top to the quest picker
const PAGE = 3354
const SITE = [
  { screen: 'site-final', ms: 2600, scroll: [0, PAGE], from: 2440 },
  { screen: 'site-final', ms: 3200, scroll: [760, PAGE], from: 0 },
  { screen: 'site-final', ms: 3200, scroll: [1420, PAGE], from: 760 },
  { screen: 'site-final', ms: 3200, scroll: [2440, PAGE], from: 1420 },
]

const CONTENTS = [
  ['overview', 'Overview'],
  ['problem', 'Problem'],
  ['research', 'Research'],
  ['ideation', 'Ideation'],
  ['product', 'Product'],
  ['branding', 'Branding'],
  ['website', 'Website'],
  ['reflection', 'Reflection'],
]

export default function Qwesty() {
  useWorld('qwesty')
  const track = useRef(null)
  const near = useNearViewport('qw-toy', '80%')
  const still = <img className="qw-still" src={`${IMG}art/toy-product5.webp`} alt="The Qwesty toy" />
  return (
    <article className="k">
      <Contents items={CONTENTS} />
      <Opening
        title="Qwesty: a tech toy that gets kids off screens and into the real world"
        video={`${IMG}art/hover.mp4`}
        poster={`${IMG}art/cover.webp`}
        alt="The Qwesty toy beside a laptop on a kid’s shelf, then a scroll through the Qwesty website"
        facts={[
          ['Timeline', 'Feb 2025 – Jan 2026'],
          ['Role', ['Product designer', 'Product strategist']],
          ['Team', ['Co-founder (me)', 'Co-founder (Mina Sun)', 'Initial ideation with three classmates']],
          ['Skills', ['User research', 'Branding', 'UI/UX in Figma', 'Rendering in Blender']],
        ]}
      />

      <section className="k-sec" id="overview">
        <Label>Overview</Label>
        <h3 className="k-h2">An interactive toy that turns tasks into adventures</h3>
        <p className="k-p">
          Kids are growing up on apps made to be addictive. Qwesty is an augmented reality toy that gets them off the
          screen. Parents send in tasks, like cleaning up toys, and it turns them into a story kids act out in the real
          world.
        </p>
        <p className="k-p qw-after">
          I started it with Mina Sun and worked on the research, branding, website, and renders. Our first idea could
          teach anything, which was too much, so the hard part was narrowing it down to stories. Our launch test turned
          8% of clicks into leads, against a goal of 4%.
        </p>
        <p className="k-p qw-after">
          You can visit the{' '}
          <a className="k-link" href="https://qwesty.framer.website" target="_blank" rel="noreferrer">
            website
          </a>
          , or see our{' '}
          <a
            className="k-link"
            href="https://drive.google.com/file/d/11XJV552tR43FnZQNczYVKGWbKU8RYszh/view"
            target="_blank"
            rel="noreferrer"
          >
            pitch deck
          </a>{' '}
          and{' '}
          <a
            className="k-link"
            href="https://docs.google.com/spreadsheets/d/19XVIWhvsnDdS_w3fvB1W5_ybBt-Stz0or4d9HTxJ0Zs/preview"
            target="_blank"
            rel="noreferrer"
          >
            pro forma
          </a>
          .
        </p>
        <img
          className="k-wide"
          src={`${IMG}toy-at-home.webp`}
          alt="Qwesty on its charging dock on a table at home, with a quest on its screen: Help someone in need today"
          width="1620"
          height="1080"
        />
      </section>

      <section className="k-sec" id="problem">
        <Label>Problem</Label>
        <h3 className="k-h2">Technology isn’t designed for kids, but they’re growing up on it</h3>
        <p className="k-p">
          Apps are made to be addictive, and that negatively affects children. I used to teach dance to 3 to 8 year
          olds. Before and after class, they were on a device until a parent pried it away.
        </p>
        <p className="k-p qw-after">
          By 2024, 51% of kids 8 and under had their own mobile device, up from 3% in 2011. Parents are finding it
          harder to keep screen time healthy.
        </p>
        <figure className="k-fig qw-chart">
          <h4>Parents of kids 8 and under who are at least somewhat concerned about</h4>
          <dl>
            {WORRIES.map(([what, n]) => (
              <div key={what}>
                <dt>{what}</dt>
                <dd>
                  {/* the longest bar fills the row, and the rest keep their proportion to it */}
                  <span style={{ width: `${(n / WORRIES[0][1]) * 100}%` }}>{n}%</span>
                </dd>
              </div>
            ))}
          </dl>
          <figcaption>Source: Common Sense Media, “Media Use by Kids Zero to Eight”</figcaption>
        </figure>
      </section>

      <section className="k-sec" id="research">
        <Label>Research</Label>
        <h3 className="k-h2">We interviewed the people we were making it for</h3>
        <p className="k-p">
          We talked to 16 people, including nine parents, three teachers, three professionals, and one kid. We asked
          about their days and the rules at home, so they’d tell us what really happens and not just be nice about our
          idea.
        </p>
        <ul className="qw-found">
          {FOUND.map(([quote, who, what]) => (
            <li key={who}>
              <blockquote>
                <p>{quote}</p>
                <footer>{who}</footer>
              </blockquote>
              <h4>{what}</h4>
            </li>
          ))}
        </ul>
      </section>

      <HowMightWe>
        turn everyday tasks into play for young kids, so that they spend less time on screens and more time in the real
        world
      </HowMightWe>

      <section className="k-sec" id="ideation">
        <Label>Ideation</Label>
        <h3 className="k-h2">Brainstorming the toy</h3>
        <p className="k-p">
          We talked about what we wanted and landed on a toy with a camera, similar to AR, that could scan the world and
          give kids quests. We then drew the shapes it could take, like a bear, a sword, or a compact mirror. We picked
          the magnifying glass because kids already know to hold it up to something they’re curious about.
        </p>
        <figure className="qw-board">
          <img
            src={`${IMG}ideas/whiteboard.webp`}
            alt="A whiteboard titled SnapQuest, covered in marker sketches of toys with cameras, including bears, a sword, a watch, and magnifying glasses"
            width="2000"
            height="1120"
            loading="lazy"
          />
          <figcaption>
            Our whiteboard, back when Qwesty was called SnapQuest. Photo courtesy of my co-founder (Mina).
          </figcaption>
        </figure>
      </section>

      <section className="k-sub">
        <h3 className="k-h2">Narrowing it down to stories</h3>
        <p className="k-p">
          At first the toy could recognize anything and teach kids about anything, which was too broad and not
          imaginative enough. We mapped out what kids would want and focused on imagination, so Qwesty would tell
          interactive stories based on quests from their parents.
        </p>
        <figure className="qw-board qw-map">
          <img
            src={`${IMG}ideas/map.webp`}
            alt="A map of pink sticky notes branching from two problems, increased screen time and communication, with stars and hearts on the favorites"
            width="2000"
            height="1041"
            loading="lazy"
          />
          <figcaption>Our idea map in Figma.</figcaption>
        </figure>
      </section>

      <section className="k-sec" id="product">
        <Label>Product</Label>
        <h3 className="k-h2">Parents buy it and kids use it, so both had to want it</h3>
        <p className="k-p">
          Parents want help with everyday things like chores, and kids want to play. So parents choose the quests, and
          kids get a story. Here’s how one goes.
        </p>
        <div className="qw-toy" id="qw-toy" ref={track}>
          <div className="qw-stage" data-step="0">
            <img className="qw-room" src={`${IMG}room.webp`} alt="" width="1600" height="1200" loading="lazy" />
            <SafeBoundary fallback={still}>
              <Suspense fallback={still}>{near ? <QwestyToy trackRef={track} /> : still}</Suspense>
            </SafeBoundary>
            <ol className="qw-steps">
              {STEPS.map(([title, says]) => (
                <li key={title}>
                  <h3 className="k-h1">{title}</h3>
                  {says && <p className="qw-says">{says}</p>}
                </li>
              ))}
            </ol>
            <div className="qw-stars" aria-hidden="true">
              {STARS.map(([x, y, size, tilt, color], i) => (
                <svg
                  key={i}
                  viewBox="-12 -12 24 24"
                  width={size}
                  height={size}
                  style={{ '--x': x, '--y': y, '--tilt': `${tilt}deg`, '--i': i, color: COLORS[2 - color] }}
                >
                  <path d="M0-9 2.7-3.7 8.6-2.8 4.3 1.4 5.3 7.3 0 4.5-5.3 7.3-4.3 1.4-8.6-2.8-2.7-3.7Z" />
                </svg>
              ))}
            </div>
            <p className="qw-note is-sent">
              <b>Mom</b> Clean your room and make your bed
            </p>
            <p className="qw-note is-back">
              <b>Qwesty</b> All done! See how it went.
            </p>
            <p className="qw-note is-sum">
              <img
                src={`${IMG}tidy-room.webp`}
                alt="A made bed and toys put away"
                width="720"
                height="480"
                loading="lazy"
              />
              <span>
                <b>How it went</b> Room cleaned
                <br />
                Bed made
              </span>
            </p>
            <p className="qw-more" aria-hidden="true">
              Keep scrolling
              <svg viewBox="0 0 16 16" width="16" height="16">
                <path d="M8 2.5v11M3.5 9 8 13.5 12.5 9" />
              </svg>
            </p>
          </div>
        </div>
      </section>

      <section className="k-sec" id="branding">
        <Label>Branding</Label>
        <h3 className="k-h2">Playful, and for any kid</h3>
        <p className="k-p">
          We wanted it to feel cute and inviting without looking like it was only for boys or only for girls. The
          letters are round and bubbly, the colors are warm, and the Q is a magnifying glass.
        </p>
        <div className="qw-brand">
          <img
            src={`${IMG}brand/logos.webp`}
            alt="Logo sketches: magnifying glass marks with different centers, and six versions of the Qwesty name"
            width="1720"
            height="900"
            loading="lazy"
          />
          <div>
            <img src={`${IMG}brand/logo.svg`} alt="The final Qwesty logo" width="245" height="72" loading="lazy" />
            <ul aria-label="Brand colors: teal, orange, yellow, peach, and deep blue">
              {COLORS.map((c) => (
                <li key={c} style={{ background: c }} />
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="k-sec" id="website">
        <Label>Website</Label>
        <div className="k-film qw-site">
          <PhoneClip
            page
            steps={SITE}
            base={IMG}
            size={[1400, 875]}
            label="The Qwesty website, scrolling from the toy, down an illustrated path of quests, to a quest picker"
          />
        </div>
        <h3 className="k-h2 qw-under">The website is playful and imaginative</h3>
        <p className="k-p">
          We experimented with a lot of colors, and wanted every part of the page to feel like play. I drew the clouds,
          the buildings, the plants, and the path in Figma with the pen tool.{' '}
          <a
            className="k-link"
            href="https://www.figma.com/design/6Zuq9WQb1NlWprnSvk9hgQ/Snapquest-Qwesty-Website?node-id=0-1"
            target="_blank"
            rel="noreferrer"
          >
            See the Figma file
          </a>
        </p>
        <h3 className="k-h2 qw-under">The website makes you feel like you’re stepping outside</h3>
        <p className="k-p">
          My first version was less playful. For this one, I wanted it to feel like you’re a kid again and just walked
          out the door. You start in the sky with hand-drawn sketches, then slowly move down into the grass, along a
          path through a neighborhood, and to a river.
        </p>
      </section>

      <section className="k-sec" id="reflection">
        <Label>Reflection</Label>
        <Takeaways
          items={[
            [
              'Be specific about the product',
              'We started with a toy that could recognize and teach anything, which was too much. It made sense once we picked one thing, turning tasks into stories.',
            ],
            [
              'Consider feasibility early',
              'It wasn’t realistic with the resources we had. Two students couldn’t cover the hardware, and we struggled to find engineers. Next time I’d find that out before designing all of it.',
            ],
            [
              'Know and test with your users',
              'We had more than one, including parents, kids, and teachers, and they each wanted something different. Testing with all of them keeps you from building something nobody wants.',
            ],
          ]}
        />
      </section>

      <Next id="annenberg" />
    </article>
  )
}
