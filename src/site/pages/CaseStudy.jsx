import { Fragment } from 'react'
import MaskedTitle from '../motion/MaskedTitle'
import PhoneTour from '../interactives/PhoneTour'
import MiniWordle from '../interactives/MiniWordle'
import { V1V2Compare, BrandCompare } from '../interactives/HuddleCompares'
import { GroupsCompare } from '../interactives/ElephantCompares'

// interactive media slots name one of these with `widget`
const WIDGETS = {
  tour: PhoneTour,
  wordle: MiniWordle,
  v1v2: V1V2Compare,
  brand: BrandCompare,
  elephantGroups: GroupsCompare,
}

/** '**bold**' → <strong>. The only inline formatting case study text uses. */
function rich(text) {
  return text
    .split(/(\*\*[^*]+\*\*)/g)
    .map((part, i) =>
      part.startsWith('**') && part.endsWith('**') ? (
        <strong key={i}>{part.slice(2, -2)}</strong>
      ) : (
        <Fragment key={i}>{part}</Fragment>
      ),
    )
}

const KIND_LABEL = { image: 'Image', video: 'Video', interactive: 'Interactive' }

/** A row of phone screens on a tinted band, each with an optional caption underneath. */
function Phones({ screens, label }) {
  return (
    <figure className="cs-phones" data-reveal>
      <div className="cs-phones-row">
        {screens.map((s) => (
          <div key={s.src} className="cs-phone">
            <img src={s.src} alt={s.alt || s.caption || ''} loading="lazy" width="402" height="874" />
            {s.caption && <span className="cs-phone-cap">{s.caption}</span>}
          </div>
        ))}
      </div>
      {label && <figcaption className="cs-phones-label">{label}</figcaption>}
    </figure>
  )
}

/** An image or video once `src` is set; until then a labeled slot showing what goes there. */
function Media({ kind, src, file, label, ratio, wide, screens, widget }) {
  if (kind === 'phones') return <Phones screens={screens} label={label} />
  const Widget = kind === 'interactive' && WIDGETS[widget]
  if (Widget) return <Widget />
  const style = { aspectRatio: String(ratio || 16 / 9) }
  const cls = `cs-media${wide ? ' cs-media-wide' : ''}`
  if (src && kind === 'video') {
    return (
      <figure className={cls} data-reveal>
        <video src={src} style={style} autoPlay muted loop playsInline aria-label={label} />
      </figure>
    )
  }
  if (src) {
    return (
      <figure className={`${cls} cs-media-img`} data-reveal>
        <img src={src} style={style} alt={label} loading="lazy" />
        {!wide && label && <figcaption className="cs-media-caption">{label}</figcaption>}
      </figure>
    )
  }
  return (
    <figure className={`${cls} cs-media-ph`} style={style} data-reveal>
      <figcaption>
        <span className="cs-media-kind">{KIND_LABEL[kind] || 'Media'}</span>
        <span className="cs-media-label">{label}</span>
        {file && <span className="cs-media-file">{file}</span>}
      </figcaption>
    </figure>
  )
}

function Block({ b }) {
  switch (b.type) {
    case 'p':
      return (
        <p className="cs-p" data-reveal>
          {rich(b.text)}
        </p>
      )
    case 'h3':
      return (
        <h3 className="cs-h3" data-reveal>
          {b.text}
        </h3>
      )
    case 'list':
    case 'ol': {
      const Tag = b.type === 'ol' ? 'ol' : 'ul'
      return (
        <Tag className="cs-list" data-reveal>
          {b.items.map((it) => (
            <li key={it}>{rich(it)}</li>
          ))}
        </Tag>
      )
    }
    case 'table':
      return (
        <div className="cs-table-wrap" data-reveal>
          <table className="cs-table">
            <thead>
              <tr>
                {b.head.map((h) => (
                  <th key={h} scope="col">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {b.rows.map((r) => (
                <tr key={r[0]}>
                  {r.map((c, i) => (
                    <td key={i}>{rich(c)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )
    case 'quote':
      return (
        <blockquote className={`cs-quote${b.placeholder ? ' is-ph' : ''}`} data-reveal>
          {rich(b.text)}
        </blockquote>
      )
    case 'hmw':
      return (
        <p className="cs-hmw" data-reveal>
          {b.text}
        </p>
      )
    case 'media':
      return <Media {...b} />
    default:
      return null
  }
}

/** A case study page, rendered from a content object (see content/huddle.js). */
export default function CaseStudy({ study }) {
  return (
    <article className="cs" aria-labelledby="cs-title">
      {/* title, hero, and details share the first screen (styles/case-study.css .cs-intro) */}
      <div className="cs-intro">
        <header className="cs-head">
          <a className="cs-back" href="/work">
            ← All work
          </a>
          <h1 id="cs-title" className="page-title">
            <MaskedTitle text={study.title} mode="load" />
          </h1>
          <p className="cs-summary" data-reveal>
            {study.summary}
          </p>
          {study.link && (
            <a className="cs-link" href={study.link.href} target="_blank" rel="noreferrer">
              {study.link.label} ↗
            </a>
          )}
        </header>

        <Media {...study.hero} wide />

        <dl className="cs-meta" data-reveal>
          {study.meta.map(([k, v]) => (
            <div key={k} className="cs-meta-row">
              <dt>{k}</dt>
              {(Array.isArray(v) ? v : [v]).map((line) => (
                <dd key={line}>{line}</dd>
              ))}
            </div>
          ))}
        </dl>
      </div>

      {study.sections.map((s) => (
        <section key={s.id} className="cs-section" aria-labelledby={`cs-${s.id}`}>
          <h2 id={`cs-${s.id}`} className="cs-h2" data-reveal>
            {s.title}
          </h2>
          {s.blocks.map((b, i) => (
            <Block key={i} b={b} />
          ))}
        </section>
      ))}

      <footer className="cs-end">
        <a className="cs-back" href="/work">
          ← Back to all work
        </a>
      </footer>
    </article>
  )
}
