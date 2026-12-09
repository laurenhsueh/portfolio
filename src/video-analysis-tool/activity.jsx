// The activity button in the menu bar: shows while anything is running (or just finished), and opens a panel
// listing each job's progress, so people can leave a screen and still see when their work is ready.
import { useEffect, useRef, useState } from 'react'
import { thumbUrl } from './api'
import { ProgressBar, progressOf, statusOf, titleOf } from './home'
import { isBusy } from './storage'
import { Icon, Preview } from './ui'

export function Activity({ projects, ready, onOpen }) {
  const [open, setOpen] = useState(false)
  const box = useRef(null)
  const busy = projects.filter((p) => isBusy(p.bd) || isBusy(p.sc))
  const done = projects.filter((p) => ready.includes(p.id) && !busy.includes(p))
  const items = [...busy, ...done]

  useEffect(() => {
    if (!open) return
    const onDown = (e) => !box.current?.contains(e.target) && setOpen(false)
    const onKey = (e) => {
      if (e.key !== 'Escape') return
      setOpen(false)
      box.current?.querySelector('.m-activity-btn')?.focus()
    }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])
  useEffect(() => {
    if (!items.length) setOpen(false)
  }, [items.length])

  if (!items.length) return null
  const label = busy.length ? `${busy.length} in progress` : `${done.length} ready`
  return (
    <div className="m-activity" ref={box}>
      <button
        type="button"
        className={`m-activity-btn ${busy.length ? 'is-busy' : 'is-ready'}`}
        aria-expanded={open}
        aria-controls="m-activity-panel"
        aria-label={`${label}. Show activity`}
        onClick={() => setOpen(!open)}
      >
        {busy.length ? <span className="m-spinner" aria-hidden="true" /> : <Icon name="check" size={18} />}
        <span className="m-activity-n">{busy.length || done.length}</span>
      </button>
      {open && (
        <div className="m-activity-panel" id="m-activity-panel" role="region" aria-label="Activity">
          <p className="m-activity-head">{busy.length ? 'Working on it. You can keep browsing.' : 'All done.'}</p>
          <ul>
            {items.map((p) => {
              const st = statusOf(p)
              return (
                <li key={p.id}>
                  <button
                    type="button"
                    className="m-activity-item"
                    onClick={() => {
                      setOpen(false)
                      onOpen(p)
                    }}
                  >
                    <Preview
                      src={p.bd.result?.thumb ? `data:image/jpeg;base64,${p.bd.result.thumb}` : thumbUrl(p.url)}
                      label={p.platform}
                    />
                    <span className="m-activity-text">
                      <span className="m-activity-title">{titleOf(p)}</span>
                      <span className={`m-status is-${st.tone}`}>{st.tone === 'busy' ? st.text : st.short}</span>
                      {st.tone === 'busy' && <ProgressBar value={progressOf(p)} />}
                    </span>
                    <span className="m-activity-open">{st.tone === 'busy' ? 'View' : 'Open'}</span>
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </div>
  )
}
