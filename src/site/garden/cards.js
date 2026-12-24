// Where a project's pictures go (garden/Inside.jsx). Three or more are a carousel: cards around a ring
// you're inside, the front one flat and sharp, the ones beside it bending toward you, blurred and dim.
// Two sit side by side, one sits alone. Kept apart from the page so the zoom from the garden (zoom.js)
// can work out where the first picture will land before the page is there.

import '../styles/inside.css'

const STEP = 34 // degrees between one card and the next
const NAME = 40 // room for a name under each of two cards

const mix = (a, b, t) => a + (b - a) * t
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const rad = (deg) => (deg * Math.PI) / 180
export const mod = (n, m) => ((n % m) + m) % m

/** How tall the words along the bottom are, for this project at this width (laid out for a moment, never drawn). */
function footHeight({ name, about, pictures }) {
  const page = pictures[0].page
  const turns = pictures.length > 2
  const longest = pictures.reduce((a, p) => (p.name.length > a.length ? p.name : a), '')
  const add = (into, tag, className, text = '') => {
    const el = document.createElement(tag)
    if (className) el.className = className
    el.textContent = text
    into.append(el)
    return el
  }
  const box = add(document.querySelector('.site'), 'div', 'inside')
  box.style.visibility = 'hidden'
  const foot = add(box, 'div', 'inside-foot')
  add(foot, 'h1', '', name)
  if (turns || page) {
    const now = add(foot, 'div', 'inside-now')
    add(now, 'div').style.height = '20px' // the line
    if (!page) {
      const caption = add(now, 'div', 'inside-caption')
      add(caption, 'button')
      add(caption, 'p', '', longest)
      add(caption, 'button')
    }
  }
  add(foot, 'p', 'inside-about', about)
  const high = foot.scrollHeight
  const probe = add(box, 'div')
  probe.style.cssText = 'position:absolute;width:var(--page-x)'
  const edge = probe.getBoundingClientRect().width
  box.remove()
  return [high, edge]
}

/** The room there is for `item`'s pictures, in px from the top left of the screen: everything fits on it, so
    nothing scrolls. The breakpoints match inside.css. */
export function measure(item) {
  const total = item.pictures.length
  const w = document.documentElement.clientWidth || innerWidth
  const h = innerHeight
  const narrow = (w < 900 && h >= 500) || w / h < 0.95
  const short = !narrow && h < 500 // a phone on its side
  const [foot, edge] = footHeight(item)
  const turns = total > 2 && !narrow // the side cards grow as they come toward you, so leave them room
  let top = narrow ? 64 : short ? 24 : turns ? 96 : 56
  const low = narrow ? h - foot - 48 : short ? h - foot - 32 : h - (w < 1200 ? 240 : 176) // where the pictures have to end
  let high = Math.max(120, low - top - (turns ? (short ? 20 : 40) : 0))
  const all = top + high
  if (narrow && total !== 2 && !item.pictures[0].page) {
    // no taller than it needs to be, in the middle of what's there
    const most = Math.min(high, w * 1.2)
    top += (high - most) / 2
    high = most
  }
  return {
    narrow,
    w,
    edge,
    cx: w / 2,
    top,
    high,
    stage: all,
    wide: w * (narrow ? 0.7 : 0.54),
    eye: w * (narrow ? 2 : 1.2),
    gap: narrow ? 16 : 56,
    spare: narrow || short ? 12 : 32, // how far past the front card's space the side ones may reach, before the words
  }
}

/** A picture's size when it's in front: as big as fits. */
export function fit([pw, ph], room) {
  const k = Math.min(room.wide / pw, room.high / ph)
  return { width: pw * k, height: ph * k }
}

