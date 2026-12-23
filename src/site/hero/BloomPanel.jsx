import { useEffect } from 'react'
import { button, folder, LevaPanel, useControls, useCreateStore } from 'leva'
import { LOOK } from './look'

// The hero's tuning panel: open the homepage with ?tune. It's only downloaded then. Changes are kept in this
// browser, and "copy values" puts them on the clipboard as JSON, ready to go into look.js for everyone.
const KEY = 'lh-bloom-tune'

const read = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY)) ?? {}
  } catch {
    return {}
  }
}
const keep = (theme, values) => {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...read(), [theme]: values }))
  } catch {
    /* private mode: just don't keep them */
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
      : {
          gain: n(v.gain, 0.3, 3),
          flyDust: { ...n(v.flyDust ?? 0.15, 0, 1), label: 'dust' },
          flyHue: { value: v.flyHue, label: 'hue' },
          flyWarm: { ...n(v.flyWarm, 0, 1), label: 'hue amount' },
          filmIri: { ...n(v.filmIri, 0, 1.5), label: 'iridescence' },
          ...bloomControls(v),
        },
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

/** Give it a `key` per theme, so each one starts from its own values. */
export default function BloomPanel({ theme, onChange, onReplay }) {
  const light = theme === 'light'
  const store = useCreateStore()
  const [values, set] = useControls(() => schema({ ...LOOK[theme], ...read()[theme] }, light), { store })
  useControls(
    'Tools',
    {
      replay: button(() => onReplay()),
      'copy values': button(() => navigator.clipboard?.writeText(JSON.stringify({ [theme]: read()[theme] }, null, 2))),
      'reset theme': button(() => set(Object.fromEntries(Object.keys(values).map((k) => [k, LOOK[theme][k]])))),
    },
    { order: 1 },
    { store },
  )
  useEffect(() => {
    keep(theme, values)
    onChange({ theme, values: { ...LOOK[theme], ...values } })
  }, [theme, values, onChange])
  return (
    <LevaPanel store={store} collapsed titleBar={{ title: `Bloom · ${theme} · tune`, position: { x: 0, y: 84 } }} />
  )
}
