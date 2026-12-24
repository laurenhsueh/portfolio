import { useEffect, useState } from 'react'

const TOP = 80 // this close to the top, the menu is always there
const KEYS = { ArrowDown: 1, PageDown: 1, End: 1, ArrowUp: -1, PageUp: -1, Home: -1 }

/**
 * Whether the pinned menu shows: gone while the visitor scrolls down, back when they scroll up.
 * `floating` is true once the page has moved under it.
 * It follows the visitor's own hand, not the page's position: the homepage snapping into place, a
 * link to Work, or the section list move the page too, and those leave the menu as it was.
 */
export function useScrollMenu() {
  const [state, setState] = useState({ hidden: false, floating: false })
  useEffect(() => {
    let hidden = false
    let way = 0 // 1 down, -1 up
    let when = -Infinity
    let touch = 0
    let last = window.scrollY
    let up = 0 // how far the page itself has moved up
    const read = () => {
      const y = window.scrollY
      up = y < last ? up + last - y : 0
      last = y
      const floating = y >= TOP
      if (!floating) hidden = false
      else if (way && performance.now() - when < 1000) hidden = way > 0
      if (up > 8) hidden = false // however it got there: a long flick keeps going after your finger lifts
      setState((s) => (s.hidden === hidden && s.floating === floating ? s : { hidden, floating }))
    }
    const go = (delta) => {
      if (Math.abs(delta) < 4) return // ignore tiny wobbles
      way = Math.sign(delta)
      when = performance.now()
      read()
    }
    const onWheel = (e) => go(e.deltaY)
    const onTouch = (e) => (touch = e.touches[0].clientY)
    const onMove = (e) => {
      const y = e.touches[0].clientY
      if (Math.abs(touch - y) < 4) return
      go(touch - y)
      touch = y
    }
    const onKey = (e) => KEYS[e.key] && go(KEYS[e.key] * 4)
    const quiet = { passive: true }
    const events = [
      ['scroll', read],
      ['wheel', onWheel],
      ['touchstart', onTouch],
      ['touchmove', onMove],
      ['keydown', onKey],
    ]
    events.forEach(([name, fn]) => addEventListener(name, fn, quiet))
    read()
    return () => events.forEach(([name, fn]) => removeEventListener(name, fn, quiet))
  }, [])
  return state
}
