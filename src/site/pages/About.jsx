import LogoMark from '../LogoMark'
import { useOnScreen } from '../hooks/useOnScreen'
import { useReducedMotion } from '../hooks/useReducedMotion'
import { useEffect, useRef } from 'react'
import '../styles/about.css'

const G = '/garden/'
const C = '/case-studies/'

// STAND-INS, until Lauren sends the real ones: the portrait (`Portrait`), dancing videos (the first two
// under "When I'm not designing"), and a photo of the cat (`Cat`).

const Portrait = () => (
  <div className="ab-portrait" aria-hidden="true">
    <LogoMark size={128} />
  </div>
)

/** A small loop that plays while you can see it. */
function Loop({ clip, src, alt }) {
  const video = useRef(null)
  const seen = useOnScreen(video)
  const reduced = useReducedMotion()
  useEffect(() => {
    if (seen && !reduced) video.current.play().catch(() => {})
    else video.current.pause()
  }, [seen, reduced])
  return <video ref={video} src={clip} poster={src} muted loop playsInline preload="none" aria-label={alt} />
}

const Cat = () => (
  <svg className="ab-cat" viewBox="0 0 300 400" role="img" aria-label="A drawing of a sleeping cat">
    <path d="M62 262c-14-62 32-104 92-104 62 0 96 44 88 98-6 40-42 58-92 58-46 0-80-14-88-52Z" />
    <path d="M70 236c-10-22-14-52-10-74l26 22c10-4 24-4 34 0l26-20c4 22 0 50-10 70-12 18-52 20-66 2Z" />
    <path d="M84 216q7 7 14 0M112 216q7 7 14 0M101 228q4 4 8 0" />
    <path d="M240 266c14 24 2 50-28 54-40 6-92 4-118-12" />
  </svg>
)

const STORY = [
  {
    title: 'It started with art',
    text: 'I’ve made art my whole life. I did a lot of painting and a lot of character art, and that’s where my love for design comes from.',
    pics: [
      { src: `${G}paintings/sunflowers.webp`, alt: 'My painting of sunflowers in a jug by a window' },
      { src: `${G}original-characters/magical-girl.webp`, alt: 'My magical girl character, crouching in a city' },
      { src: `${G}character-art/horns.webp`, alt: 'A character I painted, with horns and wings' },
    ],
  },
  {
    title: 'Then I taught myself to code',
    text: 'In eighth grade I taught myself Python and web development. By high school I was making my own websites and digital experiences, and I’ve loved it ever since.',
    pics: [
      { src: `${G}doors/gnoceipt.webp`, alt: 'Gnoceipt, an app I designed and coded' },
      { src: `${G}elephant.webp`, alt: 'Elephant, a to-do app I designed and built' },
      { src: `${G}butterfly-lab.webp`, alt: 'The glowing 3D butterfly from this website' },
    ],
  },
  {
    title: 'I want to build worlds people can step into',
    text: 'I’m drawn to emerging technology, especially extended reality. I love going to immersive museums, and I always leave wanting to bring my own imagined worlds to life. I want people to feel awe, and a little nostalgia.',
    pics: [
      { src: `${G}robot-game/valley.webp`, alt: 'My concept art of an overgrown valley with waterfalls' },
      { src: `${C}beatmap/now.webp`, alt: 'BeatMap, walking directions in mixed reality' },
      { src: `${C}record-player-lamp/lit-butterflies.webp`, alt: 'My record player lamp, lit up' },
    ],
  },
  {
    title: 'When I’m not designing',
    text: 'I dance in my free time and make posters and videos for Soul Cal, my hip-hop dance club. I also play a lot of Minecraft and Valorant, and I have a cat.',
    pics: [
      {
        clip: `${G}soul-cal/video-promo.mp4`,
        src: `${G}soul-cal/small/video-promo.webp`,
        alt: 'A promo video I made for Soul Cal',
      },
      {
        clip: `${G}soul-cal/video-minecraft.mp4`,
        src: `${G}soul-cal/small/video-minecraft.webp`,
        alt: 'A Soul Cal video I made with the dancers as Minecraft characters',
      },
      { cat: true },
    ],
  },
]

export default function About() {
  return (
    <div className="ab">
      <section className="ab-top" aria-labelledby="about-title">
        <div>
          <h1 id="about-title">I’ve always made my own worlds</h1>
          <p>
            Hi, I’m Lauren. I’m a multidisciplinary designer studying at USC’s Iovine and Young Academy. I love making
            things with technology that feel a little like a dream, and this website is one of them.
          </p>
          <p>
            I dream big because I’m curious about everything around me. When I start a project, I jump right in and
            learn what I need along the way.
          </p>
        </div>
        <Portrait />
      </section>
      {STORY.map(({ title, text, pics }) => (
        <section key={title} className="ab-row" data-reveal>
          <div>
            <h2>{title}</h2>
            <p>{text}</p>
          </div>
          <ul>
            {pics.map((p) => (
              <li key={p.src ?? 'cat'}>
                {p.cat ? <Cat /> : p.clip ? <Loop {...p} /> : <img src={p.src} alt={p.alt} loading="lazy" />}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
