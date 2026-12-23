import { GARDEN_ITEMS } from '../content/garden'

// the camera, and how far back each opening goes
export const CAM_Z = 14
export const FOV = 35
export const HALF = Math.tan((FOV * Math.PI) / 360)
export const deepOf = (z) => (z < -10 ? 2.55 : 1.7)

// Where each garden project's opening is cut into the sky. `at` is the middle of the opening: x, y, and
// depth (0 is the main layer, negative is further away). `w` is its width; its height follows its picture.
const PLACE = {
  'Soul Cal': { at: [-2.9, 1.15, 1], w: 2.6 },
  'Robot Game': { at: [3.4, 1.7, -2.6], w: 4.7 },
  Gnoceipt: { at: [8.8, 1.1, 0.2], w: 1.7 },
  'Kendrick Lamar album cover': { at: [15.2, 1.9, -2.8], w: 4.7 },
  Teadrops: { at: [19.6, 1.1, 0.2], w: 1.7 },
  'Original characters': { at: [-9.6, 1.2, 0.3], w: 2.7 },
  'Character art': { at: [-14.9, 1.25, 0.2], w: 2.6 },
  'West Valley Water Polo': { at: [-21.4, 1.8, -2.8], w: 4.8 },
  // further away, above the others
  'Paintings and drawings': { at: [-14.4, 6.1, -9], w: 2.7 },
  Fragmentation: { at: [-5.4, 6.1, -9], w: 2.6 },
  'Blaze Pizza': { at: [3, 5.9, -9], w: 5.6 },
  'Motion graphics': { at: [12.6, 6, -9], w: 2.6 },
}
export const WINDOWS = GARDEN_ITEMS.filter((it) => PLACE[it.name]).map((it) => ({ ...it, ...PLACE[it.name] }))

// Phones and tablets see one or two openings at a time and can't pan up (that scrolls the page), so
// there every project hangs in one row, with Soul Cal in the middle.
const ROW = [
  'Paintings and drawings',
  'Fragmentation',
  'Motion graphics',
  'West Valley Water Polo',
  'Original characters',
  'Character art',
  'Soul Cal',
  'Robot Game',
  'Gnoceipt',
  'Blaze Pizza',
  'Kendrick Lamar album cover',
  'Teadrops',
]
export const PHONE_WINDOWS = WINDOWS.map((it) => {
  const [pw, ph] = it.pictures[0].size
  const w = pw > ph ? 3.4 : pw * 1.8 < ph ? 1.7 : 2.6
  return { ...it, at: [(ROW.indexOf(it.name) - 6) * 4.4, 1.15, 0], w }
})

// how far you can look around
const BOUNDS = { x: [-19.5, 18], y: [0, 7] }
const PHONE_BOUNDS = { x: [-26.4, 22], y: [0, 7] }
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

// Phones have room for one opening on the homepage, so it changes into each of these in turn
const TURNS = [
  'Soul Cal',
  'Character art',
  'Robot Game',
  'Gnoceipt',
  'Kendrick Lamar album cover',
  'Original characters',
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
  const put = (name, at, size = 1) => ({ ...find(name), at, w: find(name).w * size })
  return [
    put('Soul Cal', [-x, 0.95, 0], 0.95),
    put('Robot Game', [x, 0.75, -0.8], 0.8),
    // small and further back: two under the words, four across the top. All of them clear the grass
    put('Kendrick Lamar album cover', [1.6 - 3.95 * out, -0.95, -5], 0.62),
    put('Character art', [2.4 * out, -0.75, -5], 0.72),
    put('Original characters', [-11.2 * out, 5, -8], 0.72),
    put('Motion graphics', [-5.4 * out, 5.5, -8.4], 0.8),
    put('Blaze Pizza', [4.4 * out, 5.5, -8.4], 0.68),
    put('Gnoceipt', [10.8 * out, 4.9, -8], 0.8),
  ]
}
