import PhoneClip from './PhoneClip'
import Problems from './AnnenbergProblems'
import { Contents, HowMightWe, Label, Next, Opening, useWorld, Takeaways } from './Shell'

const IMG = '/case-studies/annenberg-media/'

// the finished homepage (Figma, with photos added for the Blender render), scrolled top to bottom
const PAGE = 6871
const HOME = [
  { screen: 'home', ms: 5600, hold: 4000, scroll: [0, PAGE], from: 5200 },
  { screen: 'home', ms: 3000, scroll: [1130, PAGE], from: 0 },
  { screen: 'home', ms: 3000, scroll: [2480, PAGE], from: 1130 },
  { screen: 'home', ms: 3000, scroll: [3360, PAGE], from: 2480 },
  { screen: 'home', ms: 3000, scroll: [5200, PAGE], from: 3360 },
]

// what the interviews turned up, and what changed because of it
const FOUND = [
  ['People couldn’t tell what the side columns were', 'Every section on the page has a label'],
  ['It was hard to know which stories mattered most', 'One lead story, with Latest right beside it'],
  ['Smaller desks were hard to find', 'You can browse every desk from the homepage'],
  ['Sections and columns felt crowded', 'There’s more space between everything'],
]

const TYPE = [
  ['current', 'The current site, in Arial and Georgia'],
  ['newsroom-dense', 'Newsroom Dense'],
  ['old-style', 'Old Style'],
  ['roboto-serif', 'Roboto Serif'],
  ['spectral', 'Spectral'],
  ['modern-song', 'Modern Song, the one we chose'],
]

const DIRECTIONS = [
  ['dir-lauren', 'My Classic Broadsheet', 'A wireframe with one large lead story and a numbered Trending list'],
  ['dir-lily', 'Lily’s Dynamic Desks', 'A wireframe with labeled sections and tabs for each desk'],
  ['dir-final', 'The final homepage', 'The final homepage, with a lead story, Trending, Latest, and Editor’s picks'],
]

const COLORS = [
  ['--color-primary', '#990000'],
  ['--text-color', '#121212'],
  ['--text-color-subtle', '#6b6b6b'],
  ['--border-color', '#bfbfbf'],
]
const SPACING = [
  ['--global-spacing-2', 8],
  ['--global-spacing-4', 16],
  ['--global-spacing-6', 32],
  ['--global-spacing-10', 64],
]

const CONTENTS = [
  ['overview', 'Overview'],
  ['problem', 'Problem'],
  ['research', 'Research'],
  ['planning', 'Planning'],
  ['ideation', 'Ideation'],
  ['product', 'Product'],
  ['handoff', 'Handoff'],
  ['reflection', 'Reflection'],
]

