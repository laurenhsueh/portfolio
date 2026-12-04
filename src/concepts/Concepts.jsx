import { lazy, Suspense, useState } from 'react'
import './concepts.css'

// Homepage redesign prototypes (Dec 2026). Not linked from the live site: open /concepts.
//   /concepts/portal   1 · a pill window into a plant world, two butterflies flying out
//   /concepts/matrix   2 · the butterfly resolves from glowing dots (hover turns it back to dots)
//   /concepts/bloom    3 · the soft-focus "Bloom" poster: orchid haze, big butterfly, wisps
const PortalConcept = lazy(() => import('./PortalConcept'))
const MatrixConcept = lazy(() => import('./MatrixConcept'))
const BloomConcept = lazy(() => import('./BloomConcept'))

const IDEAS = [
  { id: 'portal', n: '1', label: 'Portal' },
  { id: 'matrix', n: '2', label: 'Dot matrix' },
  { id: 'bloom', n: '3', label: 'Bloom' },
]

export default function Concepts({ route, theme, onToggleTheme }) {
  const id = route.split('/')[2] || ''
  const [replay, setReplay] = useState(0)
  const idea = IDEAS.find((i) => i.id === id)

  if (!idea) {
    return (
      <div className="cx cx-index">
        <p className="cx-mono">Homepage concepts · prototypes</p>
        <ol>
          {IDEAS.map((i) => (
            <li key={i.id}>
              <a href={`/concepts/${i.id}`}>
                <span className="cx-mono">{i.n}</span> {i.label}
              </a>
            </li>
          ))}
        </ol>
      </div>
    )
  }

  const props = { theme, replay }
  return (
    <div className={`cx cx-${idea.id}`} data-theme-local={theme}>
      <Suspense fallback={<div className="cx-loading cx-mono">loading…</div>}>
        {idea.id === 'portal' && <PortalConcept key={replay} {...props} />}
        {idea.id === 'matrix' && <MatrixConcept key={replay} {...props} />}
        {idea.id === 'bloom' && <BloomConcept {...props} onReplay={() => setReplay((r) => r + 1)} onToggleTheme={onToggleTheme} />}
      </Suspense>

      {/* prototype switcher (not part of the design) */}
      <nav className="cx-switch cx-mono" aria-label="Concepts">
        {IDEAS.map((i) => (
          <a key={i.id} href={`/concepts/${i.id}`} aria-current={i.id === idea.id ? 'page' : undefined}>
            {i.n} {i.label}
          </a>
        ))}
        <span className="cx-switch-sep" />
        <button type="button" onClick={() => setReplay((r) => r + 1)}>
          replay
        </button>
        <button type="button" onClick={onToggleTheme}>
          {theme === 'dark' ? 'light' : 'dark'}
        </button>
      </nav>
    </div>
  )
}
