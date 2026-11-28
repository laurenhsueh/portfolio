import { useState } from 'react'

/**
 * Before/after slider: `after` sits on top, clipped to the right of the handle.
 * Drag anywhere on it, or use the (visually hidden) range input with the keyboard.
 */
export default function Compare({ before, after, beforeLabel, afterLabel, label, className = '' }) {
  const [pos, setPos] = useState(50)

  const fromPointer = (e) => {
    const r = e.currentTarget.getBoundingClientRect()
    setPos(Math.min(100, Math.max(0, ((e.clientX - r.left) / r.width) * 100)))
  }

  return (
    <figure className={`compare ${className}`} data-reveal>
      <div
        className="compare-stage"
        style={{ '--pos': `${pos}%` }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          fromPointer(e)
        }}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) fromPointer(e)
        }}
      >
        <div className="compare-layer">{before}</div>
        <div className="compare-layer compare-after" aria-hidden="true">
          {after}
        </div>
        <div className="compare-handle" aria-hidden="true">
          <span>‹ ›</span>
        </div>
        <span className="compare-tag is-before">{beforeLabel}</span>
        <span className="compare-tag is-after">{afterLabel}</span>
        <input
          className="compare-range"
          type="range"
          min="0"
          max="100"
          value={Math.round(pos)}
          onChange={(e) => setPos(Number(e.target.value))}
          aria-label={`${label}. Slide to compare ${beforeLabel} and ${afterLabel}.`}
        />
      </div>
      {label && <figcaption className="cs-phones-label">{label}</figcaption>}
    </figure>
  )
}
