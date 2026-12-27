import { GARDEN_ITEMS } from '../content/garden'

// the camera, and how far back each opening goes
export const CAM_Z = 14
export const FOV = 35
export const HALF = Math.tan((FOV * Math.PI) / 360)
export const deepOf = (z) => (z < -10 ? 2.55 : 1.7)

// Where each garden project's opening is cut into the sky. `at` is the middle of the opening: x, y, and
// depth (0 is the main layer, negative is further away). `w` is its width; its height follows its picture.
const PLACE = {
  // what you see first: graphic design and motion
  'Soul Cal': { at: [-2.9, 1.15, 1], w: 2.6 },
  'Formula Electric': { at: [1.1, 1.2, 0.4], w: 1.9 },
  'Kendrick Lamar album cover': { at: [5.6, 1.7, -2.6], w: 4.6 },
  // above them, further away
  'Motion graphics': { at: [-5.4, 6.1, -9], w: 2.7 },
  'Blaze Pizza': { at: [3, 5.9, -9], w: 5.6 },
  WIP: { at: [9, 6.1, -9], w: 4.4 },
  // one look to either side
  'Original characters': { at: [10.4, 1.2, 0.2], w: 2.5 },
  'Robot Game': { at: [-9.6, 1.9, -2.8], w: 4.7 },
  'Cat escape room': { at: [14, 6, -9], w: 3.2 },
  'Paintings and drawings': { at: [-10.8, 6.3, -9], w: 2.7 },
  'Character art': { at: [14.8, 1.2, 0.2], w: 2.5 },
  // the ones Lauren wants seen last, out at the edges
  Teadrops: { at: [19.2, 1.1, 0.2], w: 1.7 },
  Gnoceipt: { at: [22.8, 1.1, 0.2], w: 1.7 },
  'West Valley Water Polo': { at: [28.5, 1.8, -2.8], w: 4.8 },
  'Spice rack': { at: [-15.6, 1.2, 0.2], w: 2.3 },
  'Felt shoe': { at: [-21, 6.5, -9], w: 4.6 },
}
export const WINDOWS = GARDEN_ITEMS.filter((it) => PLACE[it.name]).map((it) => ({ ...it, ...PLACE[it.name] }))

// Phones and tablets see one or two openings at a time and can't pan up (that scrolls the page), so
// there every project hangs in one row, in order: it opens on the first, and you swipe through the rest.
const END = ((WINDOWS.length - 1) / 2) * 4.4
export const PHONE_WINDOWS = WINDOWS.map((it, i) => {
  const [pw, ph] = it.pictures[0].size
  const w = pw > ph ? 3.4 : pw * 1.7 < ph ? 1.7 : 2.6
  return { ...it, at: [i * 4.4 - END, 1.15, 0], w }
})

// how far you can look around
const BOUNDS = { x: [-17, 26], y: [0, 7] }
const PHONE_BOUNDS = { x: [-END, END], y: [0, 7] }
export const clamp = (v, [a, b]) => Math.min(b, Math.max(a, v))

/** The garden for this screen: its windows, how far you can look around, and where it opens after closing a project. */
export function gardenHere() {
  const phone = matchMedia('(max-width: 1000px)').matches
  const windows = phone ? PHONE_WINDOWS : WINDOWS
  const bounds = phone ? PHONE_BOUNDS : BOUNDS
  const backAt = (w) => ({ x: clamp(w.at[0], bounds.x), y: w.at[1] > 4 ? 3 : phone ? 1 : 0.5 })
  return { phone, windows, bounds, backAt }
}

/**
 * Where a project's picture and its window will be on screen when the garden opens on it, {x, y, w, h}
 * from their middles, and the picture it shows, or null if it has no window. The same sums as SkyScene.jsx, so the picture can be
 * on its way there before the garden has been drawn.
 */
export function landing(href) {
  const { windows, backAt } = gardenHere()
  const win = windows.find((w) => w.href === href)
  if (!win) return null
  const eye = backAt(win)
  const wide = document.documentElement.clientWidth
  const high = Math.max(innerHeight, 560) // .sky-garden's height
  const [pw, ph] = win.picSize ?? win.pictures[0].size
  const see = (d) => {
    const k = high / (2 * HALF) / d
    const h = (win.w * ph) / pw
    return { x: wide / 2 + (win.at[0] - eye.x) * k, y: high / 2 - (win.at[1] - eye.y) * k, w: win.w * k, h: h * k }
  }
  const d = CAM_Z - win.at[2]
  const shown = win.picSize ? { src: win.pic, small: win.pic } : win.pictures[0]
  return [see(d + deepOf(win.at[2])), see(d), shown]
}

// The six Lauren wants on the homepage. Phones have room for one opening, so it changes into each in turn
const TURNS = [
  'Soul Cal',
  'Original characters',
  'Robot Game',
  'Formula Electric',
  'Paintings and drawings',
  'Motion graphics',
]

/** The homepage preview's openings, placed for the shape of the screen (`aspect`: width / height). */
export function peekWindows(aspect) {
  const half = 4.41 * aspect // half the screen's width at the main layer
  const find = (name) => WINDOWS.find((it) => it.name === name)
  if (aspect < 1.15) {
    // the biggest each picture can be, in the space between the words and the grass
    const cycle = TURNS.map((name) => {
      const it = find(name)
      const [pw, ph] = it.picSize ?? it.pictures[0].size
      const w = Math.min(half * 1.5, (3.3 * pw) / ph)
      return { ...it, w, h: (w * ph) / pw }
    })
    return [{ ...cycle[0], at: [0, -0.35, 0], cycle }]
  }
  const x = Math.min(4.9, half * 0.69)
  const out = Math.min(1, half / 7.06) // squarer screens pull the outer ones in
  const put = (name, at, w) => ({ ...find(name), at, w })
  // all six ring the words: one big one on each side, two across the top, two below, clear of the grass
  return [
    put('Soul Cal', [-x, 1.3, 0], 2.47),
    put('Robot Game', [x, 1.38, -0.8], 3.68),
    put('Paintings and drawings', [-4 * out, 5.35, -8], 1.75),
    put('Motion graphics', [4 * out, 5.35, -8], 2.15),
    put('Original characters', [-2.8 * out, -0.9, -5], 1.85),
    put('Formula Electric', [2.8 * out, -0.9, -5], 1.35),
  ]
}
