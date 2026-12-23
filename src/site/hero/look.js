// Every look value of the homepage hero, one set per theme: colours, glow, grain, layout and motion.
// Light is matched to the "Bloom" poster (blown-out white butterfly, ghost of a flower in pink and cream
// haze, grain and specks); dark to the "Stars can't shine" lilies, with the flower kept as pale and
// see-through as the butterfly. To try other values, open the homepage with ?tune (BloomPanel.jsx).

// where the five gradient colours sit (uv, y up); fixed per theme, the panel sets their colours
const POINTS = {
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

const LOOKS = {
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

export const LOOK = {
  light: { ...LOOKS.light, points: POINTS.light },
  dark: { ...LOOKS.dark, points: POINTS.dark },
}
