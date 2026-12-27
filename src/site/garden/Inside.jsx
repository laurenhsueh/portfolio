import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useReducedMotion } from '../hooks/useReducedMotion'
import { isPlainClick, navigate } from '../hooks/useHashRoute'
import { Controls, Sound } from '../case/Film'
import { fit, measure, mod, place, rest } from './cards'
import { isArriving, land, zoomOut } from './zoom'
import { canDraw3D } from './canDraw3D'
import { clamp } from './windows'

/**
 * Inside a garden project. Three or more pictures are a carousel turning in 3D: the front one is sharp,
 * and the ones beside it bend toward you, blurred and dim, until the arrows (or a click, or a swipe) bring one
 * round. Two pictures just sit side by side. The project's name is bottom left, its story bottom right,
 * and there's nothing else but a way out.
 * Coming from the garden, the picture you clicked grows into the first one, and closing it sends it back (zoom.js).
 */
const TURN_MS = 850
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)

/** Something you can use, not just look at: a page drawn at its own size and scaled to fit. */
function Live({ app, name, width }) {
  const k = width / app.show[2]
  const [x, y] = app.show
  const frame = useRef(null)
  // the pointer is the app's while it's over it, so the app says where it is (demo.js) and the site's
  // cursor keeps following, with its ring over anything you can click
  useEffect(() => {
    const on = ({ source, data }) => {
      if (source !== frame.current?.contentWindow || !data?.pointer) return
      const r = frame.current.getBoundingClientRect()
      const [px, py] = data.pointer
      const detail = {
        x: r.left + (px * r.width) / app.page[0],
        y: r.top + (py * r.height) / app.page[1],
        link: !!data.link,
      }
      dispatchEvent(new CustomEvent('site-cursor', { detail }))
    }
    addEventListener('message', on)
    return () => removeEventListener('message', on)
  }, [app])
  return (
    <div className="cube-live">
      <iframe
        ref={frame}
        // the still picture behind it can go once it's here
        onLoad={(e) => e.currentTarget.closest('.card').classList.add('is-live')}
        src={app.src}
        sandbox="allow-scripts"
        title={`${name}, interactive`}
        width={app.page[0]}
        height={app.page[1]}
        style={{ transform: `scale(${k}) translate(${-x}px, ${-y}px)` }}
      />
    </div>
  )
}

const describe = (p) => p.alt ?? `${p.name}. ${p.note}`

function Clip({ picture, reduced }) {
  const video = useRef(null)
  const [playing, setPlaying] = useState(!reduced)
  const [loud, setLoud] = useState(false)
  useEffect(() => {
    // refused (low power mode): the button says play, so a tap starts it
    if (playing) video.current.play().catch((e) => e.name === 'NotAllowedError' && setPlaying(false))
    else video.current.pause()
  }, [playing])
  return (
    <>
      <video
        ref={video}
        src={picture.clip}
        poster={picture.src}
        muted={!loud}
        loop
        playsInline
        preload="auto"
        aria-label={describe(picture)}
      />
      <Controls
        playing={playing}
        onToggle={() => setPlaying((v) => !v)}
        onReplay={() => {
          video.current.currentTime = 0
          setPlaying(true)
        }}
        what="video"
      />
      {!picture.silent && <Sound video={video} loud={loud} setLoud={setLoud} onPlay={() => setPlaying(true)} />}
    </>
  )
}

/** Everything on a card: the picture, or the video or live app on top of it. */
function Face({ picture: p, width, shown, live, reduced, soft, near = true }) {
  return (
    <>
      <img
        src={near ? p.src : p.small}
        alt={shown ? describe(p) : ''}
        style={p.cut ? undefined : { backgroundImage: `url(${p.small})` }}
      />
      {/* out of focus toward the far edge: blurred copies fading in across it */}
      {soft && [1, 2].map((n) => <img key={n} className={`soft is-${n}`} src={p.small} alt="" />)}
      {live && p.app && <Live app={p.app} name={p.name} width={width} />}
      {live && p.clip && <Clip picture={p} reduced={reduced} />}
    </>
  )
}
const shape = (p, more = '') => `card${more}${p.round ? ' is-round' : ''}${p.cut ? ' is-cut' : ''}`

/** A whole web page: it stays in the middle, you scroll down through it, and the line says how far you are. */
function Page({ picture: p, room, mark, pageRef }) {
  const [{ left, top, width, height, tall }] = rest([p], room)
  const [pw, ph] = p.page.size
  const shown = tall / ((width * ph) / pw) // how much of it you can see at once
  useEffect(() => {
    const el = pageRef.current
    const read = () => {
      const k = clamp(el.scrollTop / Math.max(1, el.scrollHeight - el.clientHeight), [0, 1])
      mark.current?.style.setProperty('stroke-dashoffset', -k * (1 - shown))
    }
    read()
    el.addEventListener('scroll', read, { passive: true })
    return () => el.removeEventListener('scroll', read)
  }, [pageRef, mark, shown])
  return (
    <div
      ref={pageRef}
      className="card is-front is-page"
      style={{ left, top, width, height: tall }}
      tabIndex={0}
      role="region"
      aria-label={`${describe(p)} Scroll to see all of it.`}
    >
      <img src={p.src} alt="" style={{ height, backgroundImage: `url(${p.small})` }} />
      <img src={p.page.src} alt={describe(p)} style={{ height: (width * ph) / pw }} />
    </div>
  )
}

