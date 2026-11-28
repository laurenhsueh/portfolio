// Your plate: pinned cards, the "Up next" deck, press-and-hold to pin or remove, and the sheet
// where you eat bites.
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimalArt, Icon, Svg, eatenShare } from '../art/Art'
import { byDue, COLORS } from '../model'
import { Avatar, BigCard, Button, Check, DeckCard, DueButton, Grip, NavBar, Sheet, SortableList, useApp } from '../ui'
import { Tour, useRect } from '../tour'

export default function Home({ params = {} }) {
  const { state, dispatch, nav, toast, snapshot } = useApp()
  const [sheetId, setSheetId] = useState(params.open || null)
  const [held, setHeld] = useState(null)
  const [note, setNote] = useState(Boolean(params.note))
  const plate = state.elephants.filter((e) => !e.archived)
  const pinned = plate.filter((e) => e.pinned).sort(byDue)
  const upNext = plate.filter((e) => !e.pinned).sort(byDue)
  const tour = state.tour
  const tourId = state.elephants.find((e) => e.name === 'Onboarding' && !e.archived)?.id

  useEffect(() => {
    if (note && !state.seeded) dispatch({ type: 'seedSamples' })
  }, [note, state.seeded, dispatch])

  const open = (e) => {
    if (tour === 1 || tour === 4) return // these steps are press-and-hold only
    if (tour === 2 && e.id === tourId) dispatch({ type: 'tour', step: 3 })
    setSheetId(e.id)
  }
  const hold = (e) => {
    if (tour && tour !== 1 && tour !== 4) return
    setHeld(e.id)
  }

  // closing the sheet without eating the last bite steps the tour back to "Open your elephant"
  const closeSheet = (finished) => {
    setSheetId(null)
    if (!finished && tour === 3) dispatch({ type: 'tour', step: 2 })
  }

  const heldE = plate.find((e) => e.id === held)
  const pin = () => {
    dispatch({ type: 'pin', id: heldE.id, pinned: !heldE.pinned })
    if (tour === 1 && heldE.id === tourId) dispatch({ type: 'tour', step: 2 })
    setHeld(null)
  }
  const remove = () => {
    const snap = snapshot()
    dispatch({ type: 'archive', id: heldE.id })
    // in the tour, go straight to the last step (no toast to wait out)
    if (tour === 4 && heldE.id === tourId) dispatch({ type: 'tour', step: 5 })
    else toast(`${heldE.name} moved to archive`, snap)
    setHeld(null)
  }

  const cardProps = (e) => ({
    'data-eid': e.id,
    'data-tour': e.id === tourId ? 'onboarding' : undefined,
    role: 'button',
    tabIndex: 0,
    'aria-label': `${e.name}. ${e.finishedAt ? 'Finished' : ''}. Press and hold for options.`,
    ...pressFor(e),
  })
  // hooks can't run in a loop, so build handlers from one press helper per render
  const pressFor = usePressFactory({ onTap: open, onHold: hold })

  return (
    <div className="el-screen el-pad el-withnav">
      <div className="el-stack32">
        <header className="el-homehead">
          <button
            type="button"
            className="el-avatarbtn"
            aria-label="Profile and settings"
            onClick={() => nav.push('profile')}
          >
            <Avatar color={state.user?.color} name={state.user?.name} />
          </button>
          <div className="el-greeting">
            <span className="el-caption el-secondary">Hello, {state.user?.name}</span>
            <h1 className="el-h1">Your plate ({plate.length})</h1>
          </div>
          <button type="button" className="el-iconbtn" aria-label="Archive" onClick={() => nav.push('archive')}>
            <Svg art={Icon.archive} className="el-icon24" />
          </button>
        </header>

        <section className="el-stack12" aria-label="Pinned">
          <h2 className="el-h3 el-secondary">Pinned ({pinned.length})</h2>
          {pinned.length ? (
            <PinnedRow items={pinned} cardProps={cardProps} />
          ) : (
            <p className="el-body2 el-secondary">Nothing pinned yet.</p>
          )}
        </section>

        <section className="el-stack12" aria-label="Up next">
          <h2 className="el-h3 el-secondary">Up next</h2>
          {upNext.length ? (
            <div className="el-deck">
              {upNext.map((e, i) => (
                <DeckCard key={e.id} e={e} style={{ zIndex: upNext.length - i }} {...cardProps(e)} />
              ))}
            </div>
          ) : (
            <p className="el-body2 el-secondary">Nothing up next. Tap + to start a new elephant.</p>
          )}
        </section>
      </div>

      <NavBar active="home" />

      {heldE && <HoldMenu e={heldE} onPin={pin} onRemove={remove} onCancel={() => setHeld(null)} />}

      <EatSheet id={sheetId} onClose={closeSheet} />

      {note && <PrototypeNote onClose={() => setNote(false)} />}

      <Tour hidden={note} hideTip={Boolean(heldE)} onOutside={tour === 3 ? () => closeSheet() : undefined} />
    </div>
  )
}

