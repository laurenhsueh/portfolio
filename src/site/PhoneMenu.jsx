import { useEffect, useRef } from 'react'
import CopyEmail from './CopyEmail'
import { CONTACT } from './content/contact'

/** The menu on phones: a button in the header's pill that opens the whole screen. */
export default function PhoneMenu({ here, theme }) {
  const box = useRef(null)
  const close = () => box.current.close()
  // the button's outline is for people using a keyboard, not a finger (nav.css)
  useEffect(() => {
    const root = document.documentElement
    const key = () => root.classList.add('by-key')
    const touch = () => root.classList.remove('by-key')
    addEventListener('keydown', key)
    addEventListener('pointerdown', touch)
    return () => {
      removeEventListener('keydown', key)
      removeEventListener('pointerdown', touch)
    }
  }, [])
  // turned sideways into the wide layout, the menu is back in the header
  useEffect(() => {
    const wide = matchMedia('(min-width: 701px)')
    const on = () => wide.matches && box.current?.close()
    wide.addEventListener('change', on)
    return () => wide.removeEventListener('change', on)
  }, [])
  return (
    <>
      <button
        type="button"
        className="snav-burger"
        aria-label="Menu"
        aria-haspopup="dialog"
        onClick={() => box.current.showModal()}
      >
        <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
          <path
            d="M4 6.5h16M4 12h16M4 17.5h16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
          />
        </svg>
      </button>
      <dialog ref={box} className={`pmenu is-${theme}`} aria-label="Menu">
        <button type="button" className="pmenu-close" aria-label="Close menu" onClick={close}>
          <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
            <path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
          </svg>
        </button>
        <nav aria-label="Main">
          {[
            ['/work', 'Work'],
            ['/garden', 'Garden'],
            ['/about', 'About'],
          ].map(([href, name]) => (
            <a key={href} href={href} aria-current={here(href)} onClick={close}>
              {name}
            </a>
          ))}
        </nav>
        <div className="pmenu-contact">
          <CopyEmail>{(copied) => (copied ? 'Copied' : CONTACT.email)}</CopyEmail>
          {[
            ['LinkedIn', CONTACT.linkedin],
            ['Instagram', CONTACT.instagram],
            ['TikTok', CONTACT.tiktok],
          ].map(([name, href]) => (
            <a key={name} href={href} target="_blank" rel="noopener noreferrer">
              {name}
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          ))}
        </div>
      </dialog>
    </>
  )
}
