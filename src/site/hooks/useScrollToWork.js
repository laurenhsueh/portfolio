import { useEffect } from 'react'
import { prefersReducedMotion } from './useReducedMotion'

/** When the route is `workRoute` (e.g. '/work', '/v1/work'), glide down to the Work section. */
export function useScrollToWork(route, workRoute) {
  useEffect(() => {
    if (route !== workRoute) return
    const el = document.getElementById('work')
    if (!el) return
    const smooth = !prefersReducedMotion()
    const go = () =>
      requestAnimationFrame(() => {
        el.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' })
        el.focus({ preventScroll: true })
      })
    go()
    // clicking the link again while already on it (say, after scrolling back up to the poster)
    addEventListener('routechange', go)
    return () => removeEventListener('routechange', go)
  }, [route, workRoute])
}
