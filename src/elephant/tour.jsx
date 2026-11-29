// A spotlight tip: a lit cut-out around the one thing to use, a ring pulsing out from it, and a
// short tip beside it. Only the lit thing (and the tip) can be tapped.
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useApp } from './ui'

/** where `selector` sits inside the phone, kept up to date every frame (cards move, sheets slide) */
export function useRect(selector) {
  const { root } = useApp()
  const [rect, setRect] = useState(null)
  useEffect(() => {
    let raf
    let prev = ''
    const tick = () => {
      raf = requestAnimationFrame(tick)
      const r = root.current
      const el = r?.querySelector(selector)
      if (!el) {
        if (prev) {
          prev = ''
          setRect(null)
        }
        return
      }
      const a = el.getBoundingClientRect()
      const b = r.getBoundingClientRect()
      const s = r.clientWidth ? b.width / r.clientWidth : 1 // the phone can be scaled down to fit
      const next = { x: (a.left - b.left) / s, y: (a.top - b.top) / s, w: a.width / s, h: a.height / s }
      const key = Object.values(next)
        .map((v) => v.toFixed(1))
        .join()
      if (key !== prev) {
        prev = key
        setRect(next)
      }
    }
    tick()
    return () => cancelAnimationFrame(raf)
  }, [root, selector])
  return rect
}

// The spotlight tips, in the order a new person meets them. Each shows once.
const STEPS = {
  name: {
    target: '[data-tip="name"]',
    title: 'Name your big task',
    text: 'Something that feels too big to start.',
  },
  details: {
    target: '[data-tip="details"]',
    title: 'Talk it through or add a file',
    text: 'It’s faster, and you get better steps.',
    ack: true,
  },
  'first-step': {
    target: '[data-tip="first-step"]',
    title: 'Start here',
    text: 'Tap the circle when it’s done.',
    round: 999,
  },
  claim: {
    target: '[data-tip="claim"]',
    title: 'Take a step',
    text: 'Tap “I’ll take it.” Everyone’s done steps fill the bar.',
  },
  pin: {
    target: '[data-tip="pin"]',
    title: 'Keep it at the top',
    text: 'Press and hold it, then tap Pin.',
    hold: true,
  },
  remove: {
    target: '[data-tip="remove"]',
    title: 'All done!',
    text: 'Press and hold it, then tap Remove to clear it.',
    hold: true,
  },
}

const near = (a, b) =>
  // a few px of wiggle (a pressed card nudging) shouldn't drop the spotlight
  Math.abs(a.x - b.x) < 8 && Math.abs(a.y - b.y) < 8 && Math.abs(a.w - b.w) < 8 && Math.abs(a.h - b.h) < 8

