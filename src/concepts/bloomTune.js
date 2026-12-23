import { useEffect, useMemo, useRef } from 'react'
import { useControls, folder, button } from 'leva'

// Bloom's tuning panel (prototype only). One set of values per theme, saved to localStorage, so a
// look survives reloads; "copy values" puts the current theme's values on the clipboard as JSON.
// Light is matched to the "Bloom" poster (blown-out white butterfly, ghost of a flower in pink/cream
// haze, grain and specks); dark to the "Stars can't shine" lilies, with the flower kept as pale and
// see-through as the butterfly (a glowing ghost, not a vivid photo).

const KEY = 'cx-bloom-tune-v9'
// older saves are carried over, minus the values whose defaults have since changed on purpose
// (v9: smaller dot cells; v8: the butterfly and text move to the new composition; everything else is kept)
const MIGRATE = {
  from: ['cx-bloom-tune-v8', 'cx-bloom-tune-v7', 'cx-bloom-tune-v6', 'cx-bloom-tune-v5', 'cx-bloom-tune-v4', 'cx-bloom-tune-v3'], // newest first
  reset: { light: ['cell'], dark: ['cell'] }, // (cell is now dotCell)
}
// the layout (orchid, butterfly, text) is the same in both themes: moving it in one moves it in the other
const SHARED = ['orchidX', 'orchidY', 'orchidScale', 'flyX', 'restY', 'flySpan', 'textX', 'textY', 'cursorLag', 'parallax']

// where the five gradient colours sit (uv, y up); fixed per theme, the panel sets their colours
export const POINTS = {
  light: [
    // the poster, mirrored (the butterfly rests left, so the flower's light sits right)
    [0.05, 0.6], // rose, left
    [0.66, 0.36], // peach, the flower's heart
    [0.45, 0.0], // lilac, bottom
    [1.0, 0.75], // pale pink, right
    [0.3, 1.0], // pink, top
  ],
  dark: [
    [0.12, 0.8],
    [0.3, 0.2],
    [0.88, 0.82],
    [0.92, 0.18],
    [0.55, 0.5],
  ],
}

