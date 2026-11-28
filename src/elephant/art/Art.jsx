import { useLayoutEffect, useRef } from 'react'
import * as A from './assets'
import { COLORS } from '../model'

/** One of the Figma SVGs, drawn inline so currentColor and per-piece classes work */
export function Svg({ art, className = '', style, label, svgRef }) {
  return (
    <svg
      ref={svgRef}
      viewBox={art.viewBox}
      fill="none"
      className={className}
      style={style}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
      dangerouslySetInnerHTML={{ __html: art.body }}
    />
  )
}

const CARD = { elephant: A.elephantCard, gorilla: A.gorillaCard, bear: A.bearCard }
const MINI = { elephant: A.elephantMini, gorilla: A.gorillaCard, bear: A.bearCard }
const SHEET = { elephant: A.elephantSheet, gorilla: A.gorillaCard, bear: A.bearCard }

// the order pieces fill in as bites are eaten: head first, legs last
const FILL_ORDER = [
  'p-Head',
  'p-Vector',
  'p-Subtract_2',
  'p-Neck',
  'p-Rectangle9',
  'p-Rectangle7',
  'p-Back',
  'p-Rectangle8',
  'p-Legs',
  'p-Subtract',
  'p-Ellipse15',
]
const rank = (el) => {
  const i = FILL_ORDER.indexOf(el.getAttribute('class'))
  return i < 0 ? FILL_ORDER.length : i
}

/**
 * The animal on a card, in that elephant's accent colour. With `progress` (0–1) it's a progress
 * indicator: each piece turns solid as its share of bites is eaten; the rest stay faded.
 */
export function AnimalArt({ style = 'elephant', color = 'tan', size = 'card', className = '', progress }) {
  const set = size === 'mini' ? MINI : size === 'sheet' ? SHEET : CARD
  const ref = useRef(null)
  useLayoutEffect(() => {
    const root = ref.current?.firstElementChild
    if (progress == null || !root) return
    const pieces = [...root.children].sort((a, b) => rank(a) - rank(b))
    const n = pieces.length
    const p = Math.max(0, Math.min(1, progress))
    // any progress shows at least one piece; only a finished animal is fully solid
    const solid = p >= 1 ? n : p <= 0 ? 0 : Math.min(n - 1, Math.max(1, Math.round(p * n)))
    root.style.opacity = '1'
    pieces.forEach((el, i) => {
      el.style.opacity = i < solid ? '1' : '0.35'
    })
  }, [progress, style, size])
  return (
    <Svg
      art={set[style] || set.elephant}
      svgRef={ref}
      className={`el-animal el-animal--${size} el-animal--${style} ${progress != null ? 'is-progress' : ''} ${className}`}
      style={{ color: COLORS[color]?.accent }}
    />
  )
}

/** share of an elephant's bites that are eaten */
export const eatenShare = (e) => (e.bites.length ? e.bites.filter((b) => b.done).length / e.bites.length : 0)

/** style picker thumbnails (full colour) */
export const STYLE_ICON = { elephant: A.logo, gorilla: A.gorillaIcon, bear: A.bearIcon }

const iconHistory = {
  viewBox: '0 0 24 24',
  body:
    '<circle cx="12" cy="12" r="8.5" fill="currentColor" opacity="0.2"/>' +
    '<path d="M3.5 12a8.5 8.5 0 1 0 2.49-6.01" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>' +
    '<path d="M3.5 3.5v4h4" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<path d="M12 7.5V12l3 2" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
}

export const Icon = {
  history: iconHistory,
  archive: A.iconArchive,
  archiveFill: A.iconArchiveFill,
  back: A.iconBack,
  plus: A.iconPlus,
  groups: A.iconGroups,
  home: A.iconHome,
  more: A.iconMore,
  chevron: A.iconChevronRight,
  mic: A.iconMic,
  close: A.iconClose,
  upload: A.iconUpload,
  ai: A.iconAi,
  play: A.iconPlay,
  pin: A.iconPin,
}

export { A as assets }