export function Tour({ hidden, hideTip = false, onOutside }) {
  const { state, root, dispatch } = useApp()
  const close = () => dispatch({ type: 'tour', step: null })
  const step = STEPS[state.tour]
  const rect = useRect(step?.target || '[data-none]')

  // The dim layer stays put for the whole tour. The spotlight only appears once its target has
  // stopped moving (a sheet sliding up, a card changing rows), then fades in; it never slides
  // or resizes across the screen.
  const [settled, setSettled] = useState(null)
  useEffect(() => {
    if (!rect) return
    let t
    const attempt = () => {
      // a sheet still sliding in or out means the target will keep moving
      const sliding = root.current
        ?.getAnimations?.({ subtree: true })
        .some((a) => a.playState === 'running' && /^el-(up|down)$/.test(a.animationName))
      if (sliding) t = setTimeout(attempt, 80)
      else setSettled({ rect, step: state.tour })
    }
    t = setTimeout(attempt, 120)
    return () => clearTimeout(t)
  }, [rect, state.tour, root])
  const hole = settled && rect && settled.step === state.tour && near(settled.rect, rect) ? settled.rect : null

  // keyboard users get the same lock as taps: focus stays on the highlighted thing, the tip,
  // or the hold menu
  const active = Boolean(step) && !hidden
  useEffect(() => {
    const r = root.current
    if (!active || !r) return
    const onFocus = (e) => {
      const target = r.querySelector(step.target)
      const allowed = target?.contains(e.target) || e.target.closest?.('.el-tip, .el-hold, .el-tour')
      if (allowed) return
      const focusable = target?.matches('button, [tabindex]') ? target : target?.querySelector('button, [tabindex]')
      ;(focusable || r.querySelector('.el-tip button'))?.focus()
    }
    r.addEventListener('focusin', onFocus)
    return () => r.removeEventListener('focusin', onFocus)
  }, [active, step, root])

  if (!step || hidden || !root.current) return null
  const H = root.current.clientHeight
  const below = hole ? hole.y + hole.h + 150 < H : true
  const round = step?.round || 16
  const key = hole && `${state.tour}-${Math.round(hole.x)}-${Math.round(hole.y)}`
  return createPortal(
    <div className="el-tour" aria-live="polite">
      <svg className="el-tour-dim" width="100%" height="100%" aria-hidden focusable="false">
        <defs>
          <mask id="el-tour-mask">
            <rect width="100%" height="100%" fill="#fff" />
            {hole && (
              <rect
                key={key}
                className="el-tour-hole"
                x={hole.x - 3}
                y={hole.y - 3}
                width={hole.w + 6}
                height={hole.h + 6}
                rx={Math.min(round, (hole.h + 6) / 2)}
                fill="#000"
              />
            )}
          </mask>
        </defs>
        <rect width="100%" height="100%" fill="rgba(66, 55, 48, 0.45)" mask="url(#el-tour-mask)" />
        {hole && (
          <rect
            key={`ring-${key}`}
            className="el-tour-hole"
            x={hole.x - 3}
            y={hole.y - 3}
            width={hole.w + 6}
            height={hole.h + 6}
            rx={Math.min(round, (hole.h + 6) / 2)}
            fill="none"
            stroke="#fff"
            strokeWidth="3"
          />
        )}
        {hole && !hideTip && (
          // a ring keeps pulsing out from the thing to use
          <rect
            key={`pulse-${key}`}
            className="el-tour-pulse"
            x={hole.x - 3}
            y={hole.y - 3}
            width={hole.w + 6}
            height={hole.h + 6}
            rx={Math.min(round, (hole.h + 6) / 2)}
            fill="none"
            stroke="#fff"
            strokeWidth="3"
          />
        )}
      </svg>
      <Blockers hole={hole} W={root.current.clientWidth} H={H} onOutside={onOutside} />
      {hole && (
        <div
          key={`tip-${key}`}
          className={`el-tip ${below ? 'is-below' : 'is-above'} ${hideTip ? 'is-hidden' : ''}`}
          aria-hidden={hideTip}
          style={{
            top: below ? hole.y + hole.h + 14 : hole.y - 14,
            '--arrow-x': `${Math.min(Math.max(hole.x + hole.w / 2 - 20, 24), 320)}px`,
          }}
          role="dialog"
          aria-label={step.title}
        >
          <p className="el-tip-title">{step.title}</p>
          <p className="el-body2">{step.text}</p>
          {step.ack && (
            <div className="el-tip-foot">
              <span />
              <button type="button" className="el-textbtn" onClick={close}>
                Got it
              </button>
            </div>
          )}
        </div>
      )}
    </div>,
    root.current,
  )
}

/**
 * Invisible panels around the spotlight, so during the tour only the highlighted thing (and the
 * tip) can be tapped. Before the spotlight settles, the whole screen is blocked.
 */
function Blockers({ hole, W, H, onOutside }) {
  const tap = (e) => {
    e.stopPropagation()
    onOutside?.()
  }
  const box = (k, style) => (
    <div key={k} className="el-tour-block" style={style} onPointerDown={(e) => e.stopPropagation()} onClick={tap} />
  )
  if (!hole) return box('all', { left: 0, top: 0, width: W, height: H })
  const x0 = Math.max(0, hole.x - 3)
  const y0 = Math.max(0, hole.y - 3)
  const x1 = Math.min(W, hole.x + hole.w + 3)
  const y1 = Math.min(H, hole.y + hole.h + 3)
  return [
    box('t', { left: 0, top: 0, width: W, height: y0 }),
    box('b', { left: 0, top: y1, width: W, height: Math.max(0, H - y1) }),
    box('l', { left: 0, top: y0, width: x0, height: y1 - y0 }),
    box('r', { left: x1, top: y0, width: Math.max(0, W - x1), height: y1 - y0 }),
  ]
}
