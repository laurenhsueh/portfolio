import { useEffect, useRef, useState } from 'react'
import { PHONE, isSlow } from '../hooks/connection'
import { useOnScreen } from '../hooks/useOnScreen'
import { prefersReducedMotion } from '../hooks/useReducedMotion'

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

/** Turns a video's sound on and off. It's muted until you ask, and pressing it starts a paused video. */
export function Sound({ video, loud, setLoud, onPlay }) {
  return (
    <button
      type="button"
      className="k-sound"
      aria-pressed={loud}
      onClick={() => {
        video.current.muted = loud // set here too, so the browser counts it as your click
        setLoud(!loud)
        onPlay()
      }}
    >
      <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
        <path d="M2 6h2.500L8 3v10L4.500 10H2z" />
        {loud ? (
          <path className="is-line" d="M10.200 6a3 3 0 0 1 0 4M12.200 4.200a5.500 5.500 0 0 1 0 7.600" />
        ) : (
          <path className="is-line" d="M10.500 6.500l3 3M13.500 6.500l-3 3" />
        )}
      </svg>
      {loud ? 'Mute' : 'Play sound'}
    </button>
  )
}

/** The opening video: plays by itself, muted and looping, whenever it's on screen. The poster is its
    first frame, so it starts without a jump. On a slow connection it waits for you to press play. With `sound`, a button turns its audio on. */
export function Film({ src, phone, poster, label, sound }) {
  const root = useRef(null)
  const video = useRef(null)
  const [wanted, setWanted] = useState(() => !prefersReducedMotion() && !isSlow())
  const [loud, setLoud] = useState(false)
  const onScreen = useOnScreen(root, 0.1)
  useEffect(() => {
    const v = video.current
    if (wanted && onScreen) v.play().catch((e) => e.name === 'NotAllowedError' && setWanted(false))
    else v.pause()
  }, [wanted, onScreen])
  const replay = () => {
    video.current.currentTime = 0
    setWanted(true)
  }
  return (
    <div className="k-film" ref={root}>
      <video
        ref={video}
        src={(PHONE && phone) || src}
        poster={poster}
        muted={!loud}
        loop
        playsInline
        preload={wanted ? 'auto' : 'none'}
        aria-label={label}
      />
      <Controls playing={wanted} onToggle={() => setWanted((w) => !w)} onReplay={replay} what="video" />
      {sound && <Sound video={video} loud={loud} setLoud={setLoud} onPlay={() => setWanted(true)} />}
    </div>
  )
}
