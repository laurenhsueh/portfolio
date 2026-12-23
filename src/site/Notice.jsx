import { useEffect } from 'react'
import SafeBoundary from './SafeBoundary'
import { useLate, useOnline } from './hooks/connection'
import './styles/notice.css'

/** One full page for everything that isn't a page: not found, offline, or something that broke. */
export function Notice({ title, children, actions }) {
  return (
    <section className="page notice" aria-labelledby="notice-title">
      <h1 id="notice-title" className="page-title">
        {title}
      </h1>
      <p className="page-lede">{children}</p>
      <p className="notice-actions">{actions}</p>
    </section>
  )
}

export function NotFound() {
  return (
    <Notice
      title="Page not found"
      actions={
        <>
          <a href="/work">See my work</a>
          <a href="/garden">Explore my garden</a>
        </>
      }
    >
      The link might be old, or the address might have a typo.
    </Notice>
  )
}

/** A page that didn't load. Offline, it comes back by itself once the connection does. */
export function Failed() {
  const online = useOnline()
  useEffect(() => {
    const again = () => location.reload()
    addEventListener('online', again)
    return () => removeEventListener('online', again)
  }, [])
  const retry = (
    <button type="button" onClick={() => location.reload()}>
      Try again
    </button>
  )
  return online ? (
    <Notice title="This page didn’t load" actions={retry}>
      Something went wrong on the way. Trying again usually fixes it.
    </Notice>
  ) : (
    <Notice title="You’re offline" actions={retry}>
      This page will load once you’re connected again.
    </Notice>
  )
}

/** Holds a page's place while it downloads: nothing at first (most load at once), then a word about it. */
export function Loading({ children }) {
  const wait = useLate(1500)
  const slow = useLate(8000)
  return (
    <div className="notice-wait" role="status">
      {wait && <p>{slow ? 'Still loading. Your connection looks slow.' : 'Loading'}</p>}
      {slow && children}
    </div>
  )
}

/** Catches a page that breaks while it's being shown. */
export const PageBoundary = ({ children }) => <SafeBoundary fallback={<Failed />}>{children}</SafeBoundary>

/** A small line at the bottom of the screen while the connection is gone. */
export function OfflineNote() {
  const online = useOnline()
  return (
    <p className={`offline-note${online ? '' : ' is-on'}`} role="status">
      {online ? '' : 'You’re offline. Some things won’t load.'}
    </p>
  )
}