/** One or two pictures, all in full view. */
function Still({ pictures, room, reduced }) {
  return rest(pictures, room).map(({ left, top, width, height }, i) => {
    const p = pictures[i]
    return (
      <figure key={p.id} className="still" style={{ left, top, width }}>
        <div className={shape(p, i ? '' : ' is-front')} style={{ height }}>
          <Face picture={p} width={width} shown live reduced={reduced} />
        </div>
        {pictures.length > 1 && <figcaption>{p.name}</figcaption>}
      </figure>
    )
  })
}

/** Three or more: turns to `at`, moving every card a frame at a time. */
function Carousel({ pictures, room, reduced, at, go, onDone, mark, starts }) {
  const box = useRef(null)
  const pos = useRef(at)
  const [moving, setMoving] = useState(false)
  const total = pictures.length

  useLayoutEffect(() => {
    const put = (p) => {
      pos.current = p
      for (const el of box.current.children) {
        const c = place(pictures, room, p, +el.dataset.n)
        if (starts && +el.dataset.n < 0) c.on *= clamp(-p * 2, [0, 1]) // fades in only once you go back past the first
        el.style.display = c.on > 0 ? '' : 'none'
        el.style.width = `${c.width}px`
        el.style.height = `${c.height}px`
        el.style.transform = `translate(-50%, -50%) translate3d(${c.x}px, 0, ${c.z}px) rotateY(${c.turn}deg)`
        el.style.opacity = c.on
        el.style.zIndex = c.order
        el.style.setProperty('--away', c.away.toFixed(3))
        el.style.setProperty('--out', p > +el.dataset.n ? 'to left' : 'to right') // which edge is the far one
        el.style.setProperty('--light', c.light.toFixed(3))
      }
      mark.current?.style.setProperty('stroke-dashoffset', -p / total - 0.012)
    }
    const from = pos.current
    if (from === at || reduced) {
      put(at)
      if (from !== at) onDone()
      return
    }
    setMoving(true)
    put(from)
    let id
    const start = performance.now()
    const ms = TURN_MS * (1 + 0.4 * (Math.abs(at - from) - 1))
    const tick = (t) => {
      const k = Math.min(1, Math.max(0, t - start) / ms)
      put(k === 1 ? at : from + (at - from) * ease(k))
      if (k < 1) id = requestAnimationFrame(tick)
      else {
        setMoving(false)
        onDone()
      }
    }
    id = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(id)
  }, [at, pictures, room, reduced, onDone, mark, total, starts])

  return (
    <div className="ring" ref={box} style={{ left: room.cx, top: room.top + room.high / 2, perspective: room.eye }}>
      {[-4, -3, -2, -1, 0, 1, 2, 3, 4].map((d) => {
        const n = at + d
        const p = pictures[mod(n, total)]
        return (
          <div
            key={n}
            data-n={n}
            className={shape(p, d ? '' : ' is-front')}
            aria-hidden={d !== 0}
            onClick={d ? () => go(d) : undefined}
          >
            <Face
              picture={p}
              width={fit(p.size, room).width}
              shown={d === 0}
              near={Math.abs(d) < 2}
              live={d === 0 && !moving}
              soft
              reduced={reduced}
            />
          </div>
        )
      })}
    </div>
  )
}

