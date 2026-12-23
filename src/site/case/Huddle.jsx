import { useState } from 'react'
import MiniWordle from '../interactives/MiniWordle'
import { Findings, FollowOrJoin, GroupOptions } from './HuddleArt'
import PhoneClip from './PhoneClip'
import { Contents, HowMightWe, Label, Next, Opening, useWorld, Takeaways } from './Shell'

const IMG = '/case-studies/huddle/'
const HOME = 1456 // full height of the Home page, in the app's pixels
const FEED = 1500

// The four walkthroughs. Taps are in the app's 402 x 874 pixels (see PhoneClip.jsx).
const ANNOUNCEMENTS = [
  { screen: 'home', nav: 'nav-home', scroll: [0, HOME], ms: 2000, tap: [205, 310] },
  { screen: 'announcements', push: true, ms: 2400, tap: [201, 433] },
  { screen: 'announcements-done', ms: 1700, tap: [300, 149] },
  { screen: 'announcements-filtered', ms: 2600 },
]
const COMMUNITIES = [
  { screen: 'home', nav: 'nav-home', scroll: [0, HOME], ms: 1000 },
  { screen: 'home', nav: 'nav-home', scroll: [582, HOME], ms: 2700, tap: [112, 610] },
  { screen: 'community-followed', push: true, ms: 2300, tap: [191, 290] },
  { screen: 'community-people', ms: 2300, tap: [288, 290] },
  { screen: 'community-overview', ms: 2600 },
]
const FEEDS = [
  { screen: 'feed-for-you', nav: 'nav-feed', scroll: [0, FEED], ms: 2800, tap: [196, 147] },
  { screen: 'feed-communities', ms: 2800, tap: [301, 147] },
  { screen: 'feed-discover', ms: 2800 },
]
const MAP = [
  { screen: 'map', ms: 1600, tap: [201, 575] },
  { screen: 'map-open', ms: 2500, tap: [201, 515] },
  { screen: 'community', push: true, ms: 1900, tap: [338, 185] },
  { screen: 'community-followed', ms: 2400 },
]

const WAYS = [
  ['For You', 'Sites near you or like yours, even ones you don’t follow'],
  ['My Communities', 'Only the sites you’ve joined or follow'],
  ['Discover', 'Everything else, nationwide'],
]

const CONTENTS = [
  ['overview', 'Overview'],
  ['problem', 'Problem'],
  ['product', 'Product'],
  ['decisions', 'Decisions'],
  ['handoff', 'Handoff'],
  ['reflection', 'Reflection'],
]

