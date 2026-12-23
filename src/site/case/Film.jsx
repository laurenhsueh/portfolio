import { useEffect, useRef, useState } from 'react'

const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** True while `ref` is on screen. */
export function useOnScreen(ref, threshold = 0.1) {
  const [on, setOn] = useState(false)
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setOn(e.isIntersecting), { threshold })
    io.observe(ref.current)
    return () => io.disconnect()
  }, [ref, threshold])
  return on
}

/** Pause and replay, for anything that moves on its own. They show on hover or keyboard focus, and
    always on touch screens, which can't hover. */
export function Controls({ playing, onToggle, onReplay, what }) {
  return (
    <div className="k-controls">
      <button type="button" onClick={onReplay} aria-label={`Replay ${what}`}>
        <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
          <path className="is-line" d="M3.2 6.200a5.200 5.200 0 1 1-.3 3.100M3 2.800v3.600h3.600" />
        </svg>
      </button>
      <button type="button" onClick={onToggle} aria-label={`${playing ? 'Pause' : 'Play'} ${what}`}>
        <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
          {playing ? <path d="M4 3h3v10H4zM9 3h3v10H9z" /> : <path d="M4.500 2.500 13 8l-8.500 5.500z" />}
        </svg>
      </button>
    </div>
  )
}

/** The opening video: plays by itself, muted and looping, whenever it's on screen. The poster is its
    first frame, so it starts without a jump. */
export function Film({ src, poster, label }) {
  const root = useRef(null)
  const video = useRef(null)
  const [wanted, setWanted] = useState(() => !still())
  const onScreen = useOnScreen(root)
  useEffect(() => {
    const v = video.current
    if (wanted && onScreen) v.play().catch(() => {})
    else v.pause()
  }, [wanted, onScreen])
  const replay = () => {
    video.current.currentTime = 0
    setWanted(true)
  }
  return (
    <div className="k-film" ref={root}>
      <video ref={video} src={src} poster={poster} muted loop playsInline preload="auto" aria-label={label} />
      <Controls playing={wanted} onToggle={() => setWanted((w) => !w)} onReplay={replay} what="video" />
    </div>
  )
}