export const DEFAULTS = {
  light: {
    // hover: the image smears along the cursor, ripples, and dithers with speed
    smearAmt: 0.07,
    hoverRipple: 1.5,
    hoverDither: 1,
    ditherSize: 0.09, // how far the dots reach from the cursor (screen heights)
    flyDust: 0.15, // the motes drifting around the butterfly
    hoverLife: 0.9,
    brushSize: 1.8,
    // motion: the cursor's lag (higher = heavier) and how far things drift with it
    cursorLag: 0.5,
    parallax: 1,
    // layout: where the butterfly comes to rest (fractions of the screen, y from the top) and how far
    // the name + blurb are nudged from their place, bottom right (px; + is right / up)
    flyX: 0.53,
    restY: 0.405,
    flySpan: 0.45,
    textX: -20,
    textY: 0,
    startBg: '#ffffff',
    // colour field
    c1: '#d68ba8',
    c2: '#f0cbc2',
    c3: '#dcaed8',
    c4: '#efcfe0',
    c5: '#e6aecb',
    spread: 0.42,
    warp: 0.3,
    vignette: 0,
    // orchid
    orchidInvert: 0,
    orchidGmap: 0,
    orchidSparkle: 0,
    flowerRipple: 1.6, // a slow liquid ripple through the flowers
    flowerRippleSpeed: 1,
    orchidOpacity: 0.85,
    orchidBlur: 7,
    orchidPrism: 5,
    orchidTint: 0.55,
    orchidGlow: 0.18,
    orchidContrast: 1.9,
    orchidClarity: 0.3,
    orchidScale: 1,
    orchidX: 0.04,
    orchidY: -0.06,
    // grade
    brightness: 1,
    contrast: 0.95,
    saturation: 1.05,
    black: 0,
    white: 1,
    noise: 0.5,
    dust: 0,
    gradMap: 0.15,
    g1: '#b06a92',
    g2: '#e2a3c4',
    g3: '#f9e7df',
    g4: '#ffffff',
    // butterfly
    gain: 1,
    flyWhite: 0.14, // rose, not blown out: it stands off the pale petals behind it
    iridescence: 2.4,
    filmIri: 0.25,
    softness: 0.35,
    flyGlow: 1.79, // was glow 0.55: a softer, brighter halo of light around her
    glowInner: '#f09aae', // a warm rose aura outlines it on the pale peach page
    flyHue: '#e48a9c', // deeper rose: the most saturated thing on the page
    flyWarm: 0.65,
    accent: '#b4466d', // the one accent: butterfly, links, cursor ring, focus
    bloomIntro: 0.8,
    bloom: 0.81,
    bloomRadius: 0.45,
    bloomThreshold: 0.55,
    trailLife: 0.45,
    trailBlur: 0.35,
    // dots
    dotCell: 5,
    numbers: 0.35,
    dotHalo: 0.7,
    dotGain: 1.1,
    dotGlow: 0.7,
    tint: '#f7c2dc',
    // type
    text: '#4b2c22',
  },
  dark: {
    // hover: the image smears along the cursor, ripples, and dithers with speed
    smearAmt: 0.07,
    hoverRipple: 1.5,
    hoverDither: 1,
    ditherSize: 0.09, // how far the dots reach from the cursor (screen heights)
    flyDust: 0.15, // the motes drifting around the butterfly
    hoverLife: 0.9,
    brushSize: 1.8,
    // motion: the cursor's lag (higher = heavier) and how far things drift with it
    cursorLag: 0.5,
    parallax: 1,
    // layout: where the butterfly comes to rest (fractions of the screen, y from the top) and how far
    // the name + blurb are nudged from their place, bottom right (px; + is right / up)
    flyX: 0.53,
    restY: 0.405,
    flySpan: 0.45,
    textX: -20,
    textY: 0,
    startBg: '#0c050b',
    c1: '#2a0c24',
    c2: '#070f1a',
    c3: '#1d434a',
    c4: '#32183a',
    c5: '#1c0819',
    spread: 0.51,
    warp: 0.53,
    vignette: 0.32,
    orchidInvert: 0,
    orchidSparkle: 0,
    flowerRipple: 1.6, // a slow liquid ripple through the flowers
    flowerRippleSpeed: 1,
    orchidGmap: 0,
    orchidOpacity: 0.59,
    orchidBlur: 6,
    orchidPrism: 5,
    orchidTint: 0.53,
    orchidGlow: 0.74,
    orchidContrast: 4,
    orchidClarity: 0.16,
    orchidScale: 1,
    orchidX: 0.04,
    orchidY: -0.06,
    brightness: 1,
    contrast: 1.1,
    saturation: 0.8,
    black: 0.02,
    white: 1,
    noise: 0.35,
    dust: 0,
    gradMap: 0.75,
    g1: '#3b2a3e',
    g2: '#554652',
    g3: '#8e6a85',
    g4: '#ffffff',
    flyHue: '#f29ab8', // rose: the butterfly's hue, so it separates from the lilac flowers
    flyWarm: 0,
    accent: '#f6e4ee', // no separate accent in dark: links and the cursor ring use the text colour
    filmIri: 0.25, // a faint extra thin-film shimmer on the wings (the material has its own)
    gain: 1,
    bloomIntro: 1.38,
    bloom: 0.81,
    bloomRadius: 0.55,
    bloomThreshold: 0.6,
    trailLife: 0.45,
    trailBlur: 0.35,
    dotCell: 5,
    numbers: 0.35,
    dotHalo: 0.7,
    dotGain: 1.6,
    dotGlow: 1,
    tint: '#ffe1f0',
    text: '#f6e4ee',
  },
}

// values Lauren asked for that must win over what's saved: applied once (per revision) on load
const REV = 20
const PLACE = { flyX: 0.53, restY: 0.405, flySpan: 0.45, textX: -20, orchidScale: 1, orchidX: 0.04, orchidY: -0.06 } // her latest placement (shared by both themes); text nudged 20px toward the centre
const FORCE = {
  light: { smearAmt: 0.07, flyDust: 0.15, iridescence: 2.4, flyWhite: 0.14, glowInner: '#f09aae', flyGlow: 1.79, flyHue: '#e48a9c', accent: '#b4466d', flyWarm: 0.65, bloom: 0.81, bloomThreshold: 0.55, orchidPrism: 5, hoverRipple: 1.5, ...PLACE }, // her tuned light look
  dark: { smearAmt: 0.07, flyDust: 0.15, hoverRipple: 1.5, startBg: '#0c050b', c1: '#2a0c24', c2: '#070f1a', c3: '#1d434a', c4: '#32183a', c5: '#1c0819', orchidInvert: 0, orchidSparkle: 0, orchidGmap: 0, orchidOpacity: 0.59, orchidBlur: 6, orchidPrism: 5, orchidTint: 0.53, orchidGlow: 0.74, orchidContrast: 4, orchidClarity: 0.16, gradMap: 0.75, flyHue: '#f29ab8', flyWarm: 0, accent: '#f6e4ee', g1: '#3b2a3e', g2: '#554652', g3: '#8e6a85', g4: '#ffffff', bloomIntro: 1.38, bloom: 0.81, ...PLACE }, // her tuned dark look
}

