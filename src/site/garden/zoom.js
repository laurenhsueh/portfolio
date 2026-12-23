import { frontRect, measure } from './cards'
import { navigate } from '../hooks/useHashRoute'
import { landing } from './windows'

// Going into a garden project: the picture you clicked grows from its place in the window until it's
// exactly where the project's front card will be, while the garden goes dark behind it. Then the page
// changes underneath and this layer is taken away, so it looks like one move.

const MS = 850
let arriving = null // the layer, until the project's page has drawn its own front card
let last = null // the project you were in, so the garden can open where you left it

export const lastProject = () => last

/** How much of each edge of the picture (top, right, bottom, left) its window hides. */
const cutTo = (at, hole) =>
  [
    (hole.y - hole.h / 2 - (at.y - at.h / 2)) / at.h,
    (at.x + at.w / 2 - (hole.x + hole.w / 2)) / at.w,
    (at.y + at.h / 2 - (hole.y + hole.h / 2)) / at.h,
    (hole.x - hole.w / 2 - (at.x - at.w / 2)) / at.w,
  ].map((v) => Math.max(0, v))

/** `at` is where the picture is on screen, and `hole` the part of it you can see: {x, y, w, h} from their middles. */
export function zoomInto(item, at, hole) {
  if (arriving || leaving) return
  import('./Inside') // so it's there by the time we land
  const pic = item.pictures[0]
  const to = frontRect(item.pictures, measure(item.pictures.length))
  const layer = document.createElement('div')
  layer.className = 'zoom'
  layer.setAttribute('aria-hidden', 'true')
  const dark = document.createElement('i')
  const img = new Image()
  img.src = pic.src
  img.style.cssText = `left:${to.left}px;top:${to.top}px;width:${to.width}px;height:${to.height}px${pic.cut ? '' : `;background-image:url(${pic.small})`}`
  layer.append(dark, img)
  document.body.append(layer)
  arriving = { href: item.href, layer }
  last = item.href

  // clipped to the window it's in, so nothing pops out before it moves
  const cut = cutTo(at, hole)
  const timing = { duration: MS, easing: 'cubic-bezier(0.65, 0, 0.15, 1)', fill: 'both' }
  dark.animate([{ opacity: 0 }, { opacity: 1, offset: 0.75 }, { opacity: 1 }], timing)
  img
    .animate(
      [
        {
          transform: `translate(${at.x - at.w / 2 - to.left}px, ${at.y - at.h / 2 - to.top}px) scale(${at.w / to.width}, ${at.h / to.height})`,
          clipPath: `inset(${cut.map((v) => `${(v * 100).toFixed(2)}%`).join(' ')})`,
        },
        { transform: 'none', clipPath: 'inset(0%)' },
      ],
      timing,
    )
    .finished.then(() => navigate(item.href))
  setTimeout(() => arriving?.layer === layer && land(item.href), MS + 4000) // whatever happens, it never stays over the page
}

/** True if we're on our way into this project right now. */
export const isArriving = (href) => arriving?.href === href

/** The page has drawn the same picture in the same place: take the layer away. */
export function land(href) {
  if (arriving?.href !== href) return
  arriving.layer.remove()
  arriving = null
}

// Coming back out is one smooth move, from the front of the carousel to the picture's place in its
// window. If it's another picture, its shape and what's in it melt into the first one on the way. We
// already know where the window will be (windows.js), so nothing waits for the garden to load: that
// happens underneath, and the sky shows through once it's drawn.

const OUT = 720
const HIDE = 130 // the project's page goes dark
let leaving = null

/** `now` is the picture in front, and `rect` where it is on screen. */
export function zoomOut({ href, now, rect }) {
  if (arriving || leaving) return
  last = href
  const place = landing(href)
  if (!place) return navigate('/garden')
  const [to, hole, pic] = place
  const layer = document.createElement('div')
  layer.className = 'zoom'
  layer.setAttribute('aria-hidden', 'true')
  const dark = document.createElement('i')
  // a frame the shape of the first picture, stretched at the start over whichever one is showing
  const width = Math.max(rect.width, to.w)
  const height = (width * to.h) / to.w
  const frame = document.createElement('div')
  frame.className = 'zoom-frame'
  frame.style.cssText = `width:${width}px;height:${height}px`
  const cut = document.createElement('div')
  frame.append(cut)
  const show = (p) => {
    const img = new Image()
    img.src = p.src
    img.style.backgroundImage = p.cut ? '' : `url(${p.small})`
    // a page scrolled part way down: only the part that was showing
    if (p.view) img.style.cssText = `inset:auto;top:${-p.view[0] * 100}%;height:${p.view[1] * 100}%`
    cut.append(img)
    return img
  }
  const timing = { duration: OUT, easing: 'cubic-bezier(0.45, 0.05, 0.2, 1)', fill: 'both' }
  if (now !== pic) {
    const melt = { duration: OUT * 0.7, easing: 'ease-in-out', fill: 'both' }
    show(now).animate([{ opacity: 1 }, { opacity: 1, offset: 0.7 }, { opacity: 0 }], melt)
    show(pic).animate([{ opacity: 0 }, { opacity: 1 }], melt)
  } else show(pic)
  // the browser runs this on its own, so the garden loading underneath can't make it stutter
  const box = (x, y, w, h) => ({ transform: `translate(${x}px, ${y}px) scale(${w / width}, ${h / height})` })
  const move = frame.animate(
    [box(rect.left, rect.top, rect.width, rect.height), box(to.x - to.w / 2, to.y - to.h / 2, to.w, to.h)],
    timing,
  )
  const edges = cutTo(to, hole)
  if (edges.some((v) => v > 0))
    cut.animate(
      [{ clipPath: 'inset(0%)' }, { clipPath: `inset(${edges.map((v) => `${(v * 100).toFixed(2)}%`).join(' ')})` }],
      timing,
    )
  layer.append(dark, frame)
  document.body.append(layer)
  leaving = { layer, dark, move }
  dark
    .animate([{ opacity: 0 }, { opacity: 1 }], { duration: HIDE, easing: 'ease', fill: 'both' })
    .finished.then(() => navigate('/garden'))
  setTimeout(() => leaving?.layer === layer && home(), 5000) // whatever happens, it never stays over the page
}

/** The garden is drawn: let it show around the picture, and take the layer away once that has landed. True if there was one. */
export function home() {
  if (!leaving) return false
  const { layer, dark, move } = leaving
  leaving = null
  const clear = dark.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 280, easing: 'ease', fill: 'both' })
  Promise.all([move.finished, clear.finished]).then(() => layer.remove())
  return true
}
