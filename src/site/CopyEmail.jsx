import { useEffect, useState } from 'react'
import { CONTACT } from './content/contact'

/** Lauren's email as a button: clicking copies it, instead of opening a mail app. `children` is given true for
    two seconds after it's copied. */
export default function CopyEmail({ children, ...rest }) {
  const [copied, setCopied] = useState(0)
  useEffect(() => {
    if (!copied) return
    const id = setTimeout(() => setCopied(0), 2000)
    return () => clearTimeout(id)
  }, [copied])
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(CONTACT.email)
      setCopied((n) => n + 1)
    } catch {
      location.href = `mailto:${CONTACT.email}` // the browser won't let us copy: the old way still works
    }
  }
  return (
    <button type="button" onClick={copy} {...rest}>
      {children(copied > 0)}
      <span className="sr-only" role="status">
        {copied ? 'Email copied' : ''}
      </span>
    </button>
  )
}
