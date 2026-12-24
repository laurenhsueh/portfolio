import { lazy, Suspense, useEffect, useState } from 'react'
import '../styles/hero.css'
import '../styles/sky.css'
import Footer from '../Footer'
import WorkGrid from './WorkGrid'
import { HeroWait } from '../hero/HeroText'
import SafeBoundary from '../SafeBoundary'
import { useNearViewport } from '../hooks/useNearViewport'
import { useScrollToWork } from '../hooks/useScrollToWork'

const SkyPeek = lazy(() => import('../garden/SkyPeek'))
const Bloom = lazy(() => import('../hero/Bloom'))

/**
 * The homepage: the Bloom poster as the hero (its own nav stays pinned at the top), fading at its
 * foot into a compact, filterable grid of work. Scrolling snaps to one or the other.
 * '/work' lands here and glides down to the work grid. The hero's tuning panel shows with ?tune.
 */
export default function Home({ route, theme, onToggleTheme }) {
  useScrollToWork(route, '/work')
  // arriving straight on '/work' (a shared link): skip the intro and go to the projects
  const [straightToWork] = useState(() => route === '/work')

  const near = useNearViewport('peek', '200%')
  const wait = <HeroWait theme={theme} onToggleTheme={onToggleTheme} />

  // snap between the hero and work only while the homepage is up
  useEffect(() => {
    const root = document.documentElement
    root.classList.add('is-home-snap')
    return () => root.classList.remove('is-home-snap')
  }, [])

  return (
    <div className="home-bloom">
      <div className="cx cx-bloom home-hero">
        <SafeBoundary fallback={wait}>
          <Suspense fallback={wait}>
            <Bloom theme={theme} skipIntro={straightToWork} onToggleTheme={onToggleTheme} />
          </Suspense>
        </SafeBoundary>
      </div>
      <div className="home-below">
        <WorkGrid />
        {/* the garden is most of this page's weight, so it only downloads as you get close to it */}
        <div id="peek">
          <SafeBoundary>
            <Suspense fallback={<div className="sky-peek" />}>
              {near ? <SkyPeek theme={theme} /> : <div className="sky-peek" />}
            </Suspense>
          </SafeBoundary>
        </div>
        <Footer />
      </div>
    </div>
  )
}
