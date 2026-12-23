import { useEffect, useRef, useState } from 'react'
import { isSlow } from '../hooks/connection'
import { prefersReducedMotion } from '../hooks/useReducedMotion'

/**
 * Work card art made of a Blender still with a hover video: hovering the card plays the video over
 * the still from the start, and leaving fades back. Frame 1 of the video must be the same picture
 * as the still, so it starts without a jump. Used by HuddleArt and ElephantArt.
 *
 * `quick` fades the video in faster, for clips whose action starts right away.
 *
 * `pan` (optional) moves the crop sideways as the video plays, for wide clips in a narrower card:
 * [[seconds, x%], ...] with x as in object-position (0 = left edge in view, 100 = right edge). It eases
 * between the points and holds the last one.
 *
 * The video only loads once the card is near the screen, and never for touch, reduced motion or a slow connection.
 */
export default function HoverVideoArt({ still, video, quick = false, pan = null }) {
  const rootRef = useRef(null)
  const videoRef = useRef(null)
  const [load, setLoad] = useState(false)
  const [playing, setPlaying] = useState(false)

  // load the video when the card comes near the screen (mouse + full motion only)
  useEffect(() => {
    const el = rootRef.current
    if (!el || !matchMedia('(hover: hover) and (pointer: fine)').matches) return
    if (prefersReducedMotion() || isSlow()) return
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
    // pan: follow the video's time every frame while it plays
    let raf = 0
    const panAt = (t) => {
      const i = pan.findIndex(([s]) => s > t)
      if (i === 0) return pan[0][1]
      if (i < 0) return pan[pan.length - 1][1]
      const [s0, x0] = pan[i - 1]
      const [s1, x1] = pan[i]
      const u = (t - s0) / (s1 - s0)
      return x0 + (x1 - x0) * u * u * (3 - 2 * u)
    }
    const step = () => {
      v.style.objectPosition = `${panAt(v.currentTime)}% 50%`
      raf = requestAnimationFrame(step)
    }
    const panStart = () => {
      if (!pan || raf) return
      raf = requestAnimationFrame(step)
    }
    const panStop = () => {
      cancelAnimationFrame(raf)
      raf = 0
    }
    if (pan) v.style.objectPosition = `${panAt(0)}% 50%`
    v.addEventListener('play', panStart)
    v.addEventListener('pause', panStop)
    const shown = () => hovered && setPlaying(true)
    // once faded out, rewind so the next hover starts on the still's frame
    const rewind = (e) => {
      if (e.propertyName === 'opacity' && !hovered) {
        v.pause()
        v.currentTime = 0
        if (pan) v.style.objectPosition = `${panAt(0)}% 50%`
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
      v.removeEventListener('play', panStart)
      v.removeEventListener('pause', panStop)
      panStop()
    }
  }, [load, pan])

  return (
    <div className="ha-art" ref={rootRef}>
      <img className="ha-hero" src={still} alt="" width="1600" height="1600" loading="lazy" decoding="async" />
      {load && (
        <video
          ref={videoRef}
          className={`ha-video${quick ? ' is-quick' : ''}${playing ? ' is-on' : ''}`}
          src={video}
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