export default function Annenberg() {
  useWorld('annenberg')
  return (
    <article className="k">
      <Contents items={CONTENTS} />
      <Opening
        title="Annenberg Media: making USC’s student newsroom easier to read and explore"
        video={`${IMG}art/hover.mp4`}
        poster={`${IMG}art/cover.webp`}
        alt="The new Annenberg Media homepage on a laptop, with the page rolling off the screen as a printed newspaper"
        facts={[
          ['Timeline', 'Sep 2026 – present'],
          ['Role', ['Web lead', 'UX lead']],
          ['Team', ['Co-lead (me)', 'Co-lead (Win Thant Tin Han)', 'About 20 people on three teams']],
          ['Skills', ['Program management', 'UI/UX in Figma', 'Design systems', 'React']],
        ]}
      />

      <section className="k-sec" id="overview">
        <Label>Overview</Label>
        <h3 className="k-h2">A new homepage for a newsroom of 350+ student journalists</h3>
        <p className="k-p">
          Annenberg Media is USC’s student newsroom, where students report for 20+ desks. Its homepage was hard to read,
          and most desks were hard to find. I helped start the product team, plan the work for about 20 people, and lead
          UX for the redesign.
        </p>
        <p className="k-p qw-after">
          The hard part was giving every desk a chance to be seen without crowding the page. Every section now has a
          label, and you can browse every desk from the homepage. The design is done, and our developers are building
          it.
        </p>
        <div className="k-fig ann-top">
          <img
            src={`${IMG}home-top.webp`}
            alt="The top of the new homepage: one lead story, with Trending below it and Latest beside it"
            width="1720"
            height="1150"
          />
        </div>
      </section>

      <section className="k-sec" id="problem">
        <Label>Problem</Label>
        <h3 className="k-h2">The homepage was hard to read and hard to navigate</h3>
        <p className="k-p">
          An editor told us the columns were confusing because nothing says what they are. When I went through the page
          myself, I also found problems with the spacing, fonts, and alignment that made it feel squished.
        </p>
        <Problems />
      </section>

      <section className="k-sec" id="research">
        <Label>Research</Label>
        <h3 className="k-h2">We asked the people who use it</h3>
        <p className="k-p">
          We interviewed two students in the newsroom and a professor who oversees it. Lily, one of the three designers
          on my UX team, led most of those conversations, and each of us audited the site too. Here’s what we heard, and
          what we changed because of it.
        </p>
        <div className="k-fig ann-found">
          <h4>What we heard</h4>
          <h4>What we changed</h4>
          {FOUND.map(([heard, did]) => (
            <div key={heard}>
              <p>{heard}</p>
              <p>{did}</p>
            </div>
          ))}
        </div>
      </section>

      <HowMightWe>
        label and organize the homepage for Annenberg Media’s readers, so that they can find stories from every desk
      </HowMightWe>

      <section className="k-sec" id="planning">
        <Label>Planning</Label>
        <h3 className="k-h2">We fixed the foundation before the homepage</h3>
        <p className="k-p">
          I planned the timeline and weekly tasks in sprints. Each of our three teams has a project manager, a UX
          designer, and developers, so design and code move together.
        </p>
        <div className="k-fig ann-plan">
          <div>
            <h4>Sprints 1 and 2: the foundation</h4>
            <p>
              Audits, interviews, and one system for type, color, and spacing. Developers turned repeated code into
              shared components.
            </p>
          </div>
          <div>
            <h4>Sprint 3: the homepage</h4>
            <p>Final layouts for desktop, tablet, and phone, then building the new features.</p>
          </div>
        </div>
      </section>

      <section className="k-sec" id="ideation">
        <Label>Ideation</Label>
        <h3 className="k-h2">We tried 25 type systems to find the right voice</h3>
        <p className="k-p">
          The three designers on my UX team (Maia, Lily, and Emilie) and I each explored fonts, then we mocked up our
          favorites on the real homepage. Five made it past that. We starred the ones we liked most and chose Modern
          Song, which was one of mine.
        </p>
        <div className="k-fig ann-type">
          {TYPE.map(([id, name]) => (
            <figure key={id}>
              <img src={`${IMG}type/${id}.webp`} alt="" width="548" height="440" loading="lazy" />
              <figcaption>{name}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section className="k-sub">
        <h3 className="k-h2">We combined our favorite layouts into one</h3>
        <p className="k-p">
          Each of us designed full homepages, using AI to try more layouts quickly. We starred the parts we liked, then
          combined the header from my layout with the desks from Lily’s and kept revising.
        </p>
        <div className="k-fig ann-dirs">
          {DIRECTIONS.map(([id, name, alt]) => (
            <figure key={id}>
              <img src={`${IMG}${id}.webp`} alt={alt} width="900" height="1188" loading="lazy" />
              <figcaption>{name}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section className="k-sec" id="product">
        <Label>Product</Label>
        <div className="k-film qw-site">
          <PhoneClip
            page
            steps={HOME}
            base={IMG}
            size={[1720, 1075]}
            label="The new homepage, scrolling from the lead story to videos, desks, and more stories"
          />
        </div>
        <h3 className="k-h2 qw-under">A homepage that’s easier to scan</h3>
        <p className="k-p">
          There’s one lead story at the top, clear sections below it, and more room between everything.
        </p>
      </section>

      <section className="k-sub">
        <h3 className="k-h2">Every section says what it is</h3>
        <p className="k-p">
          The columns at the top used to have no labels. Now the one on the right says Latest, and every section below
          it is labeled in the same style.
        </p>
        <figure className="k-fig">
          <img
            src={`${IMG}labels.webp`}
            alt="The top of the new homepage, with Trending, Latest, and Editor’s picks labeled in red italics"
            width="1720"
            height="1600"
            loading="lazy"
          />
        </figure>
      </section>

      <section className="k-sub">
        <h3 className="k-h2">Every desk gets a spot</h3>
        <p className="k-p">
          Most desks used to share one row called Other. Lily designed Browse by Desk, which lets readers move through
          all of them, so smaller desks are easier to find.
        </p>
        <figure className="k-fig">
          <img
            src={`${IMG}browse.webp`}
            alt="Browse by Desk, with Sports selected in a row of desks and its stories below"
            width="1720"
            height="764"
            loading="lazy"
          />
        </figure>
      </section>

      <section className="k-sub">
        <h3 className="k-h2">It works on every screen</h3>
        <p className="k-p">
          The three designers each took a section and designed it for tablet and phone. We combined the parts we liked
          into one page. On phones, we made the lead photo taller so it fills more of the screen.
        </p>
        <figure className="k-fig ann-sizes">
          <img src={`${IMG}tablet.webp`} alt="The homepage on a tablet" width="1024" height="1400" loading="lazy" />
          <img src={`${IMG}phone.webp`} alt="The homepage on a phone" width="393" height="1322" loading="lazy" />
        </figure>
        <p className="k-p qw-after ann-credit">
          Photos by Annenberg Media’s Ling Luo, Nathan Elias, Louis Herndon, Deja Shearrill, Jason Goode, Nia Crichelle
          Robertson, and Olivia Smith, and courtesy of Nina Moothedath. The rest are stand-ins from Wikimedia Commons.
        </p>
      </section>

      <section className="k-sec" id="handoff">
        <Label>Handoff</Label>
        <h3 className="k-h2">Design and code use the same names</h3>
        <p className="k-p">
          The site is built in React on Arc, the Washington Post’s publishing system. Our code already had its own
          variables, so I used AI and Figma’s MCP to build a design system that matches them. The colors and spacing
          have the same names in both places, so developers don’t have to guess. The final design also has notes for
          them to build from.
        </p>
        <div className="k-fig ann-tokens">
          <ul aria-label="Colors">
            {COLORS.map(([name, hex]) => (
              <li key={name}>
                <span style={{ background: hex }} />
                <code>{name}</code>
              </li>
            ))}
          </ul>
          <ul aria-label="Spacing">
            {SPACING.map(([name, px]) => (
              <li key={name}>
                <span>
                  <i style={{ width: px }} />
                </span>
                <code>{name}</code>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="k-sec" id="reflection">
        <Label>Reflection</Label>
        <Takeaways
          items={[
            [
              'Ask the people who use it first',
              'An earlier redesign went ahead without much input, and people didn’t like it. This one started with their critiques. We can’t make everyone happy, but we can make sure they’re heard.',
            ],
            [
              'Design for how it gets built',
              'Learning React changed how I design. I think in containers that can be reused and scale to any screen, which makes the site easier for the next team to edit.',
            ],
          ]}
        />
      </section>

      <Next id="beatmap" />
    </article>
  )
}
