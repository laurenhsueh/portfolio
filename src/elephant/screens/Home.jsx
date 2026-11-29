// Your tasks: pinned cards, the other tasks below, press-and-hold to pin or remove, and the sheet
// where you check off steps. (In the code a task is still an "elephant" and a step a "bite".)
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimalArt, Icon, Svg, eatenShare } from '../art/Art'
import { byDue, COLORS } from '../model'
import { Avatar, BigCard, Check, DeckCard, DueButton, Grip, NavBar, Sheet, SortableList, useApp } from '../ui'
import { Tour, useRect } from '../tour'
import MoreSteps from './MoreSteps'

export default function Home({ params = {} }) {
  const { state, dispatch, nav, toast, snapshot } = useApp()
  const [sheetId, setSheetId] = useState(params.open || null)
  // "open" is a one-time instruction (right after making your first task): use it, then forget
  // it, so coming back here from the archive or a group doesn't reopen the sheet
  useEffect(() => {
    if (params.open) nav.patchTop({ open: undefined })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const [held, setHeld] = useState(null)
  const plate = state.elephants.filter((e) => !e.archived)
  const pinned = plate.filter((e) => e.pinned).sort(byDue)
  const upNext = plate.filter((e) => !e.pinned).sort(byDue)
  const tip = state.tour // 'first-step' (in the open task), 'pin' or 'remove' (on a card)

  const open = (e) => {
    if (tip === 'remove' || tip === 'pin') return // those tips are about press-and-hold
    setSheetId(e.id)
  }
  const hold = (e) => setHeld(e.id)
  // "Mark as done" on a pinned card: check off its next step without opening it
  const bite = (e, b) => {
    if (tip) return
    const last = e.bites.filter((x) => !x.done).length === 1
    const snap = snapshot()
    dispatch({ type: 'toggleBite', id: e.id, biteId: b.id })
    if (last) nav.push('eaten', { id: e.id })
    else toast(`Done: ${b.text}`, snap)
  }
  const closeSheet = (finished) => {
    const id = sheetId
    setSheetId(null)
    if (tip === 'first-step') dispatch({ type: 'tour', step: null }) // tapped away: drop the tip
    // back on the list with a task still to do: show once that it can be pinned to the top
    const e = state.elephants.find((x) => x.id === id)
    if (finished !== true && e && !e.pinned && !e.finishedAt && !state.tips.pin)
      setTimeout(() => dispatch({ type: 'tour', step: 'pin', tipFor: id }), 350)
  }

  const heldE = plate.find((e) => e.id === held)
  const endTip = () => tip && dispatch({ type: 'tour', step: null })
  const pin = () => {
    dispatch({ type: 'pin', id: heldE.id, pinned: !heldE.pinned })
    endTip()
    setHeld(null)
  }
  const remove = () => {
    const snap = snapshot()
    dispatch({ type: 'archive', id: heldE.id })
    toast(`${heldE.name} moved to archive`, snap)
    endTip()
    setHeld(null)
  }

  const cardProps = (e) => ({
    'data-eid': e.id,
    'data-tip': (tip === 'remove' || tip === 'pin') && e.id === state.tipFor ? tip : undefined,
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
            <h1 className="el-h1">Your tasks ({plate.length})</h1>
          </div>
          <button type="button" className="el-iconbtn" aria-label="Archive" onClick={() => nav.push('archive')}>
            <Svg art={Icon.history} className="el-icon24" />
          </button>
        </header>

        <section className="el-stack12" aria-label="Pinned">
          <h2 className="el-h3 el-secondary">Pinned ({pinned.length})</h2>
          {pinned.length ? (
            <PinnedRow items={pinned} cardProps={cardProps} onBite={bite} />
          ) : (
            <p className="el-body2 el-secondary">Hold a task to pin it here.</p>
          )}
        </section>

        <section className="el-stack12" aria-label="Other tasks">
          <h2 className="el-h3 el-secondary">{pinned.length ? 'Other tasks' : 'All tasks'}</h2>
          {upNext.length ? (
            <div className="el-deck">
              {upNext.map((e, i) => (
                <DeckCard key={e.id} e={e} style={{ zIndex: upNext.length - i }} {...cardProps(e)} />
              ))}
            </div>
          ) : (
            <p className="el-body2 el-secondary">Nothing here yet. Tap + to add a big task.</p>
          )}
        </section>
      </div>

      <NavBar active="home" />

      {heldE && <HoldMenu e={heldE} onPin={pin} onRemove={remove} onCancel={() => setHeld(null)} />}

      <EatSheet id={sheetId} onClose={closeSheet} />

      <Tour
        hideTip={Boolean(heldE)}
        onOutside={
          tip === 'first-step'
            ? closeSheet
            : tip === 'pin'
              ? () => dispatch({ type: 'tour', step: null }) // the pin tip is optional: tap away to skip
              : undefined
        }
      />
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

function PinnedRow({ items, cardProps, onBite }) {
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
          <BigCard key={e.id} e={e} onBite={onBite} {...cardProps(e)} />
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
  // during the tip the spotlight is already on this card, so no second cut-out
  const tourOn = Boolean(state.tour)
  const showPin = !tourOn || state.tour === 'pin'
  const showRemove = !tourOn || state.tour === 'remove'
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

/** A task opened up: steps left to check off (the next one marked "Start here"), done ones below */
function EatSheet({ id, onClose }) {
  const { state, dispatch, nav, toast, snapshot } = useApp()
  const e = state.elephants.find((x) => x.id === id)
  const [showEaten, setShowEaten] = useState(false)
  const [adding, setAdding] = useState(false)
  const [text, setText] = useState('')
  const [menu, setMenu] = useState(false)
  const [leaving, setLeaving] = useState(null) // bite id animating out
  const textRef = useRef('')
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
    if (state.tour === 'first-step') dispatch({ type: 'tour', step: null })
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
  // Return or tapping away adds what you typed (once) and closes the field
  const commit = () => {
    const t = textRef.current.trim()
    textRef.current = ''
    if (t) dispatch({ type: 'addBite', id: el.id, text: t })
    setText('')
    setAdding(false)
  }
  const add = (ev) => {
    ev.preventDefault()
    commit()
  }

  return (
    <Sheet open={Boolean(e)} onClose={() => onClose()} label={el.name} className="el-eatsheet">
      {({ full }) => (
        <>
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
            <h3 className="el-h3">
              Steps left ({next.length}
              {el.bites.length ? ` of ${el.bites.length}` : ''})
            </h3>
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
                  data-tip={state.tour === 'first-step' && i === 0 ? 'first-step' : undefined}
                >
                  <button type="button" className="el-bite-main" onClick={() => eat(b)}>
                    <Check done={leaving === b.id} />
                    <span className="el-grow">{b.text}</span>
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
                  placeholder="New step"
                  aria-label="New step"
                  value={text}
                  autoFocus
                  onChange={(ev) => {
                    textRef.current = ev.target.value
                    setText(ev.target.value)
                  }}
                  onBlur={commit}
                />
              </form>
            ) : (
              <button type="button" className="el-addbite" onClick={() => setAdding(true)}>
                <Svg art={Icon.plus} className="el-icon24 el-subtle" />
                <span className="el-body2 el-secondary">Add a step</span>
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
                <span className="el-h3">Done ({eaten.length})</span>
                <Svg art={Icon.chevron} className={`el-icon20 el-subtle el-chev ${showEaten ? 'is-open' : ''}`} />
              </button>
              {showEaten &&
                eaten.map((b) => (
                  <button
                    type="button"
                    key={b.id}
                    className="el-bite is-done"
                    onClick={() => dispatch({ type: 'toggleBite', id: el.id, biteId: b.id })}
                    aria-label={`${b.text}, done. Tap to put it back.`}
                  >
                    <Check done />
                    <span>{b.text}</span>
                  </button>
                ))}
            </div>
          )}
          {/* swiped up to full screen: add details, voice or files for more suggested steps */}
          {full && <MoreSteps el={el} />}
        </>
      )}
    </Sheet>
  )
}
