import { lazy, Suspense } from 'react'
import { Contents, HowMightWe, Label, Next, Opening, useWorld, Takeaways } from './Shell'

const LampModel = lazy(() => import('./LampModel'))
const IMG = '/case-studies/record-player-lamp/'

const CONTENTS = [
  ['overview', 'Overview'],
  ['ideation', 'Ideation'],
  ['records', 'Records'],
  ['model', 'Model'],
  ['build', 'Build'],
  ['reflection', 'Reflection'],
]

const ART = [
  [
    'butterflies',
    '#c814d8',
    'Butterflies',
    'Butterflies and ribbons, with the line: how will you find wonderland if you are afraid to fall',
    'How will you find wonderland if you are afraid to fall?',
  ],
  [
    'fish',
    '#0a9f80',
    'Fish',
    'Two fish and a pond, with the line: flow, the river never argues with the stone, it simply keeps moving',
    'Flow. The river never argues with the stone, it simply keeps moving.',
  ],
  [
    'sun',
    '#d98a00',
    'Sun',
    'A sun with swirls and stars, with the line: turn to the sun and the shadows will fall behind you',
    'Turn to the sun, and the shadows will fall behind you.',
  ],
  [
    'flowers',
    '#e2387e',
    'Flowers',
    'Flowers and falling petals, with the line: give your soul time to rest, and it will bloom again',
    'Give your soul time to rest, and it will bloom again.',
  ],
]

const LIT = [
  ['fish', 'The lamp glowing teal'],
  ['butterflies', 'The lamp glowing purple'],
  ['sun', 'The lamp glowing yellow'],
  ['flowers', 'The lamp glowing pink'],
]

const CUTS = [
  [
    'front',
    'Front panel and record slots',
    'Laser-cut lines for the front panel, with a round opening, three button holes, and four slots',
  ],
  ['side', 'Side panel and corners', 'Laser-cut lines for a side panel with speaker slots, plus four corner braces'],
  ['platter', 'Shelf and platter', 'Laser-cut lines for a shelf and the round platter that spins'],
]

