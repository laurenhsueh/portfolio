// Huddle's visuals: what the interviews found, follow vs. join, and the three ways to group people.
import Answers from './Answers'

const IMG = '/case-studies/huddle/walk/'

const Person = ({ x, y = 0, s = 1, ...rest }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} {...rest}>
    <circle cx="0" cy="-7" r="5" />
    <path d="M-9 9a9 9 0 0 1 18 0z" />
  </g>
)

const GAPS = [
  [
    'You can’t really see what anyone’s up to',
    'find-news',
    'Every site has a feed',
    'A post from the St. Louis Office',
  ],
  [
    'It’s hard to know who to contact without digging through documentation',
    'find-people',
    'Every site lists its people',
    'The People tab of a job site',
  ],
  [
    'Project info was in SharePoint, in a different template every time, so it was hard to find',
    'find-info',
    'Every site has the same overview',
    'The Overview tab of a job site',
  ],
]

/** What already worked, what didn't, and the part of Huddle that answers each gap. */
export function Findings() {
  return (
    <div className="k-fig fnd">
      <div className="fnd-ok">
        <h4>Teams and Outlook already work</h4>
        <p>There isn’t a lack of communication within your own region.</p>
      </div>
      <h4>Across job sites, it’s harder to connect</h4>
      <Answers base={IMG} items={GAPS} />
    </div>
  )
}

const ACCESS = [
  ['tag-joined', 'Joined', 'Your own site. You’re added automatically.', 'You can read, comment, and post.'],
  ['tag-followed', 'Followed', 'Any other site you’re curious about.', 'You can read and comment, but not post.'],
]

/** Follow vs. join: the app's own cards, and what each one lets you do. */
export function FollowOrJoin() {
  return (
    <ul className="k-fig acc">
      {ACCESS.map(([img, name, who, can]) => (
        <li key={name}>
          <img
            src={`${IMG}${img}.webp`}
            alt={`A community card marked ${name}`}
            width="348"
            height="454"
            loading="lazy"
          />
          <div>
            <h4>{name}</h4>
            <p>{who}</p>
            <p>{can}</p>
          </div>
        </li>
      ))}
    </ul>
  )
}

// drawn like the app: white cards, red for what's yours
const Face = ({ x, y, r = 17 }) => (
  <g>
    <circle className="grp-card" cx={x} cy={y} r={r} />
    <Person x={x} y={y + 1} s={r / 17} />
  </g>
)
const GROUPS = [
  [
    'Profiles only',
    'People, but no places. The map would feel disconnected from everyone.',
    <g key="p">
      {[
        [44, 42],
        [120, 36],
        [196, 46],
        [44, 100],
        [120, 104],
        [196, 98],
      ].map(([x, y]) => (
        <Face key={`${x}-${y}`} x={x} y={y} r={21} />
      ))}
    </g>,
  ],
  [
    'Make your own',
    'Dog groups, cat groups, and soon too many to keep up with.',
    <g key="m">
      {[
        ['Dogs', 10, 12, 60],
        ['Cats', 78, 8, 56],
        ['Memes', 142, 14, 72],
        ['Golf', 26, 44, 54],
        ['More dogs', 88, 40, 98],
        ['Lunch', 178, 48, 62],
        ['Fishing', 6, 76, 76],
        ['Trucks', 90, 72, 68],
        ['Cats 2', 164, 80, 68],
        ['Parking', 34, 106, 78],
        ['Dog memes', 116, 106, 104],
      ].map(([name, x, y, w]) => (
        <g key={name}>
          <rect className="grp-card" x={x} y={y} width={w} height="28" rx="14" />
          <text x={x + w / 2} y={y + 19} textAnchor="middle">
            {name}
          </text>
        </g>
      ))}
    </g>,
  ],
  [
    'Job sites only',
    'Each community is a real place, so things stay about work.',
    <g key="j">
      <clipPath id="grp-photo">
        <path d="M0 56V8a8 8 0 0 1 8-8h56a8 8 0 0 1 8 8v48z" />
      </clipPath>
      {['a', 'b', 'c'].map((n, i) => (
        <g key={n} transform={`translate(${6 + i * 78} 18)`}>
          <rect className="grp-card" width="72" height="104" rx="8" />
          <image
            href={`${IMG}site-${n}.webp`}
            width="72"
            height="56"
            preserveAspectRatio="xMidYMid slice"
            clipPath="url(#grp-photo)"
          />
          <Person x={20} y={82} s={0.9} />
          <Person x={52} y={82} s={0.9} />
          <Person x={36} y={86} s={1.1} />
        </g>
      ))}
    </g>,
  ],
]

export function GroupOptions() {
  return (
    <ul className="grp">
      {GROUPS.map(([name, why, art], i) => (
        <li key={name} className={i === 2 ? 'is-chosen' : undefined}>
          <svg viewBox="0 0 240 140" aria-hidden="true">
            {art}
          </svg>
          <strong>{name}</strong>
          <span>{why}</span>
        </li>
      ))}
    </ul>
  )
}