/** one press handler per card id, stable across renders */
function usePressFactory(handlers) {
  const ref = useRef(handlers)
  ref.current = handlers
  const cache = useRef(new Map())
  return (e) => {
    if (!cache.current.has(e.id))
      cache.current.set(
        e.id,
        makePress(
          () => ref.current.onTap(e),
          () => ref.current.onHold(e),
        ),
      )
    return cache.current.get(e.id)
  }
}

function makePress(onTap, onHold) {
  let t = null
  let held = false
  let start = null
  const clear = () => clearTimeout(t)
  return {
    onPointerDown: (ev) => {
      held = false
      start = [ev.clientX, ev.clientY]
      clear()
      t = setTimeout(() => {
        held = true
        navigator.vibrate?.(10)
        onHold()
      }, 450)
    },
    onPointerMove: (ev) => {
      if (start && Math.hypot(ev.clientX - start[0], ev.clientY - start[1]) > 8) clear()
    },
    onPointerUp: clear,
    onPointerLeave: clear,
    onPointerCancel: clear,
    onContextMenu: (ev) => {
      ev.preventDefault()
      if (!held) {
        held = true
        onHold()
      }
    },
    onClick: () => {
      if (held) {
        held = false
        return
      }
      onTap()
    },
    onKeyDown: (ev) => {
      if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault()
        onTap()
      } else if (ev.key === 'ContextMenu' || (ev.shiftKey && ev.key === 'F10')) {
        ev.preventDefault()
        onHold()
      }
    },
  }
}

function PinnedRow({ items, cardProps }) {
  const row = useRef(null)
  const [page, setPage] = useState(0)
  const onScroll = () => {
    const el = row.current
    const w = el.firstElementChild?.offsetWidth || 1
    setPage(Math.round(el.scrollLeft / (w + 12)))
  }
  return (
    <>
      <div className="el-pinrow" ref={row} onScroll={onScroll}>
        {items.map((e) => (
          <BigCard key={e.id} e={e} {...cardProps(e)} />
        ))}
      </div>
      {items.length > 1 && (
        <div className="el-dots" aria-hidden>
          {items.map((e, i) => (
            <span key={e.id} className={i === Math.min(page, items.length - 1) ? 'is-on' : ''} />
          ))}
        </div>
      )}
    </>
  )
}