const pick = (o, keys) => Object.fromEntries(keys.filter((k) => o && k in o).map((k) => [k, o[k]]))
const readAll = () => {
  const now = localStorage.getItem(KEY)
  if (now) return JSON.parse(now)
  const src = MIGRATE.from.find((k) => localStorage.getItem(k))
  const old = JSON.parse((src && localStorage.getItem(src)) ?? '{}')
  // saves from before v8 also predate the current butterfly / text placement
  const older = src && src !== MIGRATE.from[0] ? ['flyX', 'restY', 'textX', 'textY'] : []
  const all = {}
  for (const theme of ['light', 'dark']) {
    if (!old[theme]) continue
    all[theme] = { ...old[theme] }
    for (const k of [...MIGRATE.reset[theme], ...older]) delete all[theme][k]
  }
  return all
}
const load = (theme) => {
  try {
    const all = readAll()
    // dark holds the shared position when the two disagree (it's the one tuned last)
    const forced = (all[theme]?._rev ?? 0) < REV ? FORCE[theme] : {}
    const { _rev, ...kept } = all[theme] ?? {}
    // a save holding the other theme's colours (an old bug wrote those) is no good
    const other = DEFAULTS[theme === 'light' ? 'dark' : 'light']
    const saved = kept.startBg === other.startBg ? {} : kept
    return { ...DEFAULTS[theme], ...saved, ...pick(all.dark, SHARED), ...forced }
  } catch {
    return { ...DEFAULTS[theme] }
  }
}
const save = (theme, v) => {
  try {
    // the first save under a new key may come from a page still running old values (a hot reload):
    // leave out the values this version resets, so the new defaults win on the next load
    const fresh = !localStorage.getItem(KEY)
    const all = readAll()
    if (fresh) v = Object.fromEntries(Object.entries(v).filter(([k]) => !MIGRATE.reset[theme].includes(k)))
    // a save from a page that hasn't applied this revision's forced values yet writes them instead
    if ((all[theme]?._rev ?? 0) < REV) v = { ...v, ...FORCE[theme] }
    all[theme] = { ...v, _rev: REV }
    const other = theme === 'light' ? 'dark' : 'light'
    all[other] = { ...(all[other] ?? {}), ...pick(v, SHARED) }
    localStorage.setItem(KEY, JSON.stringify(all))
  } catch {
    /* private mode: just don't persist */
  }
}

const n = (value, min, max, step = 0.01) => ({ value, min, max, step })

// the butterfly's trail + bloom: the same pipeline in both themes
const bloomControls = (v) => ({
  bloomIntro: { ...n(v.bloomIntro, 0, 3), label: 'bloom (intro)' },
  bloom: n(v.bloom, 0, 3),
  bloomRadius: { ...n(v.bloomRadius, 0, 1.5), label: 'bloom radius' },
  bloomThreshold: { ...n(v.bloomThreshold, 0, 1.5), label: 'bloom threshold' },
  trailLife: { ...n(v.trailLife, 0.05, 3), label: 'trail life (s)' },
  trailBlur: { ...n(v.trailBlur, 0, 2), label: 'trail blur' },
})

