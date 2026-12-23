import { useEffect, useRef, useState } from 'react'
import { useOnScreen } from '../hooks/useOnScreen'
import { prefersReducedMotion } from '../hooks/useReducedMotion'
import { Controls } from './Film'

const FIRST = 700 // the opening screen's time on the first run, so it moves as soon as it's seen
const pct = (n, of) => `${(n / of) * 100}%`

/**
 * One feature, acted out on a phone (or a web page): a finger taps through real screens, on a loop.
 *
 * `steps` run in order. Each has:
 *   screen  file in `base`
 *   ms      how long it stays
 *   hold    how long the opening screen stays the first time, when it needs reading
 *   tap     [x, y] the finger presses at the end, in the pixels of `size`
 *   scroll  [distance, page height], for screens taller than the phone
 *   nav     bottom bar to lay over a tall screen
 *   push    slides in from the right (opening something); otherwise it fades (switching tabs)
 * `onStep` tells the page which step is showing. Only plays on screen, and starts paused for
 * visitors who prefer reduced motion.
 */
export default function PhoneClip({
  steps,
  label,
  onStep,
  base = '/case-studies/huddle/walk/',
  size: [W, H] = [402, 874],
  page = false, // a web page instead of a phone
}) {
  const root = useRef(null)
  const [i, setI] = useState(0)
  const [last, setLast] = useState(null)
  const [pressing, setPressing] = useState(false)
  const [take, setTake] = useState(0) // goes up on replay, which restarts the first step's timer
  const [wanted, setWanted] = useState(() => !prefersReducedMotion())
  const onScreen = useOnScreen(root, 0.15)
  const run = wanted && onScreen

  useEffect(() => {
    if (!run) return
    const ms = last === null ? steps[i].hold || Math.min(FIRST, steps[i].ms) : steps[i].ms
    const press = steps[i].tap && setTimeout(() => setPressing(true), ms - 260)
    const next = setTimeout(() => {
      setPressing(false)
      setLast(i)
      setI((i + 1) % steps.length)
    }, ms)
    return () => {
      clearTimeout(press)
      clearTimeout(next)
    }
  }, [run, i, last, steps, take])
  useEffect(() => onStep?.(i), [i, onStep])

  const replay = () => {
    setPressing(false)
    setLast(null)
    setI(0)
    setTake((t) => t + 1)
    setWanted(true)
  }

  const s = steps[i]
  // the finger travels to the next thing it will press while the screen is still being read
  const tap = s.tap
  return (
    <div className="clip" ref={root}>
      <div
        className={page ? 'clip-phone clip-page' : 'clip-phone'}
        style={{ aspectRatio: `${W} / ${H}` }}
        role="img"
        aria-label={label}
      >
        {steps.map((st, n) => {
          const same = last !== null && steps[last].screen === s.screen
          const state = n === i ? ' is-on' : n === last ? ' is-last' : ''
          const enter = n === i && last !== null && !same ? (st.push ? ' is-push' : ' is-fade') : ''
          const [by, tall] = st.scroll || [0, H]
          return (
            <div key={n} className={`clip-screen${state}${enter}`}>
              <img
                src={`${base}${st.screen}.webp`}
                alt=""
                loading="lazy"
                style={{
                  transform: `translateY(-${(by / tall) * 100}%)`,
                  '--from': `-${((st.from || 0) / tall) * 100}%`,
                }}
                className={st.scroll && n === i && last !== null ? 'is-scrolling' : undefined}
              />
              {st.nav && <img className="clip-nav" src={`${base}${st.nav}.webp`} alt="" loading="lazy" />}
            </div>
          )
        })}
        <span
          className={`clip-finger${tap && run ? ' is-on' : ''}${pressing ? ' is-down' : ''}`}
          style={tap ? { left: pct(tap[0], W), top: pct(tap[1], H) } : undefined}
        />
      </div>
      <Controls playing={wanted} onToggle={() => setWanted((w) => !w)} onReplay={replay} what="walkthrough" />
    </div>
  )
}
