import { Film } from './Film'
import { Contents, HowMightWe, Label, Next, Opening, useWorld, Takeaways } from './Shell'

const IMG = '/case-studies/beatmap/'

const CONTENTS = [
  ['overview', 'Overview'],
  ['problem', 'Problem'],
  ['ideation', 'Ideation'],
  ['prototype', 'Prototype'],
  ['rebuild', 'Rebuild'],
  ['concept', 'Concept'],
  ['reflection', 'Reflection'],
]

const SKETCHES = [
  ['path', 'A path that flows down the hallway', 'A coral path drawn along a hallway floor'],
  ['arrow', 'An arrow that floats ahead of you', 'An orange arrow drawn floating in a hallway'],
  ['spikes', 'A burst for every step', 'Orange spikes drawn around a shoe'],
  ['ring', 'A ring that fills as you get closer', 'A pink ring drawn around two shoes, reading 2 min'],
  ['arc', 'An arc for the time left', 'A green arc drawn in front of two shoes, reading 5 min'],
  ['glow', 'A glow pointing the way', 'A green beam drawn ahead of two shoes, reading 5 min'],
]

export default function BeatMap() {
  useWorld('beatmap')
  return (
    <article className="k">
      <Contents items={CONTENTS} />
      <Opening
        sound
        title="BeatMap: a navigation experience that moves to your music"
        video={`${IMG}art/hover.mp4`}
        poster={`${IMG}art/cover.webp`}
        alt="A concept video: a hand opens to say Take me to Grand Park, then pink lines, butterflies, and lyrics light up the sidewalk ahead"
        facts={[
          ['Timeline', '2026'],
          ['Role', 'XR designer and developer'],
          ['Team', ['Lauren Hsueh (me)', 'Mina Sun', 'Alvin Moy, Matthew Martin, and Sayam Gupta (hackathon)']],
          ['Skills', ['Spatial design', 'Unity', 'Blender', 'Figma']],
        ]}
      />

      <section className="k-sec" id="overview">
        <Label>Overview</Label>
        <h3 className="k-h2">A mixed reality map for Meta Quest 3</h3>
        <p className="k-p">
          Walking directions get you there, but they don’t make the walk any fun. BeatMap puts them on the street in
          front of you and syncs them to your music. I designed and built the first version with four teammates at MIT
          Reality Hack, then rebuilt it with Mina that spring.
        </p>
        <p className="k-p qw-after">
          The hardest part was keeping the path lined up with the real street, because the headset has no GPS. It works
          outside now, with visuals that react to each part of the song. The video above is a concept I made myself in
          Blender to show where I’d take it next.
        </p>
        <div className="k-fig bm-pair">
          <figure>
            <img
              src={`${IMG}now.webp`}
              alt="Recorded from the headset: a pink and white ribbon and a green ball floating along a brick path on USC’s campus"
              width="900"
              height="720"
            />
            <figcaption>What works on the headset</figcaption>
          </figure>
          <figure>
            <img
              src={`${IMG}next.webp`}
              alt="My Blender concept: glowing pink bricks, butterflies, and curb lines along a real sidewalk"
              width="900"
              height="720"
            />
            <figcaption>My Blender concept for what’s next</figcaption>
          </figure>
        </div>
      </section>

      <section className="k-sec" id="problem">
        <Label>Problem</Label>
        <h3 className="k-h2">AR directions are just an arrow</h3>
        <p className="k-p">
          Apps like Google Maps get you there, but there’s nothing fun about the walk. A lot of people already listen to
          music on the way, so we wanted the beat to show them where to go. It could also let people who are deaf or
          hard of hearing see the music.
        </p>
      </section>

      <HowMightWe>
        turn walking directions into visuals that move to the beat for people who listen to music on the way, so that
        the walk is as fun as the song
      </HowMightWe>

      <section className="k-sec" id="ideation">
        <Label>Ideation</Label>
        <h3 className="k-h2">We sketched on photos of where we were standing</h3>
        <p className="k-p">
          Drawing over real floors and hallways helped us see how big things should be and where people would look. We
          tried ways to show the path, react to each step, and tell you how far you have left.
        </p>
        <div className="k-fig ann-type">
          {SKETCHES.map(([id, name, alt]) => (
            <figure key={id}>
              <img src={`${IMG}ideas/${id}.webp`} alt={alt} width="800" height="640" loading="lazy" />
              <figcaption>{name}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section className="k-sec" id="prototype">
        <Label>Prototype</Label>
        <h3 className="k-h2">The controls are on your body, so your hands stay free</h3>
        <p className="k-p">
          The team designed the UI in Figma and built it in Unity. A ring around your feet shows the time left, and your
          music and stats appear when you flip your palm over. You say where you want to go out loud.
        </p>
        <div className="k-fig bm-pair">
          <figure>
            <img
              src={`${IMG}ring-ui.webp`}
              alt="The ring in Unity, with a spot for the minutes left"
              width="880"
              height="520"
              loading="lazy"
            />
            <figcaption>At your feet</figcaption>
          </figure>
          <figure>
            <img
              src={`${IMG}hand-ui.webp`}
              alt="The hand menu in Unity, with distance, time, elevation, and music controls"
              width="880"
              height="520"
              loading="lazy"
            />
            <figcaption>On your hand</figcaption>
          </figure>
        </div>
      </section>

      <section className="k-sub">
        <h3 className="k-h2">We had to test it outside, in the snow</h3>
        <p className="k-p">
          The Quest doesn’t have GPS, so we built a phone app that sends it your location. The only way to know if the
          path lined up with the street was to go walk it, and it felt like -10°F.
        </p>
        <div className="k-fig bm-pair">
          <img
            src={`${IMG}snow.webp`}
            alt="Someone on the team wearing the headset outside while it snows"
            width="900"
            height="1100"
            loading="lazy"
          />
          <img
            src={`${IMG}debug.webp`}
            alt="Two of us on a snowy sidewalk, looking at a laptop with the headset in hand"
            width="900"
            height="1100"
            loading="lazy"
          />
        </div>
      </section>

      <section className="k-sec" id="rebuild">
        <Label>Rebuild</Label>
        <h3 className="k-h2">Mina and I rebuilt it so the music drives what you see</h3>
        <p className="k-p">
          We split a song into parts like drums, bass, and vocals, and gave each one its own shape and movement. The
          loudest parts show up as you walk. This is recorded from the headset on USC’s campus.
        </p>
        <div className="bm-film">
          <Film
            src={`${IMG}headset.mp4`}
            poster={`${IMG}headset.webp`}
            label="Footage from the headset: colorful trails and shapes move along the route next to live directions"
          />
        </div>
      </section>

      <section className="k-sub">
        <h3 className="k-h2">Two things we changed to make it work</h3>
        <dl className="bm-fixes">
          <div>
            <dt>The path kept drifting</dt>
            <dd>
              GPS, the phone’s compass, and the headset never quite agreed. We tied everything to one real-world point
              and had the app correct itself as you walk.
            </dd>
          </div>
          <div>
            <dt>The trails were too heavy for the headset</dt>
            <dd>
              Our first trails used shaders the Quest couldn’t keep up with. We switched to particle strips, which run
              smoothly and still react to the music.
            </dd>
          </div>
        </dl>
      </section>

      <section className="k-sec" id="concept">
        <Label>Concept</Label>
        <h3 className="k-h2">What it could look like next</h3>
        <p className="k-p">
          The prototype works, but the text is hard to read and the shapes don’t feel like they belong on the street. I
          made this concept myself in Blender. Directions shrink to one short line, and the visuals follow the real
          sidewalk, walls, and signs. I drew it over a frame of the street first.
        </p>
        <div className="k-fig bm-pair is-one">
          <figure>
            <img
              src={`${IMG}ideas/street.webp`}
              alt="My sketch over a photo of a sidewalk: pink ribbons, stars, music notes, and lyrics around an arrow, with a note that says turn right in 10 feet"
              width="1600"
              height="900"
              loading="lazy"
            />
            <figcaption>My sketch of the street</figcaption>
          </figure>
        </div>
        <div className="bm-film">
          <Film
            sound
            src={`${IMG}walk.mp4`}
            poster={`${IMG}walk.webp`}
            label="The concept: pink bricks light up along a wall, the curb glows, and butterflies and lyrics float over the sidewalk"
          />
        </div>
      </section>

      <section className="k-sub">
        <h3 className="k-h2">How I made the video</h3>
        <p className="k-p">
          I filmed the walk, then tracked the camera in Blender so 3D objects would stay put on the real street. The
          wall, poles, and railing have simple stand-ins, so the visuals can wrap around them or pass behind them.
        </p>
        <img
          className="k-wide"
          src={`${IMG}viewport.webp`}
          alt="The Blender scene from the side: the filmed street in the background, with the camera, glowing bricks, curb lines, rings, butterflies, and lyrics placed in 3D"
          width="1920"
          height="1092"
          loading="lazy"
        />
      </section>

      <section className="k-sec" id="reflection">
        <Label>Reflection</Label>
        <Takeaways
          items={[
            [
              'Keep going when something breaks',
              'Spotify closed its sign-ups, the headset had no GPS, and the path kept drifting. We found a way around each one, and we ended up with something that works outside.',
            ],
            [
              'Design for what the headset can handle',
              'Effects that looked great on a laptop wouldn’t run on the Quest. Next time I’d test on the headset before I get attached to a visual.',
            ],
            [
              'Show people where to start and stop',
              'I’d add onboarding with a clear start and end, so people know what to do first and when they’ve arrived.',
            ],
          ]}
        />
      </section>

      <Next id="record-player-lamp" />
    </article>
  )
}
