// Splash, intro, sign up / log in, and "What should we call you?"
// The onboarding screens share one illustration that stays put while the screens change under
// it: the elephant with a fork (intro), blown apart (sign up, log in), back together (name).
import { useEffect, useState } from 'react'
import { Icon, Svg, assets as A } from '../art/Art'
import { Button, Footer, useApp } from '../ui'

export function Splash({ onDone }) {
  useEffect(() => {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    const t = setTimeout(onDone, reduce ? 600 : 2300)
    return () => clearTimeout(t)
  }, [onDone])
  return (
    <div className="el-screen el-splash" onClick={onDone}>
      <div className="el-splash-mark">
        <Svg art={A.logo} className="el-roll" label="Elephant" />
        <div className="el-wordmark">elephant</div>
      </div>
    </div>
  )
}

/* ── the shared illustration ───────────────────────────────────────────────
   Each piece is drawn once (the "together" pose from Figma) and moved into the other poses with
   a transform fitted to the Figma frames, so it can glide between them. Units are px inside a
   342-wide art box. matrix(a, b, -b, a, e, f) = scale + rotate + move. */
const PIECES = {
  Legs: {
    fill: '#6C7B58',
    d: 'M130.2 55.902C155.329 55.902 175.7 76.0268 175.7 100.852V106.902H145.95V98.0418C145.95 89.5679 138.996 82.6984 130.419 82.6984C121.841 82.6984 114.887 89.5679 114.887 98.0418V106.902H84.7V100.851C84.7002 76.0264 105.071 55.9022 130.2 55.902Z',
    intro: [1.54156, 0, 39.293, 103.042],
    explode: [1, 0, 102.299, 67.945],
  },
  Leg: {
    fill: '#B48954',
    d: 'M57.596 0H85.4784V106.883V106.883C70.0794 106.883 57.596 94.3992 57.596 79.0001V0Z',
    intro: [1.54371, 0.00007, 40.079, 103.002],
    explode: [0.99026, -0.13917, 77.963, 32.896],
  },
  Back: {
    fill: '#5B4D45',
    d: 'M85.547 0H118.076C149.388 0 174.771 25.3829 174.771 56.6942V56.6942H142.241C110.93 56.6942 85.547 31.3114 85.547 0V0Z',
    intro: [1.54857, 0.00022, 39.458, 103.061],
    explode: [0.99452, 0.10453, 121.187, 33.462],
  },
  Head: {
    fill: '#852727',
    d: 'M57.6236 59.2828H53.2899C42.0193 59.2831 32.5438 66.8484 29.8173 77.1017H42.026V106.883C18.4809 104.895 8.70219e-05 85.452 0 61.7597V45.2904C0 20.2772 20.5987 0 46.0085 0H57.6236V59.2828ZM30.3279 29.4283C26.978 29.4283 24.2623 32.1016 24.2623 35.3992C24.2623 38.6968 26.978 41.3701 30.3279 41.3701C33.6778 41.3701 36.3934 38.6969 36.3934 35.3992C36.3934 32.1016 33.6778 29.4283 30.3279 29.4283Z',
    intro: [1.47288, -0.47823, 10.75, 93.262],
    explode: [0.98481, 0.17365, 64.559, 51.418],
  },
}
const TOGETHER = [1, 0, 83.34, 67.82]
const matrix = ([a, b, e, f]) => `matrix(${a}, ${b}, ${-b}, ${a}, ${e}, ${f})`

const DISH =
  'M6.82132 0H280.821C286.821 0 289.821 5 285.821 10C258.821 30 218.821 34 193.821 34H93.8213C68.8213 34 28.8213 30 1.82132 10C-2.17868 5 0.821321 0 6.82132 0Z'
const FOOT = 'M0 0H110V5A5 5 0 0 1 105 10H5A5 5 0 0 1 0 5Z'
// the plate is a little smaller on the 240px-tall screens
const PLATE = {
  big: { dish: [1, 0, 30, 268], foot: [1, 0, 120, 302] },
  small: { dish: [0.90125, 0, 41.94, 175.39], foot: [0.90125, 0, 123.06, 206.03] },
}
// the fork's centre; it flies off the top right once the elephant is in pieces
const FORK = { on: [130.1, 21.14], off: [360.1, -238.86] }

export const POSE = { intro: 'intro', account: 'explode', login: 'explode', name: 'together' }

