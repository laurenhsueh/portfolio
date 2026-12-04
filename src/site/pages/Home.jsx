import { lazy, Suspense, useEffect, useState } from 'react'
import '../../concepts/concepts.css'
import WorkGrid from './WorkGrid'
import { useScrollToWork } from '../hooks/useScrollToWork'

const BloomConcept = lazy(() => import('../../concepts/BloomConcept'))

/**
 * The homepage: the Bloom poster as the hero (its own nav stays pinned at the top), fading at its
 * foot into a compact, filterable grid of work. Scrolling snaps to one or the other.
 * '/work' lands here and glides down to the work grid. The tuning panel shows with ?tune.
 * (The previous orbit-desktop homepage is kept in HomeOrbit.jsx.)
 */
export default function Home({ route, theme, onToggleTheme }) {
  useScrollToWork(route, '/work')
  // arriving straight on '/work' (a shared link): skip the intro and go to the projects
  const [straightToWork] = useState(() => route === '/work')

  // snap between the hero and work only while the homepage is up
  useEffect(() => {
    const root = document.documentElement
    root.classList.add('is-home-snap')
    return () => root.classList.remove('is-home-snap')
  }, [])

  return (
    <div className="home-bloom">
      <div className="cx cx-bloom home-hero">
        <Suspense fallback={<div className="home-hero-ph" />}>
          <BloomConcept theme={theme} home skipIntro={straightToWork} replay={0} onReplay={() => {}} onToggleTheme={onToggleTheme} />
        </Suspense>
      </div>
      <WorkGrid />
    </div>
  )
}