/** Press-and-hold: the card is lit, everything else dims, Pin and Remove sit under it */
function HoldMenu({ e, onPin, onRemove, onCancel }) {
  const { root, state } = useApp()
  // in the tour the spotlight is already on this card, and only the step's action is offered
  const tourOn = Boolean(state.tour)
  const showPin = !tourOn || state.tour === 1
  const showRemove = !tourOn || state.tour === 4
  const rect = useRect(`[data-eid="${e.id}"]`)
  const [hot, setHot] = useState(null) // the action your finger is over: 'pin' | 'remove'
  const hotRef = useRef(null)
  hotRef.current = hot
  const actions = useRef({ pin: onPin, remove: onRemove })
  actions.current = { pin: onPin, remove: onRemove }

  // Keep holding and slide onto Pin or Remove, then let go to choose it (like Pinterest).
  // Letting go anywhere else leaves the menu open so you can tap instead.
  useEffect(() => {
    const over = (ev) => document.elementFromPoint(ev.clientX, ev.clientY)?.closest('[data-hold]')?.dataset.hold || null
    const move = (ev) => {
      if (ev.pointerType === 'mouse' && !(ev.buttons & 1)) return
      setHot(over(ev))
    }
    const up = () => {
      const choice = hotRef.current
      setHot(null)
      if (choice) {
        navigator.vibrate?.(8)
        actions.current[choice]()
      }
    }
    // while the finger is down, stop the page from scrolling so the slide reaches the buttons
    const noScroll = (ev) => ev.cancelable && ev.preventDefault()
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('touchmove', noScroll, { passive: false })
    return () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('touchmove', noScroll)
    }
  }, [])

  if (!root.current) return null
  return createPortal(
    <div className={`el-hold ${tourOn ? 'is-tour' : ''}`} onClick={onCancel}>
      {rect && (
        <>
          {!tourOn && (
            <div className="el-cutout" style={{ left: rect.x, top: rect.y, width: rect.w, height: rect.h }} />
          )}
          <div
            className="el-hold-actions"
            style={{
              right: root.current.clientWidth - (rect.x + rect.w) + 4,
              top: rect.y + rect.h + 132 > root.current.clientHeight ? rect.y - 104 : rect.y + rect.h + 12,
            }}
            onClick={(ev) => ev.stopPropagation()}
          >
            {showPin && (
              <div className={`el-hold-action ${hot === 'pin' ? 'is-hot' : ''}`} data-hold="pin">
                <button
                  type="button"
                  className="el-roundbtn"
                  onClick={onPin}
                  aria-label={e.pinned ? 'Unpin' : 'Pin'}
                  autoFocus
                >
                  <Svg art={Icon.pin} className="el-icon24" />
                </button>
                <span className="el-pill-label">{e.pinned ? 'Unpin' : 'Pin'}</span>
              </div>
            )}
            {showRemove && (
              <div className={`el-hold-action ${hot === 'remove' ? 'is-hot' : ''}`} data-hold="remove">
                <button
                  type="button"
                  className="el-roundbtn el-roundbtn--danger"
                  onClick={onRemove}
                  aria-label="Remove"
                  autoFocus={!showPin}
                >
                  <Svg art={Icon.archiveFill} className="el-icon24" />
                </button>
                <span className="el-pill-label">Remove</span>
              </div>
            )}
          </div>
        </>
      )}
    </div>,
    root.current,
  )
}