const schema = (v, light) => ({
  Layout: folder({
    flyX: { ...n(v.flyX, 0, 1, 0.005), label: 'butterfly x' },
    restY: { ...n(v.restY, 0, 1, 0.005), label: 'butterfly y' }, // was flyY (old saves don't carry over)
    flySpan: { ...n(v.flySpan, 0.2, 1, 0.005), label: 'butterfly size' }, // was flySize (old saves don't carry over)
    textX: { ...n(v.textX, -800, 200, 1), label: 'text x (px)' },
    textY: { ...n(v.textY, -100, 500, 1), label: 'text y (px)' },
  }),
  Hover: folder({
    smearAmt: { ...n(v.smearAmt, 0, 0.4, 0.005), label: 'smear' },
    hoverRipple: { ...n(v.hoverRipple, 0, 3), label: 'ripple' },
    hoverDither: { ...n(v.hoverDither, 0, 1.5), label: 'dither' },
    ditherSize: { ...n(v.ditherSize, 0.02, 0.4, 0.005), label: 'dither size' },
    hoverLife: { ...n(v.hoverLife, 0.2, 3), label: 'settle (s)' },
    brushSize: { ...n(v.brushSize, 0.3, 4), label: 'brush size' },
  }),
  Motion: folder({
    cursorLag: { ...n(v.cursorLag, 0, 0.95, 0.01), label: 'cursor lag' },
    parallax: { ...n(v.parallax, 0, 3), label: 'parallax' },
  }),
  Accent: folder({ accent: { value: v.accent, label: 'accent' } }),
  Intro: folder({ startBg: { value: v.startBg, label: 'start bg' } }),
  Gradient: folder({
    c1: { value: v.c1, label: light ? 'left' : 'top left' },
    c2: { value: v.c2, label: light ? 'heart' : 'bottom left' },
    c3: { value: v.c3, label: light ? 'bottom' : 'top right' },
    c4: { value: v.c4, label: light ? 'right' : 'bottom right' },
    c5: { value: v.c5, label: light ? 'top' : 'centre' },
    spread: n(v.spread, 0.1, 1),
    warp: n(v.warp, 0, 1),
    vignette: n(v.vignette, 0, 1),
  }),
  Orchid: folder({
    orchidOpacity: { ...n(v.orchidOpacity, 0, 1.5), label: 'opacity' },
    orchidInvert: { ...n(v.orchidInvert, 0, 1), label: 'invert' },
    orchidGmap: { ...n(v.orchidGmap, 0, 1), label: 'gradient map' },
    orchidSparkle: { ...n(v.orchidSparkle, 0, 2), label: 'sparkle' },
    flowerRipple: { ...n(v.flowerRipple, 0, 4), label: 'ripple' },
    flowerRippleSpeed: { ...n(v.flowerRippleSpeed, 0, 4), label: 'ripple speed' },
    orchidBlur: { ...n(v.orchidBlur, 0, 48, 0.5), label: 'blur (px)' },
    orchidPrism: { ...n(v.orchidPrism, 0, 40, 0.5), label: 'prism (px)' },
    orchidTint: { ...n(v.orchidTint, 0, 1), label: 'bg tint' },
    orchidGlow: { ...n(v.orchidGlow, 0, 2), label: 'glow' },
    orchidContrast: { ...n(v.orchidContrast, 0.3, 4), label: 'contrast' },
    orchidClarity: { ...n(v.orchidClarity, 0, 4), label: 'clarity (edges)' },
    orchidScale: { ...n(v.orchidScale, 0.5, 2), label: 'scale' },
    orchidX: { ...n(v.orchidX, -0.5, 0.5), label: 'x' },
    orchidY: { ...n(v.orchidY, -0.5, 0.5), label: 'y' },
  }),
  Grade: folder({
    brightness: n(v.brightness, 0.3, 2),
    contrast: n(v.contrast, 0.3, 2),
    saturation: n(v.saturation, 0, 2.5),
    black: { ...n(v.black, 0, 0.5), label: 'black point' },
    white: { ...n(v.white, 0.5, 1.5), label: 'white point' },
    noise: { ...n(v.noise, 0, 1.5), label: 'grain' },
    dust: { ...n(v.dust, 0, 3), label: 'specks' }, // was `specks` (off now; old saves don't carry over)
  }),
  'Gradient map': folder({
    gradMap: { ...n(v.gradMap, 0, 1), label: 'amount' },
    g1: { value: v.g1, label: 'shadows' },
    g2: { value: v.g2, label: 'darks' },
    g3: { value: v.g3, label: 'lights' },
    g4: { value: v.g4, label: 'highlights' },
  }),
  Butterfly: folder(
    light
      ? {
          gain: { ...n(v.gain, 0, 2), label: 'opacity' },
          flyWhite: { ...n(v.flyWhite, 0, 1), label: 'whiteness' },
          iridescence: { ...n(v.iridescence, 0, 5), label: 'colour' },
          filmIri: { ...n(v.filmIri, 0, 1.5), label: 'iridescence' },
          softness: n(v.softness, 0, 1),
          flyGlow: { ...n(v.flyGlow, 0, 4), label: 'glow' },
          flyDust: { ...n(v.flyDust ?? 0.15, 0, 1), label: 'dust' },
          glowInner: { value: v.glowInner, label: 'glow colour' },
          flyHue: { value: v.flyHue, label: 'hue' },
          flyWarm: { ...n(v.flyWarm, 0, 1), label: 'hue amount' },
          ...bloomControls(v),
        }
      : { gain: n(v.gain, 0.3, 3), flyDust: { ...n(v.flyDust ?? 0.15, 0, 1), label: 'dust' }, flyHue: { value: v.flyHue, label: 'hue' }, flyWarm: { ...n(v.flyWarm, 0, 1), label: 'hue amount' }, filmIri: { ...n(v.filmIri, 0, 1.5), label: 'iridescence' }, ...bloomControls(v) },
  ),
  Dots: folder({
    dotCell: { ...n(v.dotCell, 3, 16, 0.5), label: 'cell (px)' }, // renamed from `cell` so old saves (7px) don't carry over
    dotGain: { ...n(v.dotGain, 0, 3), label: 'brightness' },
    dotGlow: { ...n(v.dotGlow, 0, 3), label: 'haze' },
    dotHalo: { ...n(v.dotHalo, 0, 2), label: 'dot glow' },
    numbers: { ...n(v.numbers, 0, 1), label: 'digits (share)' },
    tint: { value: v.tint, label: 'colour' },
  }),
  Type: folder({ text: { value: v.text, label: 'text' } }),
})

