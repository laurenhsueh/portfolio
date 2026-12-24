import { useOnScreen } from '../hooks/useOnScreen'
import { useReducedMotion } from '../hooks/useReducedMotion'
import { useEffect, useRef } from 'react'
import '../styles/about.css'

/** A small silent loop that plays while you can see it. The still next to it has the same name. */
function Loop({ src, alt }) {
  const video = useRef(null)
  const seen = useOnScreen(video)
  const reduced = useReducedMotion()
  useEffect(() => {
    if (seen && !reduced) video.current.play().catch(() => {})
    else video.current.pause()
  }, [seen, reduced])
  return (
    <video
      ref={video}
      src={src.replace('.webp', '.mp4')}
      poster={src}
      muted
      loop
      playsInline
      preload="none"
      aria-label={alt}
    />
  )
}

const PokeBall = () => (
  <svg className="ab-ball" viewBox="0 0 24 24" role="img" aria-label="Poké Ball">
    <circle cx="12" cy="12" r="10.5" fill="#fff" />
    <path d="M1.5 12a10.5 10.5 0 0 1 21 0Z" fill="#e3353f" />
    <path d="M1.5 12h21" />
    <circle cx="12" cy="12" r="10.5" fill="none" />
    <circle cx="12" cy="12" r="3.4" fill="#fff" />
  </svg>
)

// The words are Lauren's own. Pictures go three across; `flat` ones are landscape.
const pic = (id, name, alt, more) => ({ src: `/about/${id}.webp`, name, alt, ...more })
const STORY = [
  {
    title: 'It started with traditional art',
    text: [
      'My love for creating started with traditional art. Over the years, I’ve explored all kinds of mediums: painting, watercolor, charcoal, sketching, sculpture, Chinese painting, and character illustration. I loved experimenting with different materials and discovering all the ways I could bring something from my imagination onto paper (or anything else I could get my hands on).',
    ],
    pics: [
      pic('art-class', 'Me in art class', 'Me as a kid in art class, smiling and holding up a peace sign'),
      pic('moon', 'From 2021', 'My painting of a girl asleep on a crescent moon'),
      pic('tree', 'From 2021', 'My painting of a purple tree with glowing lights and stairs in its roots'),
    ],
  },
  {
    text: [
      'Eventually, I wanted to explore beyond the physical canvas. In eighth grade, I taught myself Python and web development, and by high school, I was experimenting with building websites. It opened up an entirely new world of possibilities and problem solving.',
    ],
    pics: [
      pic('cat-website', 'My old personal website', 'A website I made: a cat watching the sun set over the sea', {
        flat: true,
      }),
      pic(
        'among-us',
        'My first web design',
        'A web page with a red Among Us character that asks: Is someone looking suspicious?',
        { flat: true },
      ),
      pic('code', 'The code behind the cat', 'JavaScript I wrote to move the mountains as you scroll', { flat: true }),
    ],
  },
  {
    title: 'Making the things in my head real',
    text: [
      'I’m often struck by random bursts of inspiration. Sometimes it’s a product idea, sometimes an interaction I’ve never seen before, or just a feeling I want to translate into something tangible. When that happens, I have this urge to make it real. Even if it’s completely outside my skillset, I’ll find a way to learn.',
      'These days, I’m especially drawn to emerging technology and the possibilities of digital experiences. I love exploring what’s possible at the intersection of creativity and technology, but more than anything, I want to create work that makes people feel something.',
    ],
    pics: [
      pic('headset', 'Mixed reality', 'Me wearing a mixed reality headset outside'),
      pic('patronus', 'Patronus', 'A hand in front of a glowing miniature forest with a spirit on its screen', {
        clip: true,
      }),
      pic('escape', 'A VR escape room', 'Climbing into a dark room lined with cages full of cats, in virtual reality', {
        clip: true,
      }),
    ],
  },
  {
    title: 'When I’m not designing',
    text: [
      'I do hip-hop and contemporary, and I love the freedom of moving to music and finding my own way to interpret it. Dance and performance art have become another way for me to explore creativity, and I think that sense of expression finds its way into everything I make.',
    ],
    dance: true,
    pics: [
      pic('studio', 'In the studio', 'Me dancing in a studio under purple lights', { clip: true }),
      pic('dnm', 'DNM, choreographed with Emilie Duran', 'Two dancers in a warmly lit dining room', { clip: true }),
      pic(
        'siesta',
        'Siesta Freestyle, choreographed with Emilie Duran',
        'Two dancers in a park by the beach in Santa Monica',
        { clip: true },
      ),
    ],
  },
]

export default function About() {
  return (
    <div className="ab">
      <section className="ab-top" aria-labelledby="about-title">
        <div>
          <h1 id="about-title">Hi, I’m Lauren!</h1>
          <p>
            I’m currently a junior at USC’s Iovine and Young Academy, where I explore the intersection of art,
            technology, and business. I’m also minoring in AI Applications. I’ve always considered myself a dreamer. I’m
            constantly imagining things, coming up with ideas, and wondering what could be. So, this website’s design is
            inspired by dreams and imagination.
          </p>
          <p>
            I love making things. Whether that’s a physical product, a digital experience, or something on a stage, I
            want to catch them&nbsp;all&nbsp;
            <PokeBall />. I’m always curious about what I can create, and if something sparks my interest, I’ll usually
            jump right in and figure it out along the way. I love the challenge of learning something new just as much
            as I love seeing an idea come to life.
          </p>
        </div>
        <img
          className="ab-portrait"
          src="/about/lauren.webp"
          alt="Lauren looking up into the light, against a deep blue wall"
          width="600"
          height="750"
        />
      </section>
      {STORY.map(({ title, text, pics, dance }) => (
        <section key={text[0]} className={`ab-row${title ? '' : ' is-more'}`} data-reveal>
          <div>
            {title && <h2>{title}</h2>}
            {text.map((t) => (
              <p key={t}>{t}</p>
            ))}
          </div>
          <ul className={dance ? 'is-dance' : undefined}>
            {pics.map((p) => (
              <li key={p.src} className={p.flat ? 'is-flat' : undefined}>
                <figure>
                  {p.clip ? <Loop {...p} /> : <img src={p.src} alt={p.alt} loading="lazy" />}
                  {p.name && <figcaption>{p.name}</figcaption>}
                </figure>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
