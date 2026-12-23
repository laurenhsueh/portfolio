import LogoMark from './LogoMark'
import PhoneMenu from './PhoneMenu'
import { useScrollMenu } from './hooks/useScrollMenu'

/**
 * The one header, on every page: Lauren's butterfly mark on the left, the frosted-glass menu pill
 * on the right (Work, Garden, About, theme). The logo stays at the top of the page; the menu
 * leaves as you scroll down and comes back as you scroll up. Both sit at the page's edges (--page-x /
 * --page-y), so the logo sits in the same spot on the homepage and every subpage.
 * Colours follow --nav-ink / --nav-accent when a page sets them (the Bloom hero does), else the
 * site's --ink / --accent-ink.
 */
export default function SiteNav({ route = '', theme, onToggleTheme }) {
  const dark = theme !== 'light'
  const { hidden, floating } = useScrollMenu()
  const here = (path) => (route === path || route.startsWith(`${path}/`) ? 'page' : undefined)

  return (
    <header className="snav">
      <a className="snav-logo" href="/" aria-label="Lauren Hsueh, home">
        <LogoMark size={46} />
      </a>
      <nav className={`snav-pill${floating ? ' is-floating' : ''}${hidden ? ' is-hidden' : ''}`} aria-label="Main">
        <a href="/work" aria-current={here('/work')}>
          Work
        </a>
        <a href="/garden" aria-current={here('/garden')}>
          Garden
        </a>
        <a href="/about" aria-current={here('/about')}>
          About
        </a>
        <button
          type="button"
          className="snav-theme"
          onClick={onToggleTheme}
          aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {dark ? (
            <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
              <circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" strokeWidth="1.6" />
              <path
                d="M12 2.5v2.6M12 18.9v2.6M2.5 12h2.6M18.9 12h2.6M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
              <path
                d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
            </svg>
          )}
        </button>
        <PhoneMenu here={here} theme={theme} />
      </nav>
    </header>
  )
}