// what every visitor sees: fixed, so nothing saved in a browser can change the homepage
const FINAL = Object.fromEntries(['light', 'dark'].map((t) => [t, { ...DEFAULTS[t], ...FORCE[t], points: POINTS[t] }]))

/**
 * The panel for `theme`. Returns its live values, and a ref (complete, with `points`) for the renderer.
 * Without `tuning` (the homepage) those are always the theme's final values, and nothing is saved.
 */
export function useBloomTune(theme, { onReplay, tuning }) {
  const light = theme === 'light'
  const ref = useRef(null)
  // whose values the panel holds right now: unknown at first, as it keeps the last ones from before a page change
  const shown = useRef(null)
  const replay = useRef(onReplay)
  replay.current = onReplay

  const [values, rawSet] = useControls(() => schema(load(theme), light), [light])
  // leva throws on keys it hasn't registered (each theme has a few controls of its own)
  const set = useRef(null)
  set.current = (next) => rawSet(Object.fromEntries(Object.entries(next).filter(([key]) => key in values)))

  useControls(
    'Tools',
    {
      replay: button(() => replay.current?.()),
      'copy values': button(() => {
        const { points: _points, ...v } = ref.current
        navigator.clipboard?.writeText(JSON.stringify({ [shown.current]: v }, null, 2))
      }),
      'reset theme': button(() => set.current(DEFAULTS[shown.current])),
    },
    { order: 1 },
  )

  // keep what's tuned (before the switch below, so a theme change never saves the old values under the new theme)
  useEffect(() => {
    if (tuning && shown.current === theme) save(theme, values)
  }, [theme, values, tuning])
  useEffect(() => {
    if (shown.current !== theme) {
      shown.current = theme
      set.current(load(theme))
    }
  }, [theme])

  // a theme switch: the panel still holds the old theme's values for a render or two, and drawing
  // those under the new theme is the flash. So until the panel has caught up (its colours match the
  // new theme's saved ones, or it has updated twice since), draw the new theme's saved values directly.
  const fresh = useMemo(() => load(theme), [theme])
  const sync = useRef({ theme, ok: false, seen: values, changes: 0 })
  if (sync.current.theme !== theme) sync.current = { theme, ok: false, seen: values, changes: 0 }
  if (!sync.current.ok) {
    if (values !== sync.current.seen) {
      sync.current.seen = values
      sync.current.changes++
    }
    const same = (a, b) => String(a).toLowerCase() === String(b).toLowerCase()
    const matches = ['startBg', 'c1', 'c3', 'text'].every((k) => !(k in fresh) || !(k in values) || same(values[k], fresh[k]))
    if (matches || sync.current.changes >= 2) sync.current.ok = true
  }
  const v = !tuning ? FINAL[theme] : sync.current.ok ? { ...DEFAULTS[theme], ...values, points: POINTS[theme] } : { ...fresh, points: POINTS[theme] }
  ref.current = v
  return [v, ref]
}
