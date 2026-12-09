// The breakdown's timeline: a video player bar for each part of the video. The part's own section is
// highlighted in red, and dragging anywhere on the bar jumps the video there.
// YouTube plays in an embedded player that can seek. Instagram and TikTok embeds can't be told to jump to a
// time, so for those the bar flips through the frames Motif sampled from the video.
import { useCallback, useEffect, useRef, useState } from 'react'
import { youtubeId } from './api'
import { Icon, mmss } from './ui'

let ytReady
/** Loads YouTube's player API once. */
function loadYouTube() {
  if (window.YT?.Player) return Promise.resolve(window.YT)
  if (!ytReady)
    ytReady = new Promise((resolve, reject) => {
      const prev = window.onYouTubeIframeAPIReady
      window.onYouTubeIframeAPIReady = () => {
        prev?.()
        resolve(window.YT)
      }
      const s = Object.assign(document.createElement('script'), {
        src: 'https://www.youtube.com/iframe_api',
        async: true,
      })
      s.onerror = () => {
        ytReady = null
        reject(new Error("YouTube's player didn't load."))
      }
      document.head.appendChild(s)
    })
  return ytReady
}

function YouTubePlayer({ id, start, seekTo, onTime, onError, title }) {
  const box = useRef(null)
  const player = useRef(null)

  useEffect(() => {
    let dead = false
    let timer
    loadYouTube()
      .then((YT) => {
        if (dead) return
        const el = document.createElement('div')
        box.current.appendChild(el)
        player.current = new YT.Player(el, {
          videoId: id,
          host: 'https://www.youtube-nocookie.com',
          playerVars: { start: Math.floor(start), autoplay: 1, playsinline: 1, rel: 0, modestbranding: 1 },
          events: {
            onReady: (e) => {
              e.target.getIframe().title = title
              e.target.seekTo(start, true)
              e.target.playVideo()
              // report the playhead, so the bar follows the video
              timer = setInterval(() => {
                const t = player.current?.getCurrentTime?.()
                if (typeof t === 'number') onTime(t)
              }, 250)
            },
            onError: () => onError(),
          },
        })
      })
      .catch(onError)
    return () => {
      dead = true
      clearInterval(timer)
      player.current?.destroy?.()
      player.current = null
    }
  }, [id]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (seekTo) player.current?.seekTo?.(seekTo.t, true)
  }, [seekTo])

  return <div className="m-player" ref={box} />
}

/** The draggable bar. Keyboard: arrows move 1s (shift: 5s), Home/End jump to the ends. */
export function Scrubber({ duration, start, end, value, onChange, label }) {
  const track = useRef(null)
  const dur = Math.max(duration || 0, 0.1)
  const pct = (t) => `${Math.min(Math.max(t / dur, 0), 1) * 100}%`

  const at = (e) => {
    const r = track.current.getBoundingClientRect()
    return Math.min(Math.max((e.clientX - r.left) / r.width, 0), 1) * dur
  }
  const onPointerDown = (e) => {
    if (e.button !== 0) return
    e.currentTarget.setPointerCapture(e.pointerId)
    onChange(at(e))
  }
  const onPointerMove = (e) => e.currentTarget.hasPointerCapture(e.pointerId) && onChange(at(e))
  const onKeyDown = (e) => {
    const step = e.shiftKey ? 5 : 1
    const next = {
      ArrowRight: value + step,
      ArrowUp: value + step,
      ArrowLeft: value - step,
      ArrowDown: value - step,
      Home: 0,
      End: dur,
    }[e.key]
    if (next === undefined) return
    e.preventDefault()
    onChange(Math.min(Math.max(next, 0), dur))
  }
  const inPart = value >= start && value <= end

  return (
    <div className="m-scrub">
      <div
        className="m-scrub-hit"
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={Math.round(dur)}
        aria-valuenow={Math.round(value)}
        aria-valuetext={`${mmss(value)} of ${mmss(dur)}${inPart ? ', in this part' : ''}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onKeyDown={onKeyDown}
      >
        <div className="m-scrub-track" ref={track}>
          <span className="m-scrub-played" style={{ width: pct(value) }} />
          <span className="m-scrub-part" style={{ left: pct(start), width: pct(Math.max(end - start, dur * 0.02)) }} />
          <span className="m-scrub-thumb" style={{ left: pct(value) }} />
        </div>
      </div>
      <div className="m-scrub-times">
        <span>{mmss(value)}</span>
        <span>
          This part: {mmss(start)}–{mmss(end)}
        </span>
        <span>{mmss(dur)}</span>
      </div>
    </div>
  )
}

/** The frame Motif sampled closest to time t. */
function nearestFrame(r, t) {
  let best = null
  for (const [i, ft] of Object.entries(r.frame_times || {})) {
    if (!r.frames?.[i]) continue
    if (best === null || Math.abs(ft - t) < Math.abs(r.frame_times[best] - t)) best = i
  }
  return best === null ? null : r.frames[best]
}

/**
 * A part's still frame plus its player bar. Only one part plays at a time: `playing` and `onPlay` come from the
 * breakdown, so starting one stops the others.
 */
export function PartMedia({ r, part, label, playing, onPlay }) {
  const dur = r.duration || Math.max(part.end, 1)
  const first = r.frame_times?.[part.frame] ?? part.start
  const [t, setT] = useState(first)
  const [seekTo, setSeekTo] = useState(null)
  const [failed, setFailed] = useState(false)
  const yt = r.platform === 'YouTube' && !failed ? youtubeId(r.url) : null

  const scrub = useCallback(
    (next) => {
      setT(next)
      if (playing && yt) setSeekTo({ t: next })
    },
    [playing, yt],
  )
  const frame = nearestFrame(r, t)

  return (
    <figure className="m-frame">
      <div className="m-thumb m-media">
        {playing && yt ? (
          <YouTubePlayer
            id={yt}
            start={t}
            seekTo={seekTo}
            onTime={setT}
            onError={() => setFailed(true)}
            title={`${r.title}, ${label}`}
          />
        ) : (
          <>
            {frame && <img src={`data:image/jpeg;base64,${frame}`} alt={`Frame at ${mmss(t)}`} />}
            {yt && (
              <button type="button" className="m-play" onClick={onPlay} aria-label={`Play ${label} from ${mmss(t)}`}>
                <Icon name="play" size={24} filled />
              </button>
            )}
          </>
        )}
      </div>
      <Scrubber
        duration={dur}
        start={part.start}
        end={part.end}
        value={t}
        onChange={scrub}
        label={`${label} timeline`}
      />
      {!yt && (
        <p className="m-hint">
          {failed ? 'The video can’t play here. ' : `${r.platform} doesn’t allow playing here. `}
          Drag to flip through frames.
        </p>
      )}
    </figure>
  )
}
