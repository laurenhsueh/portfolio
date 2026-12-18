import { PROJECTS } from '../content/projects'
import HuddleArt from '../art/HuddleArt'
import QwestyArt from '../art/QwestyArt'
import ElephantArt from '../art/ElephantArt'
import LampArt from '../art/LampArt'

// animated card art by project `art` key (content/projects.js)
const ART = { huddle: HuddleArt, qwesty: QwestyArt, elephant: ElephantArt, lamp: LampArt }

function Media({ p }) {
  const Art = ART[p.art]
  if (Art) return <Art />
  if (p.image) return <img src={p.image} alt="" loading="lazy" />
  if (p.ph) return <div className="wk-ph" style={{ '--a': p.ph[0], '--b': p.ph[1] }} aria-hidden="true" />
  return <div className="media-ph" aria-hidden="true" />
}

/**
 * Work: Lauren's featured projects, three across (two on tablets, one on phones). Each card: the art,
 * then one line under it, "name — what it is" on the left and the year on the right. Cards without a
 * case study yet aren't links.
 */
export default function WorkGrid() {
  return (
    <section id="work" className="wk" aria-labelledby="wk-title" tabIndex={-1}>
      <h2 id="wk-title" className="wk-label">
        Work
      </h2>

      <ul className="wk-grid">
        {PROJECTS.map((p) => {
          const Tag = p.href ? 'a' : 'div'
          return (
            <li key={p.id} className="wk-item">
              <Tag className="wk-link" {...(p.href ? { href: p.href } : {})}>
                <div className="wk-media">
                  <Media p={p} />
                </div>
                <div className="wk-text">
                  <h3 className="wk-title">
                    {p.title} <span className="wk-short">— {p.short}</span>
                  </h3>
                  <p className="wk-date">{p.year}</p>
                </div>
              </Tag>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