/** One or two pictures: where each sits. Two share a height, or stack on phones. */
export function rest(pictures, room) {
  const { w, edge, cx, top, high, narrow } = room
  if (pictures[0].page) {
    // a whole page: its first screenful here, and it scrolls. Phones give it all the height there is
    const { width, height } = fit(pictures[0].size, {
      wide: narrow ? w - edge * 2 : w * 0.66,
      high: narrow ? 1e4 : high,
    })
    return [{ left: cx - width / 2, top, width, height, tall: narrow ? high : height }]
  }
  if (pictures.length === 1) {
    const { width, height } = fit(pictures[0].size, { ...room, wide: narrow ? w - edge * 2 : room.wide })
    return [{ left: cx - width / 2, top: top + (high - height) / 2, width, height }]
  }
  if (narrow) {
    const each = (high - 2 * NAME - 24) / 2
    const boxes = pictures.map(({ size }) => fit(size, { wide: w - edge * 2, high: each }))
    let y = top + (each * 2 - boxes[0].height - boxes[1].height) / 2
    return boxes.map(({ width, height }) => {
      const box = { left: cx - width / 2, top: y, width, height }
      y += height + NAME + 24
      return box
    })
  }
  const gap = 48
  const shapes = pictures.map(({ size: [pw, ph] }) => pw / ph)
  const height = Math.min(high - NAME + 24, (w - 2 * Math.max(edge, w * 0.1) - gap) / (shapes[0] + shapes[1]))
  const all = height * (shapes[0] + shapes[1]) + gap
  const y = top + (high - NAME + 24 - height) / 2
  return [
    { left: cx - all / 2, top: y, width: height * shapes[0], height },
    { left: cx - all / 2 + height * shapes[0] + gap, top: y, width: height * shapes[1], height },
  ]
}

/** Where the first picture sits on the page. */
export function frontRect(pictures, room) {
  if (pictures.length < 3) return rest(pictures, room)[0]
  const { width, height } = fit(pictures[0].size, room)
  return { left: room.cx - width / 2, top: room.top + (room.high - height) / 2, width, height }
}

/** The ring's radius, so a card beside the front one starts `gap` past its edge once perspective has moved it. */
function radius(front, side, { eye, gap }) {
  const a = rad(STEP)
  const want = front / 2 + gap
  let lo = 0
  let hi = eye * 3
  for (let i = 0; i < 24; i++) {
    const r = (lo + hi) / 2
    const x = r * Math.sin(a) - (side / 2) * Math.cos(a)
    const z = r * (1 - Math.cos(a)) - (side / 2) * Math.sin(a) // toward you
    if ((x * eye) / (eye - z) < want) lo = r
    else hi = r
  }
  return lo
}

/** Where picture `n` is when the carousel is turned to `pos` (between two while it turns). */
export function place(pictures, room, pos, n) {
  const total = pictures.length
  const pic = (i) => pictures[mod(i, total)]
  const i = Math.floor(pos)
  const t = pos - i
  const own = (k) => fit(pic(k).size, room)
  // beside the front one, a card has the front one's height, and a wide one shows its middle
  const beside = (k, height) => Math.min((height * pic(k).size[0]) / pic(k).size[1], height * 0.82)
  const widest = (k) => Math.max(beside(k - 1, own(k).height), beside(k + 1, own(k).height))
  const ring = (k) => radius(own(k).width, widest(k), room)
  const height = mix(own(i).height, own(i + 1).height, t)
  const r = mix(ring(i), ring(i + 1), t)
  const off = n - pos
  const away = clamp(Math.abs(off), 0, 1)
  const turn = clamp(off * STEP, -100, 100)
  // bending toward you makes the outer edge taller, so a side card starts out short enough to stay clear of the words
  const near = r * (1 - Math.cos(rad(STEP))) + (beside(n, height) / 2) * Math.sin(rad(STEP))
  const low = Math.min(height, (room.high + room.spare * 2) * (1 - near / room.eye))
  // a narrower one moves in, so the gap beside the front card is the same on both sides
  const slack = Math.max(0, mix(widest(i), widest(i + 1), t) - beside(n, low)) / 2
  return {
    x: r * Math.sin(rad(turn)) - Math.sign(off) * slack * away * Math.cos(rad(STEP)),
    z: r * (1 - Math.cos(rad(turn))), // toward you
    turn: -turn,
    width: mix(own(n).width, beside(n, low), away),
    height: mix(own(n).height, low, away),
    away,
    light: 1 - 0.55 * away - 0.2 * clamp(Math.abs(off) - 1, 0, 1),
    on: clamp((1.75 - Math.abs(off)) * 2, 0, 1), // past the sides they're beside you, out of view
    order: 50 - Math.round(Math.abs(off) * 10),
  }
}
