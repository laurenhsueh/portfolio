import { CONTACT } from './content/contact'
import CopyEmail from './CopyEmail'

/** Plain, readable contact info: no hover-only content, nothing tiny. */
export default function Footer() {
  const rows = [
    CONTACT.email && { label: 'Email', text: CONTACT.email, copy: true },
    CONTACT.linkedin && {
      label: 'LinkedIn',
      text: CONTACT.linkedin.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''),
      href: CONTACT.linkedin,
    },
    CONTACT.instagram && { label: 'Instagram', text: '@l0rjn.art', href: CONTACT.instagram },
    CONTACT.tiktok && { label: 'TikTok', text: '@l0rjn', href: CONTACT.tiktok },
  ].filter(Boolean)

  return (
    <footer className="site-footer">
      <div className="footer-inner" data-reveal>
        <p className="footer-name">Lauren Hsueh</p>
        <dl className="footer-contacts">
          {rows.map((r) => (
            <div key={r.label} className="footer-row">
              <dt>{r.label}</dt>
              <dd>
                {r.copy ? (
                  <CopyEmail title="Copy email">{(copied) => (copied ? 'Copied' : r.text)}</CopyEmail>
                ) : (
                  <a href={r.href} target="_blank" rel="noopener noreferrer">
                    {r.text}
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                )}
              </dd>
            </div>
          ))}
        </dl>
        {/* phones: the menu is a long way up */}
        <a className="footer-back" href="/work">
          Back to work
        </a>
      </div>
    </footer>
  )
}