export function OnboardingStage({ pose, onBack }) {
  const big = pose === 'intro'
  const plate = PLATE[big ? 'big' : 'small']
  const [fx, fy] = FORK[big ? 'on' : 'off']
  return (
    <div className={`el-stage ${big ? 'is-big' : ''}`} aria-hidden={!onBack}>
      <svg className="el-stage-art" viewBox="0 0 342 340" aria-hidden focusable="false">
        <path
          className="el-stage-piece"
          d={A.fork.body.match(/d="([^"]+)"/)[1]}
          fill="#fff"
          style={{ transform: `translate(${fx}px, ${fy}px) rotate(-149.99deg) translate(-18.587px, -80.985px)` }}
        />
        {Object.entries(PIECES).map(([name, p], i) => (
          <path
            key={name}
            className="el-stage-piece"
            d={p.d}
            fill={p.fill}
            fillRule="evenodd"
            style={{ transform: matrix(pose === 'together' ? TOGETHER : p[pose]), transitionDelay: `${i * 45}ms` }}
          />
        ))}
        <path className="el-stage-piece" d={DISH} fill="#fff" style={{ transform: matrix(plate.dish) }} />
        <path className="el-stage-piece" d={FOOT} fill="#fff" style={{ transform: matrix(plate.foot) }} />
      </svg>
      {onBack && (
        <button type="button" className="el-iconbtn el-stage-back" aria-label="Back" onClick={onBack}>
          <Svg art={Icon.back} className="el-icon24" />
        </button>
      )}
    </div>
  )
}

/* ── screens: each one is the content under the shared illustration ─────── */

// Three explainer slides (copy from the original "Final Mockup" page): the elephant, the
// bites, the groups. The illustration above goes fork → apart → together with them.
export const SLIDES = [
  { pose: 'intro', title: 'Big tasks can feel overwhelming.', text: 'We call them elephants.' },
  { pose: 'explode', title: 'Break them into smaller bites.', text: 'Complete one bite at a time.' },
  { pose: 'together', title: 'Join study groups.', text: 'Compete with friends. Stay motivated.' },
]

export function Intro({ params }) {
  const { nav } = useApp()
  const i = params.slide || 0
  const last = i === SLIDES.length - 1
  return (
    <>
      <div className="el-stack16">
        <h1 className="el-display">{SLIDES[i].title}</h1>
        <p className="el-body el-secondary">{SLIDES[i].text}</p>
      </div>
      <Footer>
        <div className="el-slidedots" aria-label={`Step ${i + 1} of ${SLIDES.length}`}>
          {SLIDES.map((_, k) => (
            <span key={k} className={k === i ? 'is-on' : ''} />
          ))}
        </div>
        {last ? (
          <>
            <Button onClick={() => nav.push('account')}>Sign up</Button>
            <Button kind="secondary" onClick={() => nav.push('login')}>
              Log in
            </Button>
          </>
        ) : (
          <Button onClick={() => nav.push('intro', { slide: i + 1 })}>Next</Button>
        )}
      </Footer>
    </>
  )
}

/** Apple / Google / email all lead to choosing a name; nothing is created */
export function Account({ login = false }) {
  const { nav } = useApp()
  const go = () => nav.push('name')
  return (
    <>
      <div className="el-stack16">
        <h1 className="el-display">{login ? 'Welcome back.' : 'Let’s set up your account.'}</h1>
        <p className="el-body el-secondary">
          {login ? 'Pick up where you left off.' : 'Keep your big tasks synced on every device.'}
        </p>
      </div>
      <Footer>
        <Button onClick={go}>Continue with Apple</Button>
        <Button kind="secondary" onClick={go}>
          Continue with Google
        </Button>
        <Button kind="secondary" onClick={go}>
          Continue with email
        </Button>
        {login ? (
          <button type="button" className="el-body2 el-secondary el-center" onClick={() => nav.replace('account')}>
            New here? Sign up
          </button>
        ) : (
          <p className="el-caption el-secondary el-center">
            This is a demo. No account is created, and it starts over when you leave.
          </p>
        )}
      </Footer>
    </>
  )
}

export function ChooseName() {
  const { dispatch, nav } = useApp()
  const [name, setName] = useState('')
  const [username, setUsername] = useState('')
  const submit = (e) => {
    e.preventDefault()
    if (!name.trim()) return
    dispatch({ type: 'signUp', name: name.trim(), username: username.trim() })
    nav.reset('home')
  }
  return (
    <form className="el-contents" onSubmit={submit}>
      <div className="el-stack16">
        <h1 className="el-display">What should we call you?</h1>
        <p className="el-body el-secondary">This is how your study groups will see you.</p>
        <input
          className="el-input"
          placeholder="Display name"
          aria-label="Display name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={40}
          autoFocus
        />
        <input
          className="el-input"
          placeholder="@username"
          aria-label="Username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          maxLength={30}
        />
      </div>
      <Footer>
        <Button type="submit" disabled={!name.trim()}>
          Continue
        </Button>
      </Footer>
    </form>
  )
}
