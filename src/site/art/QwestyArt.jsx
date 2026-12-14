import { useEffect, useRef, useState } from 'react'

/**
 * Qwesty's Work card art. Static: a laptop showing the top of the Qwesty website, tilted in 3D,
 * with the toy (product render) floating on its left, on a warm yellow-peach gradient with a drop
 * shadow under the laptop. On hovering the card: the toy greys out and shrinks, the laptop steps forward, and the
 * website scrolls slowly through the screen (and glides back up when the pointer leaves).
 *
 * The laptop is laid out at a fixed design size (680 × MON_H) and scaled to the art by --fit.
 */
const ART = '/case-studies/qwesty/art/'
const MON_H = 452 // lid + deck, at design size

export default function QwestyArt() {
  const rootRef = useRef(null)
  const [fit, setFit] = useState(0.5)
  const [active, setActive] = useState(false)

  // fit the laptop to the art: half its height, capped by width (sized for a 4:3 box) so it
  // doesn't overflow sideways in taller cards like the square Work cards
  useEffect(() => {
    const el = rootRef.current
    const ro = new ResizeObserver(([e]) => {
      const { width, height } = e.contentRect
      setFit(Math.min(height * 0.5, width * 0.375) / MON_H)
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // hover is on the whole Work card, not just the art
  useEffect(() => {
    const card = rootRef.current?.closest('.work-card, .wk-link')
    if (!card || !matchMedia('(hover: hover)').matches) return
    const on = () => setActive(true)
    const off = () => setActive(false)
    card.addEventListener('mouseenter', on)
    card.addEventListener('mouseleave', off)
    return () => {
      card.removeEventListener('mouseenter', on)
      card.removeEventListener('mouseleave', off)
    }
  }, [])

  return (
    <div className={`qa${active ? ' is-active' : ''}`} ref={rootRef} aria-hidden="true">
      <img className="qa-toy" src={`${ART}toy-product5.webp`} alt="" width="615" height="1194" />
      <div className="qa-stage" style={{ '--fit': fit }}>
        <div className="qa-monitor">
          <div className="qa-screen">
            <img className="qa-site" src={`${ART}site-full.jpg`} alt="" width="900" height="3743" />
          </div>
        </div>
        <div className="qa-deck">
          <span className="qa-notch" />
        </div>
      </div>
    </div>
  )
}
