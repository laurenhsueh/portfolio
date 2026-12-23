import { createRoot } from 'react-dom/client'
import Site from './site/Site.jsx'
import { PageBoundary } from './site/Notice.jsx'

// after an update, a page that was already open asks for files that are gone: load the new version, once
addEventListener('vite:preloadError', () => {
  const last = Number(sessionStorage.getItem('lh-reloaded') ?? 0)
  if (!navigator.onLine || Date.now() - last < 30000) return
  sessionStorage.setItem('lh-reloaded', Date.now())
  location.reload()
})

// shows offline.html when a page is opened without a connection
if (import.meta.env.PROD) navigator.serviceWorker?.register('/sw.js').catch(() => {})

createRoot(document.getElementById('root')).render(
  <PageBoundary>
    <Site />
  </PageBoundary>,
)
