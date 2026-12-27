import { lazy, Suspense, useEffect, useState } from 'react'
import './site.css'
import SiteNav from './SiteNav'
import Footer from './Footer'
import SiteCursor from './SiteCursor'
import { useTheme } from './hooks/useTheme'
import { useHashRoute } from './hooks/useHashRoute'
import { Loading, NotFound, OfflineNote, PageBoundary } from './Notice'
import Home from './pages/Home'
import GardenList from './pages/Garden'
import { canDraw3D } from './garden/canDraw3D'
import { GARDEN_ITEMS } from './content/garden'
import About from './pages/About'
import { CASE_STUDIES } from './content/caseStudies'
import { useImageGuard } from './hooks/useImageGuard'
import { useScrollReveal } from './motion/useScrollReveal'

const SkyGarden = lazy(() => import('./garden/SkyGarden'))
const Inside = lazy(() => import('./garden/Inside'))

// whole apps that fill the screen, without the site's header and footer
const APPS = {
  '/garden/butterfly-lab': lazy(() => import('../lab/ButterflyLab')),
  '/garden/elephant': lazy(() => import('../elephant/ElephantApp')),
}

/** The real pointer's arrow, where the site's own cursor steps aside: Figma's multiplayer style: pink fill, white outline, soft shadow. Tip at (4, 3). */
function arrowCursor(fill) {
  const svg =
    `<svg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24'>` +
    `<defs><filter id='s' x='-20%' y='-20%' width='140%' height='140%'><feDropShadow dx='0' dy='1' stdDeviation='0.8' flood-opacity='0.35'/></filter></defs>` +
    `<path d='M4 3 L19.5 10.6 L12.4 12.4 L9.6 19.6 Z' fill='${fill}' stroke='#fff' stroke-width='1.5' stroke-linejoin='round' filter='url(#s)'/>` +
    `</svg>`
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}

export default function Site() {
  const route = useHashRoute()
  const [theme, toggleTheme] = useTheme()
  const [skyFailed, setSkyFailed] = useState(false) // its pictures didn't load: show the list
  useScrollReveal()
  useImageGuard()

  // Figma-style arrow cursor in the theme's accent pink (CSS vars can't reach cursor images)
  useEffect(() => {
    const accent = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim()
    document.documentElement.style.setProperty('--cursor-arrow', `url("${arrowCursor(accent)}") 4 3`)
  }, [theme])

  const App = APPS[route]
  if (App) {
    return (
      <PageBoundary key={route}>
        <Suspense fallback={<Loading />}>
          <App />
        </Suspense>
      </PageBoundary>
    )
  }

  const Study = CASE_STUDIES[route.match(/^\/work\/([\w-]+)$/)?.[1]]
  const inside = GARDEN_ITEMS.find((it) => it.pictures && it.href === route)
  const home = route === '/' || route === '/work'
  const sky = route === '/garden' && !skyFailed && canDraw3D()

  let page = <NotFound />
  if (home) page = <Home route={route} theme={theme} onToggleTheme={toggleTheme} />
  else if (Study) page = <Study />
  else if (inside)
    page = <Inside title={inside.name} about={inside.about} pictures={inside.pictures} starts={inside.starts} />
  else if (sky) page = <SkyGarden theme={theme} onFail={() => setSkyFailed(true)} />
  else if (route === '/garden')
    page = <GardenList /> // the same projects as a plain list
  else if (route === '/about') page = <About />

  return (
    <div className="site">
      {/* not a hash link: the router owns the hash */}
      <button type="button" className="skip-link" onClick={() => document.getElementById('main')?.focus()}>
        Skip to content
      </button>
      {/* the same header everywhere; on the homepage the Bloom hero draws it (so it can take the poster's colours) */}
      {/* inside a garden project there's only the project and a way out */}
      {!home && !inside && <SiteNav route={route} theme={theme} onToggleTheme={toggleTheme} />}
      <main id="main" tabIndex={-1}>
        {/* Work is part of the homepage, so going between them keeps it as it is */}
        <PageBoundary key={home ? '/' : route}>
          <Suspense fallback={<Loading />}>{page}</Suspense>
        </PageBoundary>
      </main>
      {/* the homepage draws its own, and the garden is one full screen with nothing below it */}
      {!home && !sky && !inside && <Footer />}
      <OfflineNote />
      <SiteCursor />
    </div>
  )
}