export default function Huddle() {
  useWorld('huddle')
  const [feed, setFeed] = useState(0)
  return (
    <article className="k">
      <Contents items={CONTENTS} />
      <Opening
        title="Huddle: building community across job sites nationwide"
        video={`${IMG}art/hover.mp4`}
        poster={`${IMG}art/hero-render.webp`}
        alt="Huddle on a phone lying on sunlit concrete, scrolling from Home to the feed to a community"
        facts={[
          ['Timeline', 'Summer 2026'],
          ['Role', ['Product designer', 'Product manager']],
          ['Team', ['Product designer and manager (me)', 'Project manager', 'Palantir engineer']],
          ['Skills', ['User research', 'Product management', 'Product strategy', 'UI/UX in Figma']],
        ]}
      />

      <section className="k-sec" id="overview">
        <Label>Overview</Label>
        <h3 className="k-h2">A place to see what’s happening at every job site</h3>
        <p className="k-p">
          McCarthy Building Companies is a national construction company. Because it’s so large, it’s hard to build
          community or find information outside your own region. I designed Huddle, an app where every job site gets its
          own space that anyone at McCarthy can follow.
        </p>
        <p className="k-p qw-after">
          Leadership had a lot of goals for this app, and fitting them together was the hard part. I used 30+ interviews
          to decide what mattered most and what to build first. The team is building it from my designs and testing it
          now.
        </p>
        <div className="k-fig k-pair">
          <img
            src={`${IMG}walk/home.webp`}
            alt="Huddle’s Home screen: urgent announcements, then popular posts"
            width="804"
            height="2912"
          />
          <img
            src={`${IMG}walk/feed-for-you.webp`}
            alt="Huddle’s feed, with a post from Metro University Housing"
            width="804"
            height="3000"
          />
        </div>
      </section>

      <section className="k-sec" id="problem">
        <Label>Problem</Label>
        <h3 className="k-h2">Job sites across regions struggled to connect</h3>
        <p className="k-p">
          My project manager and I were asked to create an app that gets announcements and important information to
          field teams, who don’t have easy access to a computer when they’re working on site. We were also asked to make
          it social, to replace Viva Engage, another social app that barely anyone used.
        </p>
        <p className="k-p hud-after">
          I wanted to find the real problem first. Was information missing? Was it scattered? Or were SharePoint, Teams,
          and Outlook not working?
        </p>
      </section>

      <section className="k-sub">
        <h3 className="k-h2">30+ interviews, from VPs to field crews</h3>
        <p className="k-p">
          We found out people mostly wanted to connect with the rest of the company, then get to the right people and
          resources. So I turned Huddle from a resource hub into a social app, with some resources still inside.
        </p>
        <Findings />
        <p className="k-p hud-after">
          I was also asked to include a map of every job site and a daily game to bring people back.
        </p>
      </section>

      <HowMightWe>
        help people at McCarthy connect and find information outside of their own region, so that a national company
        feels like one community
      </HowMightWe>

      <section className="k-sec" id="product">
        <Label>Product</Label>
        <h3 className="k-h2">Every job site is a community</h3>
        <p className="k-p">
          Think of a community on Reddit: a page where people post, comment, and follow along. In Huddle, each community
          is a real McCarthy job site or office. You’re in yours automatically, and you can follow any other to see
          what’s going on there.
        </p>

        <div className="k-walk">
          <PhoneClip
            steps={ANNOUNCEMENTS}
            label="Opening announcements from Home, acknowledging one, then filtering to the ones that still need it"
          />
          <div>
            <h3 className="k-h2">Announcements come first</h3>
            <p className="k-p">
              These were a priority ask, so they’re the first thing on Home. Tap one to acknowledge it, or sort to see
              what still needs you.
            </p>
          </div>
        </div>

        <div className="k-walk">
          <PhoneClip
            steps={COMMUNITIES}
            label="Scrolling Home to the communities, opening one, then looking at its People and Overview tabs"
          />
          <div>
            <h3 className="k-h2">Your own communities, on Home</h3>
            <p className="k-p">
              Home shows the sites you’ve joined or follow. Open one to read its posts, find all the people who work
              there, and get project details from SharePoint.
            </p>
          </div>
        </div>

        <div className="k-walk">
          <PhoneClip
            steps={FEEDS}
            onStep={setFeed}
            label="Switching the feed between For You, My Communities, and Discover"
          />
          <div>
            <h3 className="k-h2">Three ways to browse</h3>
            <ul className="hud-ways">
              {WAYS.map(([name, what], i) => (
                <li key={name} className={i === feed ? 'is-now' : undefined}>
                  <b>{name}</b> {what}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="k-walk">
          <PhoneClip steps={MAP} label="Tapping a site on the map, opening its community, and following it" />
          <div>
            <h3 className="k-h2">Find a site on the map</h3>
            <p className="k-p">
              The map is another way to discover communities. Tap a pin, then Learn more. If you’re interested, follow
              the site and its posts show up in your feed.
            </p>
          </div>
        </div>
      </section>

      <section className="k-sec" id="decisions">
        <Label>Decisions</Label>
        <h3 className="k-h2">Connecting everything through location</h3>
        <p className="k-p">
          The hardest part was fitting the features I was asked for into one app that made sense. The map felt out of
          place on its own, so I made every community a real location. A site’s pin on the map, its posts in the feed,
          and its card on Home are all the same community.
        </p>
        <div className="k-fig hud-same">
          <figure>
            <img
              src={`${IMG}walk/card-map.webp`}
              alt="Metro University Housing opened from its pin on the map"
              loading="lazy"
              width="804"
              height="1070"
            />
            <figcaption>On the map</figcaption>
          </figure>
          <figure>
            <img
              src={`${IMG}walk/card-feed.webp`}
              alt="A post from Metro University Housing in the feed"
              loading="lazy"
              width="804"
              height="1070"
            />
            <figcaption>In the feed</figcaption>
          </figure>
          <figure>
            <img
              src={`${IMG}walk/card-home.webp`}
              alt="The Metro University Housing card on Home, marked Followed"
              loading="lazy"
              width="804"
              height="1070"
            />
            <figcaption>On Home</figcaption>
          </figure>
        </div>
      </section>

      <section className="k-sub">
        <p className="k-p">
          Followers can read and comment. Only people who’ve joined can post, so each community stays on topic.
        </p>
        <FollowOrJoin />
      </section>

      <section className="k-sub">
        <h3 className="k-h2">Why you can’t make your own community</h3>
        <p className="k-p">
          In a company this large, too many communities get overwhelming fast. I looked at a few ways to group people
          and kept the one that’s easiest to understand.
        </p>
        <GroupOptions />
      </section>

      <section className="k-sub">
        <MiniWordle>
          <h3 className="k-h2">Two minutes, then back to work</h3>
          <p className="k-p">
            Workers aren’t supposed to be on their phones on the job, so the game had to fit in a break. We tested three
            ideas with employees. Trivia couldn’t fit every trade, and a raffle needed real prizes. Wordle won because
            it’s short, it’s daily, and you learn something about the company.{' '}
          </p>
          <p className="k-p qw-after">
            Here is an interactive demo. Today’s word is something you’d hear on a job site.
          </p>
        </MiniWordle>
      </section>

      <section className="k-sec" id="handoff">
        <Label>Handoff</Label>
        <h3 className="k-h2">I sent the reasons with the screens</h3>
        <p className="k-p">
          Our engineer built quickly with a lot of AI help, and screens drifted apart. I marked up what should change
          and why, so the thinking made it into the build.
        </p>
        <img
          className="k-wide"
          src={`${IMG}handoff.webp`}
          alt="One of my change slides, with red arrows between screens and a written reason for each change"
          loading="lazy"
          width="1200"
          height="665"
        />
      </section>

      <section className="k-sec" id="reflection">
        <Label>Reflection</Label>
        <Takeaways
          items={[
            [
              'It’s hard to fit this much into one app',
              'Leadership had a lot of goals, and I tried to incorporate all of them in a cohesive way. However, next time I’d push harder for the features that connect people across job sites, because too many features can make an app more confusing.',
            ],
            [
              'Build the foundation first',
              'As a product manager, I had to decide which features went out first. We started with the feed, because communities and the map don’t work without the posts and data behind it.',
            ],
            [
              'Make handoff easier for developers',
              'I made PDFs to explain my changes. Now I know design tokens and good documentation would keep the design and the code connected from the start.',
            ],
          ]}
        />
      </section>

      <Next id="qwesty" />
    </article>
  )
}