/** The elephant opened up: next bites to tick off, eaten ones below */
function EatSheet({ id, onClose }) {
  const { state, dispatch, nav, toast, snapshot } = useApp()
  const e = state.elephants.find((x) => x.id === id)
  const [showEaten, setShowEaten] = useState(false)
  const [adding, setAdding] = useState(false)
  const [text, setText] = useState('')
  const [menu, setMenu] = useState(false)
  const [leaving, setLeaving] = useState(null) // bite id animating out
  const last = useRef(e)
  if (e) last.current = e
  const el = e || last.current

  useEffect(() => {
    setShowEaten(false)
    setAdding(false)
    setMenu(false)
  }, [id])

  if (!el) return null
  const next = el.bites.filter((b) => !b.done)
  const eaten = el.bites.filter((b) => b.done)

  const eat = (b) => {
    if (leaving) return
    setLeaving(b.id)
    setTimeout(() => {
      setLeaving(null)
      const willFinish = next.length === 1
      dispatch({ type: 'toggleBite', id: el.id, biteId: b.id })
      if (willFinish) {
        onClose(true)
        nav.push('eaten', { id: el.id })
      }
    }, 320)
  }
  const add = (ev) => {
    ev.preventDefault()
    if (text.trim()) dispatch({ type: 'addBite', id: el.id, text: text.trim() })
    setText('')
  }

  return (
    <Sheet open={Boolean(e)} onClose={() => onClose()} label={el.name} className="el-eatsheet">
      <div className="el-sheetcard" style={{ background: COLORS[el.color].surface }}>
        <AnimalArt
          style={el.style}
          color={el.color}
          size="sheet"
          className="el-sheetcard-art"
          progress={eatenShare(el)}
        />
        <div className="el-sheetcard-top">
          <div className="el-stack8">
            <h2 className="el-title">{el.name}</h2>
            <DueButton e={el} onChange={(due) => dispatch({ type: 'setDue', id: el.id, due })} />
          </div>
          <button
            type="button"
            className="el-more"
            aria-label="More options"
            aria-expanded={menu}
            onClick={() => setMenu((m) => !m)}
          >
            <Svg art={Icon.more} className="el-icon24" />
          </button>
          {menu && (
            <div className="el-menu" role="menu">
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  dispatch({ type: 'pin', id: el.id, pinned: !el.pinned })
                  setMenu(false)
                }}
              >
                {el.pinned ? 'Unpin' : 'Pin'}
              </button>
              <button
                type="button"
                role="menuitem"
                className="is-danger"
                onClick={() => {
                  const snap = snapshot()
                  dispatch({ type: 'archive', id: el.id })
                  toast(`${el.name} moved to archive`, snap)
                  onClose()
                }}
              >
                Move to archive
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="el-stack8 el-w100">
        <h3 className="el-h3">Next bites ({next.length})</h3>
        <SortableList
          items={next}
          keyOf={(b) => b.id}
          onMove={(from, to) => {
            // step the dragged bite past each one it crossed
            const step = to > from ? 1 : -1
            for (let k = from; k !== to; k += step)
              dispatch({ type: 'moveBite', id: el.id, biteId: next[from].id, toId: next[k + step].id })
          }}
          renderItem={(b, i, handle) => (
            <div
              className={`el-bite el-bite--row ${leaving === b.id ? 'is-eating' : ''}`}
              data-tour={state.tour === 3 && i === 0 && next.length === 1 ? 'last-bite' : undefined}
            >
              <button type="button" className="el-bite-main" onClick={() => eat(b)}>
                <Check done={leaving === b.id} />
                <span>{b.text}</span>
              </button>
              {next.length > 1 && (
                <button
                  type="button"
                  className="el-grip"
                  aria-label={`Move ${b.text}. Drag, or use the arrow keys.`}
                  {...handle}
                >
                  <Grip />
                </button>
              )}
            </div>
          )}
        />
        {adding ? (
          <form className="el-addbite" onSubmit={add}>
            <Svg art={Icon.plus} className="el-icon24 el-subtle" />
            <input
              className="el-addbite-input"
              placeholder="New bite"
              aria-label="New bite"
              value={text}
              autoFocus
              onChange={(ev) => setText(ev.target.value)}
              onBlur={() => !text.trim() && setAdding(false)}
            />
          </form>
        ) : (
          <button type="button" className="el-addbite" onClick={() => setAdding(true)}>
            <Svg art={Icon.plus} className="el-icon24 el-subtle" />
            <span className="el-body2 el-secondary">List item</span>
          </button>
        )}
      </div>

      {eaten.length > 0 && (
        <div className="el-stack8 el-w100">
          <button
            type="button"
            className="el-eatenhead"
            aria-expanded={showEaten}
            onClick={() => setShowEaten((s) => !s)}
          >
            <span className="el-h3">Eaten ({eaten.length})</span>
            <Svg art={Icon.chevron} className={`el-icon20 el-subtle el-chev ${showEaten ? 'is-open' : ''}`} />
          </button>
          {showEaten &&
            eaten.map((b) => (
              <button
                type="button"
                key={b.id}
                className="el-bite is-done"
                onClick={() => dispatch({ type: 'toggleBite', id: el.id, biteId: b.id })}
                aria-label={`${b.text}, eaten. Tap to put it back.`}
              >
                <Check done />
                <span>{b.text}</span>
              </button>
            ))}
        </div>
      )}
    </Sheet>
  )
}

function PrototypeNote({ onClose }) {
  return (
    <div className="el-modal-layer">
      <div className="el-scrim" onClick={onClose} />
      <div className="el-modal" role="dialog" aria-modal="true" aria-labelledby="el-note-title">
        <p className="el-caption el-secondary">Prototype note</p>
        <h2 id="el-note-title" className="el-h1">
          More elephants are on your plate
        </h2>
        <p className="el-body el-secondary">
          To show what eating an elephant looks like, we’ve added a few more elephants for you. Pick English Essay to
          try it.
        </p>
        <Button onClick={onClose} autoFocus>
          Got it
        </Button>
      </div>
    </div>
  )
}