export default function Inside({ title, about, pictures, starts }) {
  const total = pictures.length
  const few = total < 3
  const page = pictures[0].page
  const [at, setAt] = useState(0) // counts up and down without wrapping, so it always goes the short way
  const [room, setRoom] = useState(() => measure({ name: title, about, pictures }))
  const [arrived] = useState(() => isArriving(location.pathname))
  const reduced = useReducedMotion()
  const root = useRef(null)
  const pageRef = useRef(null)
  const mark = useRef(null)
  const swipe = useRef(null)
  const swiped = useRef(false)
  const busy = useRef(false)
  const queued = useRef(0)
  const now = pictures[mod(at, total)]

  useEffect(() => {
    const on = () => setRoom(measure({ name: title, about, pictures }))
    addEventListener('resize', on)
    return () => removeEventListener('resize', on)
  }, [title, about, pictures])

  // the zoom from the garden stops exactly on the first picture: once that's drawn, the zoom's copy can go
  useEffect(() => {
    if (!arrived) return
    let off = false
    const img = root.current.querySelector('.is-front img')
    const done = () => requestAnimationFrame(() => requestAnimationFrame(() => !off && land(location.pathname)))
    img.decode().then(done, done)
    return () => (off = true)
  }, [arrived])

  const go = useCallback(
    (by) => {
      if (few) return
      if (busy.current) {
        queued.current = by // one more, once this turn is done
        return
      }
      busy.current = true
      setAt((n) => n + by)
    },
    [few],
  )
  const done = useCallback(() => {
    busy.current = false
    const more = queued.current
    queued.current = 0
    if (more) go(more)
  }, [go])

  // out again: the picture shrinks back into its window in the garden
  const close = useCallback(() => {
    if (reduced || !canDraw3D()) return navigate('/garden')
    let rect = root.current.querySelector('.is-front').getBoundingClientRect()
    let from = now
    if (page) {
      const { scrollTop, clientHeight, scrollHeight } = pageRef.current
      if (scrollTop > 2) from = { ...now, src: page.src, view: [scrollTop / clientHeight, scrollHeight / clientHeight] }
      else rect = new DOMRect(rect.x, rect.y, rect.width, (rect.width * now.size[1]) / now.size[0])
    }
    zoomOut({ href: location.pathname, now: from, rect })
  }, [reduced, now, page])

  useEffect(() => {
    const on = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const down = { ArrowDown: 0.15, ArrowUp: -0.15, PageDown: 0.9, PageUp: -0.9 }[e.key]
      if (page && down && !room.narrow && document.activeElement !== pageRef.current)
        pageRef.current.scrollBy({ top: down * room.high, behavior: 'smooth' })
      else if (e.key === 'ArrowRight') go(1)
      else if (e.key === 'ArrowLeft') go(-1)
      else if (e.key === 'Escape') close()
    }
    addEventListener('keydown', on)
    return () => removeEventListener('keydown', on)
  }, [go, close, page, room])

  return (
    <section
      ref={root}
      className={`inside${arrived ? ' is-arrived' : ''}`}
      aria-labelledby="inside-title"
      style={{ '--stage': `${room.stage}px` }}
      onDragStart={(e) => e.preventDefault()}
      // the wheel scrolls a page from anywhere, not just on top of it
      onWheel={(e) => {
        if (page && !room.narrow && !pageRef.current.contains(e.target)) pageRef.current.scrollTop += e.deltaY
      }}
    >
      <div
        className="cards"
        onPointerDown={(e) => {
          swiped.current = false
          swipe.current = [e.clientX, e.clientY]
        }}
        onPointerUp={(e) => {
          if (!swipe.current) return
          const dx = e.clientX - swipe.current[0]
          const dy = e.clientY - swipe.current[1]
          swipe.current = null
          if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy) * 1.3) return
          swiped.current = true
          go(dx < 0 ? 1 : -1)
        }}
        onClickCapture={(e) => {
          if (swiped.current) e.stopPropagation() // that was a swipe, not a click
          swiped.current = false
        }}
      >
        {page ? (
          <Page {...{ picture: now, room, mark, pageRef }} />
        ) : few ? (
          <Still {...{ pictures, room, reduced }} />
        ) : (
          <Carousel {...{ pictures, room, reduced, at, go, mark, starts }} onDone={done} />
        )}
      </div>

      <div className="inside-foot">
        <h1 id="inside-title">{title}</h1>
        {(!few || page) && (
          <div className="inside-now">
            {/* how far round you are: a ring seen from inside it, like the pictures, so the ends come toward you.
                Past the last picture the mark runs off one end and back in at the other */}
            <svg className="inside-arc" viewBox="0 0 256 20" width="256" height="20" aria-hidden="true">
              <path d="M2 18Q128 -14 254 18" />
              <path
                ref={mark}
                d="M2 18Q128 -14 254 18"
                pathLength="1"
                strokeDasharray={
                  page
                    ? `${(page.size[0] / now.size[0]) * (now.size[1] / page.size[1])} 2`
                    : `${1 / total - 0.024} ${1.024 - 1 / total}`
                }
              />
            </svg>
            {!page && (
              <div className="inside-caption">
                <button type="button" onClick={() => go(-1)} aria-label="Previous picture">
                  <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
                    <path d="M14.5 5.5 8 12l6.5 6.5" />
                  </svg>
                </button>
                <p key={now.id} aria-live="polite">
                  {now.name}
                </p>
                <button type="button" onClick={() => go(1)} aria-label="Next picture">
                  <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
                    <path d="M9.5 5.5 16 12l-6.5 6.5" />
                  </svg>
                </button>
              </div>
            )}
          </div>
        )}
        <p className="inside-about">{about}</p>
      </div>

      <a
        className="inside-close"
        href="/garden"
        aria-label="Back to the garden"
        onClick={(e) => {
          if (!isPlainClick(e)) return
          e.preventDefault()
          close()
        }}
      >
        <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
          <path d="M6 6l12 12M18 6 6 18" />
        </svg>
      </a>
    </section>
  )
}
