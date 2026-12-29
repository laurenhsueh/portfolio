import { CONTACT, README_TEXT } from '../content/contact'
import CopyEmail from '../CopyEmail'
import { useLate } from '../hooks/connection'
import SiteNav from '../SiteNav'
import { LOOK } from './look'

// Everything in the hero that isn't 3D, so it can show before (or without) the rest.

// the intro plays once per page load: coming back to the homepage from a case study shows the finished
// poster straight away (a full reload plays it again)
export const intro = { played: false }

const rgba = (hex, a) => {
  const v = parseInt(hex.slice(1, 7), 16)
  return `rgba(${(v >> 16) & 255}, ${(v >> 8) & 255}, ${v & 255}, ${a})`
}

/** The hero's colours and text position, from its look values (look.js). */
export const heroStyle = (v, dark) => ({
  background: v.startBg,
  '--bl-ink': v.text,
  '--bl-soft': rgba(v.text, dark ? 0.66 : 0.7),
  '--bl-accent': v.accent,
  '--nav-ink': v.text,
  '--nav-accent': v.accent,
  '--bl-text-x': `${v.textX}px`,
  '--bl-text-y': `${v.textY}px`,
})

// contact icons, bottom left: thin line icons in the nav's style (1.6 stroke, currentColor)
const ICON = {
  viewBox: '0 0 24 24',
  width: 26,
  height: 26,
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.6,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
}
function LinkedInGlyph() {
  return (
    <svg {...ICON}>
      <rect x="3" y="3" width="18" height="18" rx="4.5" />
      <path d="M8 10.5V16.5M12 16.5V10.5M12 13.2C12 11.6 13.2 10.5 14.6 10.5S17 11.6 17 13.2V16.5" />
      <circle cx="8" cy="7.6" r="0.4" fill="currentColor" />
    </svg>
  )
}
function MailGlyph() {
  return (
    <svg {...ICON}>
      <rect x="3" y="5.5" width="18" height="13" rx="3" />
      <path d="M4 7.5L12 13L20 7.5" />
    </svg>
  )
}
function InstagramGlyph() {
  return (
    <svg {...ICON}>
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4.2" />
      <circle cx="16.9" cy="7.1" r="0.4" fill="currentColor" />
    </svg>
  )
}
function TikTokGlyph() {
  return (
    <svg {...ICON}>
      <path d="M13.5 3.5V15.6A4.1 4.1 0 1 1 9.4 11.5M13.5 3.5C13.7 6.4 15.9 8.6 18.8 8.8" />
    </svg>
  )
}

function Contact() {
  return (
    <span className="bl-contact">
      <a href={CONTACT.linkedin} target="_blank" rel="noreferrer" aria-label="LinkedIn" title="LinkedIn">
        <LinkedInGlyph />
      </a>
      <CopyEmail aria-label="Copy email" title="Copy email">
        {(copied) => (
          <>
            <MailGlyph />
            {copied && <b>Copied</b>}
          </>
        )}
      </CopyEmail>
      <a href={CONTACT.instagram} target="_blank" rel="noreferrer" aria-label="Instagram" title="Instagram">
        <InstagramGlyph />
      </a>
      <a href={CONTACT.tiktok} target="_blank" rel="noreferrer" aria-label="TikTok" title="TikTok">
        <TikTokGlyph />
      </a>
    </span>
  )
}

export function HeroText() {
  return (
    <>
      <div className="bl-copy">
        <h1 className="bl-name">Lauren Hsueh</h1>
        <p className="bl-intro">{README_TEXT}</p>
        {/* phones have it here, under the words; everywhere else it's in the corner */}
        <Contact />
      </div>

      <footer className="bl-foot">
        <Contact />
        <a className="bl-down" href="/work">
          <span>View projects</span>
          <svg viewBox="0 0 24 12" width="18" height="9" aria-hidden="true">
            <path
              d="M2 2 L12 10 L22 2"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </a>
        <span className="bl-foot-end" />
      </footer>
    </>
  )
}

/** Stands in while the 3D downloads. If that takes a while, it shows the name, the menu and the way to the
    work, so a slow connection never means a blank page. */
export function HeroWait({ theme, onToggleTheme }) {
  const late = useLate(4000)
  const dark = theme !== 'light'
  if (late) intro.played = true // too late for the intro: the poster just comes in behind the name
  return (
    <section
      className={`bloom is-home ${dark ? 'is-dark' : 'is-light'}${late ? ' is-settled' : ''}`}
      style={heroStyle(LOOK[theme], dark)}
    >
      <SiteNav theme={theme} onToggleTheme={onToggleTheme} />
      <HeroText />
      <div className="bl-fade" aria-hidden="true" />
    </section>
  )
}
