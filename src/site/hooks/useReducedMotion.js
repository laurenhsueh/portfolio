import { useEffect, useState } from 'react'

const QUERY = '(prefers-reduced-motion: reduce)'

/** The visitor asked for less motion, read once. In a component that should follow it live, use the hook. */
export const prefersReducedMotion = () => window.matchMedia?.(QUERY).matches ?? false

export function useReducedMotion() {
  const [reduced, setReduced] = useState(prefersReducedMotion)
  useEffect(() => {
    const m = window.matchMedia?.(QUERY)
    if (!m) return
    const on = () => setReduced(m.matches)
    m.addEventListener('change', on)
    return () => m.removeEventListener('change', on)
  }, [])
  return reduced
}
