import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { prefersReducedMotion } from './useReducedMotion'

const KEY = 'lh-theme'

function initialTheme() {
  try {
    const saved = localStorage.getItem(KEY)
    if (saved === 'light' || saved === 'dark') return saved
  } catch {
    /* storage blocked (private mode): fall back to the OS setting */
  }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

/**
 * Light / dark theme: OS preference on first visit, the user's choice once they toggle.
 * Toggling radiates the new theme out from the button that was pressed: a soft-edged circle that
 * glows out from the toggle until it covers the page (View Transitions, where the browser has them), so colours,
 * glows and the butterflies all change in one sweep instead of on their own timings. Called
 * without a click (no button to radiate from) it dissolves instead. Elsewhere, or with reduced
 * motion, it switches directly.
 */

// where the circle starts: the centre of the clicked control
function originOf(e) {
  const el = e?.currentTarget
  if (!el?.getBoundingClientRect) return null
  const r = el.getBoundingClientRect()
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 }
}
// two frames, but never more than 120ms (a throttled tab can hold frames back for seconds)
const nextFrame = () =>
  Promise.race([
    new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
    new Promise((done) => setTimeout(done, 120)),
  ])
export function useTheme() {
  const [theme, setTheme] = useState(initialTheme)
  // the theme being switched to, updated the moment the toggle is pressed: the dissolve applies the
  // change a frame later, so a quick second press must not read the old one and repeat the switch
  const themeRef = useRef(theme)
  const current = useRef(null) // the switch on screen now: a quick second press replaces the first

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  const toggle = useCallback((e) => {
    const origin = originOf(e)
    const next = themeRef.current === 'dark' ? 'light' : 'dark'
    themeRef.current = next
    try {
      localStorage.setItem(KEY, next)
    } catch {
      /* storage blocked: the choice lasts this visit only */
    }
    const root = document.documentElement
    const apply = () =>
      flushSync(() => {
        root.dataset.theme = next
        setTheme(next)
      })
    // before the new page is captured, give WebGL canvases a frame or two to draw the new theme
    const applyAndPaint = () => {
      apply()
      return nextFrame()
    }
    const reduced = prefersReducedMotion()
    if (!document.startViewTransition || reduced) {
      apply()
      return
    }
    // the dissolve does the transition, so per-element colour transitions are paused meanwhile
    root.classList.add('is-theme-switching')
    if (origin) root.classList.add('is-theme-radiating')
    const vt = document.startViewTransition(applyAndPaint)
    current.current = vt
    let grow = null
    if (origin) {
      const { x, y } = origin
      const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
      const soft = Math.round(Math.max(160, far * 0.28)) // the blurred rim, wider on big screens
      root.style.setProperty('--vt-x', `${x}px`)
      root.style.setProperty('--vt-y', `${y}px`)
      root.style.setProperty('--vt-soft', `${soft}px`)
      vt.ready
        .then(() => {
          grow = root.animate(
            { '--vt-r': ['0px', `${Math.ceil(far + soft)}px`] },
            {
              duration: 1100,
              easing: 'cubic-bezier(0.33, 0, 0.15, 1)',
              // hold the full circle until the browser clears the overlay: letting go flashed the old theme
              fill: 'both',
              pseudoElement: '::view-transition-new(root)',
            },
          )
        })
        .catch(() => {})
    }
    vt.finished.finally(() => {
      grow?.cancel()
      if (current.current !== vt) return // the newer switch still needs these
      root.classList.remove('is-theme-switching', 'is-theme-radiating')
      for (const k of ['--vt-x', '--vt-y', '--vt-soft']) root.style.removeProperty(k)
    })
  }, [])

  return [theme, toggle]
}
