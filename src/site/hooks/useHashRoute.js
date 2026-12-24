import { useEffect, useState } from 'react'
import { PAGES, pageMeta } from '../content/pages'

// the old landing experiments (/v1–/v4, and their '/work') now live at home
const LEGACY = /^\/v[1-4](\/work)?\/?$/

// pages that moved
const MOVED = {
  '/garden/sky': '/garden', // where the sky garden was tried out
  '/garden/fragmentation': '/garden/paintings',
  '/garden/fire-it-up': '/garden/blaze-pizza',
}

const read = () => {
  let route = window.location.pathname.replace(/\/+$/, '') || '/'
  // old '#/work/huddle' links still work: move them to '/work/huddle'
  if (window.location.hash.startsWith('#/')) route = window.location.hash.slice(1)
  const old = route.match(LEGACY)
  if (old) route = old[1] ? '/work' : '/'
  route = MOVED[route] ?? route
  if (route === '/index.html') route = '/'
  if (!PAGES[route] && PAGES[route.toLowerCase()]) route = route.toLowerCase() // '/About'
  if (route !== window.location.pathname || window.location.hash) window.history.replaceState(null, '', route)
  return route
}

export function navigate(to) {
  if (to !== window.location.pathname) window.history.pushState(null, '', to)
  window.dispatchEvent(new Event('routechange'))
}

/** A plain left click, not one that opens a new tab or window. */
export const isPlainClick = (e) => !(e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)

/** Same-site page links ('/work', '/garden/elephant') switch pages without a reload. */
function onLinkClick(e) {
  if (e.defaultPrevented || !isPlainClick(e)) return
  const a = e.target.closest?.('a')
  const href = a?.getAttribute('href')
  if (!href || a.target || a.hasAttribute('download')) return
  if (!href.startsWith('/') || href.startsWith('//') || /\.\w+$/.test(href)) return // files open normally
  e.preventDefault()
  navigate(href)
}

/**
 * Tiny router with clean URLs ('/work/huddle'), so shared links get each page's own preview.
 * GitHub Pages serves a copy of index.html at every page's path (see vite.config.js).
 */
export function useHashRoute() {
  const [route, setRoute] = useState(read)
  useEffect(() => {
    const onChange = () => {
      const next = read()
      setRoute(next)
      // '/work' scrolls to its section itself; everything else starts at the top (again once the
      // new page has rendered, since the homepage's scroll snap can carry the old position over)
      if (!next.endsWith('/work')) {
        window.scrollTo(0, 0)
        requestAnimationFrame(() => requestAnimationFrame(() => window.scrollTo(0, 0)))
      }
    }
    document.addEventListener('click', onLinkClick)
    window.addEventListener('popstate', onChange)
    window.addEventListener('routechange', onChange)
    return () => {
      document.removeEventListener('click', onLinkClick)
      window.removeEventListener('popstate', onChange)
      window.removeEventListener('routechange', onChange)
    }
  }, [])
  useEffect(() => {
    document.title = pageMeta(route).title
  }, [route])
  return route
}
