import { useEffect, useState } from 'react'
import { PROJECTS } from '../content/projects'
import { Film } from './Film'
import LessonIcon from './LessonIcon'

// The parts every case study shares: the opening, the section list, and the link to the next one.
// Everything in between is laid out by hand in each study's own file, so no two pages look alike.
// The rules behind these pages are in ../../../../case-study-prompt.md.

/** Gives the whole page (header and footer too) this project's colors while it's open. */
export function useWorld(name) {
  useEffect(() => {
    document.documentElement.dataset.world = name
    return () => {
      delete document.documentElement.dataset.world
    }
  }, [name])
}

/** Title first, then the video (plays on its own), then the facts in one row. `facts` is [label, lines] pairs. */
export function Opening({ title, video, poster, alt, facts }) {
  return (
    <header className="k-open">
      <a className="k-back" href="/work">
        ← All work
      </a>
      <h1 className="k-h1">{title}</h1>
      <Film src={video} poster={poster} label={alt} />
      <dl className="k-facts">
        {facts.map(([label, lines]) => (
          <div key={label}>
            <dt>{label}</dt>
            {[lines].flat().map((l) => (
              <dd key={l}>{l}</dd>
            ))}
          </div>
        ))}
      </dl>
    </header>
  )
}

/** A section's name in thin capitals, with a line running to the edge. */
export function Label({ children }) {
  return <h2 className="k-label">{children}</h2>
}

/** The question each project set out to answer. */
export function HowMightWe({ children }) {
  return (
    <section className="k-sub k-ask">
      <h3 className="k-h1">How might we {children}?</h3>
    </section>
  )
}

/** What the project taught me: a card each, as [icon, lesson, why]. */
export function Takeaways({ items }) {
  return (
    <ul className="k-learned">
      {items.map(([icon, lesson, why]) => (
        <li key={lesson}>
          <LessonIcon name={icon} />
          <div>
            <h3 className="k-h2">{lesson}</h3>
            <p className="k-p">{why}</p>
          </div>
        </li>
      ))}
    </ul>
  )
}

/** The way back and the section list, down the left side (wide screens only; smaller ones get the
    back link above the title). `items` is [id, label] pairs. */
export function Contents({ items }) {
  const [now, setNow] = useState(items[0][0])
  useEffect(() => {
    const read = () => {
      let cur = items[0][0]
      for (const [id] of items)
        if (document.getElementById(id)?.getBoundingClientRect().top < innerHeight * 0.2) cur = id
      // the last section can be too short to ever reach the top
      if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) cur = items.at(-1)[0]
      setNow(cur)
    }
    read()
    addEventListener('scroll', read, { passive: true })
    addEventListener('resize', read)
    return () => {
      removeEventListener('scroll', read)
      removeEventListener('resize', read)
    }
  }, [items])
  return (
    <div className="k-contents">
      <a className="k-back" href="/work">
        ← All work
      </a>
      <nav aria-label="On this page">
        {items.map(([id, label]) => (
          <a
            key={id}
            href={`#${id}`}
            aria-current={now === id ? 'true' : undefined}
            onClick={(e) => {
              e.preventDefault()
              document.getElementById(id)?.scrollIntoView({
                behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
              })
            }}
          >
            {label}
          </a>
        ))}
      </nav>
    </div>
  )
}

const NEXT_ART = {
  huddle: '/case-studies/huddle/art/hero-wide.webp',
  qwesty: '/case-studies/qwesty/art/hero-wide.webp',
  elephant: '/case-studies/elephant/art/hero-wide.webp',
}

export function Next({ id }) {
  const p = PROJECTS.find((x) => x.id === id)
  return (
    <a className="k-next" href={p.href}>
      <h2 className="k-label">Next project</h2>
      <span className="k-next-text">
        <strong>{p.title}</strong>
        <span>{p.short}</span>
        <span className="k-next-arrow" aria-hidden="true">
          →
        </span>
      </span>
      <img src={NEXT_ART[id]} alt="" loading="lazy" width="1920" height="1080" />
    </a>
  )
}