export default function RecordPlayerLamp() {
  useWorld('record-player-lamp')
  return (
    <article className="k">
      <Contents items={CONTENTS} />
      <Opening
        title="Record Player Lamp: a turntable-inspired light that changes color with every record"
        video={`${IMG}art/hover.mp4`}
        poster={`${IMG}art/still.webp`}
        alt="The finished lamp in a dark room. Hands swap its records, and the light turns from white to teal, yellow, and pink"
        facts={[
          ['Timeline', 'December 2026'],
          ['Role', 'Designer and maker'],
          ['Team', 'Lauren Hsueh (me)'],
          ['Skills', ['Product design', 'Illustration', 'Fusion', 'Laser cutting', '3D printing']],
        ]}
      />

      <section className="k-sec" id="overview">
        <Label>Overview</Label>
        <h3 className="k-h2">A lamp that works like a record player</h3>
        <p className="k-p">
          I love lights that can change color, but pressing a button to do it is boring. I designed and built this lamp
          for young, artistic people who like quirky lights. You switch the record to change the color, and each one has
          my own drawing on it.
        </p>
        <p className="k-p qw-after">
          The hardest part was the acrylic. It’s difficult to glue, and every piece has to fit once it’s cut. In the end
          I got a working lamp that spins and lights up like a record player.
        </p>
        <div className="lamp-lit">
          {LIT.map(([id, alt]) => (
            <img key={id} src={`${IMG}lit-${id}.webp`} alt={alt} width="582" height="582" />
          ))}
        </div>
      </section>

      <HowMightWe>
        make changing the color of a light more hands-on for young, artistic people, so that it’s as fun as putting on a
        record
      </HowMightWe>

      <section className="k-sec" id="ideation">
        <Label>Ideation</Label>
        <h3 className="k-h2">I wanted it to feel moody, elegant, and a little out of this world</h3>
        <p className="k-p">
          I started with lanterns and flowers, then moved to different types of turntables. I knew I wanted to use
          acrylic, and I can’t really bend it, so I kept the shape square.
        </p>
        <img
          className="k-wide"
          src={`${IMG}sketches.webp`}
          alt="My sketches: five glowing box lamps, a flower lamp, and four turntables"
          width="996"
          height="490"
          loading="lazy"
        />
      </section>

      <section className="k-sub">
        <h3 className="k-h2">Standing it up points the light at you</h3>
        <p className="k-p">
          I used AI renders to compare a flat turntable with a vertical one. A flat one sends the light up to the
          ceiling, and it looks like any other turntable. The vertical one is more unique, and it glows toward you.
        </p>
        <figure>
          <img
            className="k-wide"
            src={`${IMG}concept.webp`}
            alt="My drawing of the vertical lamp: a glowing record and tonearm on top, with six colored records stored below"
            width="1720"
            height="1246"
            loading="lazy"
          />
          <figcaption>My drawing of the vertical version</figcaption>
        </figure>
        <figure>
          <img
            className="k-wide"
            src={`${IMG}ai-renders.webp`}
            alt="Nine AI renders: flat and upright versions of the lamp, in clear acrylic and in stone"
            width="1213"
            height="613"
            loading="lazy"
          />
          <figcaption>AI renders of both versions</figcaption>
        </figure>
      </section>

      <section className="k-sec" id="records">
        <Label>Records</Label>
        <h3 className="k-h2">I drew every record by hand</h3>
        <p className="k-p">
          Each record has its own drawing and a motivational quote to go with it. The laser etches both into the
          acrylic, so they catch the light as it spins.
        </p>
        <div className="k-fig lamp-art">
          {ART.map(([id, color, name, alt, quote]) => (
            <figure key={id}>
              <span className="lamp-disc" style={{ '--disc': color }}>
                <img src={`${IMG}records/${id}.webp`} alt={alt} width="1024" height="1024" loading="lazy" />
              </span>
              <figcaption>
                <strong>{name}</strong>“{quote}”
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section className="k-sec" id="model">
        <Label>Model</Label>
        <div className="lamp-side">
          <div>
            <h3 className="k-h2">The whole lamp is modeled in Fusion</h3>
            <p className="k-p">
              Everything had to fit in one box: the motor, the light, the speakers, the wiring, and a slot for each
              record. I designed it and worked out the measurements, and used Claude to help build the model in Fusion.
            </p>
            <p className="k-p qw-after">Drag the lamp to turn it around, and pick a record to change the light.</p>
          </div>
          <Suspense fallback={<div className="lamp-model lamp-wait" />}>
            <LampModel />
          </Suspense>
        </div>
      </section>

      <section className="k-sec" id="build">
        <Label>Build</Label>
        <h3 className="k-h2">Then I laid the parts flat to laser cut them</h3>
        <p className="k-p">
          I took the parts from Fusion into Illustrator and arranged them on acrylic sheets. The front is clear so you
          can see inside, and the sides are frosted to soften the light. The parts that hold the light and motor are 3D
          printed.
        </p>
        <div className="k-fig ann-type is-square">
          {CUTS.map(([id, name, alt]) => (
            <figure key={id}>
              <img src={`${IMG}cut-${id}.webp`} alt={alt} width="1200" height="900" loading="lazy" />
              <figcaption>{name}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section className="k-sub lamp-side">
        <div>
          <h3 className="k-h2">Everything inside had to connect</h3>
          <p className="k-p">
            This is the back of the lamp while I was putting it together. The light, motor, and speakers are all wired
            up behind the record.
          </p>
        </div>
        <img
          src={`${IMG}wiring.webp`}
          alt="The back of the lamp, open: wires run from the round light to the motor, two speakers, and a volume knob"
          width="768"
          height="1024"
          loading="lazy"
        />
      </section>

      <section className="k-sub">
        <h3 className="k-h2">The finished lamp</h3>
        <p className="k-p">
          Magnets hold the record in place, so you can pull one off and put on another. The rest are stored right
          underneath.
        </p>
        <img
          className="k-wide"
          src={`${IMG}finished.webp`}
          alt="The finished lamp glowing magenta, with an etched butterfly record, a tonearm, and records stored below"
          width="1600"
          height="1600"
          loading="lazy"
        />
      </section>

      <section className="k-sec" id="reflection">
        <Label>Reflection</Label>
        <Takeaways
          items={[
            [
              'Plan more time for acrylic',
              'Acrylic solvent is really difficult to work with, and the right-angle clamps I tried didn’t make it easier. Next time I’d plan further ahead and find better clamps.',
            ],
            [
              'Place every screw and joint before cutting',
              'Once a piece is cut, you don’t want to still be figuring out how it all goes together. I’d work out where every screw and joint goes first.',
            ],
            [
              'Check how each part turns on',
              'The light I bought has its own switch, and it’s off by default. That means pressing two buttons to turn the lamp on, so I’d check for that before planning the circuit.',
            ],
            [
              'Let the tonearm turn it on',
              'I’d love for the arm to be the switch. Swing it away to turn the light off, and bring it back over the record to turn it on.',
            ],
          ]}
        />
      </section>

      <Next id="elephant" />
    </article>
  )
}
