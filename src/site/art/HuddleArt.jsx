import { useEffect, useRef, useState } from 'react'

/**
 * Huddle's Work card art: the Blender product render (phone on concrete, McCarthy light),
 * rendered from mccarthy.blend with CAM Hero at frame 1. On hovering the card, the screen
 * animation (CAM UI, 450 frames at 30 fps) plays over it from the start; frame 1 of the video is
 * the same picture as the still, so it starts without a jump. On leave it fades back to the still.
 *
 * The video only loads once the card is near the screen, and never for touch or reduced motion.
 * The earlier CSS-built phone mockup with the tap-through lives in git history.
 */
const SRC = '/case-studies/huddle/art/hero-render.webp'
const VIDEO = '/case-studies/huddle/art/hover.mp4'

export default function HuddleArt() {
  const rootRef = useRef(null)
  const videoRef = useRef(null)
  const [load, setLoad] = useState(false)
  const [playing, setPlaying] = useState(false)

  // load the video when the card comes near the screen (mouse + full motion only)
  useEffect(() => {
    const el = rootRef.current
    if (!el || !matchMedia('(hover: hover) and (pointer: fine)').matches) return
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setLoad(true)
          io.disconnect()
        }
      },
      { rootMargin: '50% 0px 50% 0px' },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  // hover is on the whole Work card, not just the art
  useEffect(() => {
    if (!load) return
    const card = rootRef.current?.closest('.work-card, .wk-link')
    const v = videoRef.current
    if (!card || !v) return
    let hovered = false
    const on = () => {
      hovered = true
      v.currentTime = 0
      v.play().catch(() => {})
    }
    const off = () => {
      hovered = false
      setPlaying(false)
      // left before it ever showed: no fade to wait for, so stop it now
      if (!v.classList.contains('is-on')) {
        v.pause()
        v.currentTime = 0
      }
    }
    const shown = () => hovered && setPlaying(true)
    // once faded out, rewind so the next hover starts on the still's frame
    const rewind = (e) => {
      if (e.propertyName === 'opacity' && !hovered) {
        v.pause()
        v.currentTime = 0
      }
    }
    card.addEventListener('mouseenter', on)
    card.addEventListener('mouseleave', off)
    v.addEventListener('playing', shown)
    v.addEventListener('transitionend', rewind)
    return () => {
      card.removeEventListener('mouseenter', on)
      card.removeEventListener('mouseleave', off)
      v.removeEventListener('playing', shown)
      v.removeEventListener('transitionend', rewind)
    }
  }, [load])

  return (
    <div className="ha-art" ref={rootRef}>
      <img className="ha-hero" src={SRC} alt="" width="1600" height="1600" loading="lazy" decoding="async" />
      {load && (
        <video
          ref={videoRef}
          className={`ha-video${playing ? ' is-on' : ''}`}
          src={VIDEO}
          muted
          loop
          playsInline
          preload="auto"
          aria-hidden="true"
          tabIndex={-1}
        />
      )}
    </div>
  )
}
