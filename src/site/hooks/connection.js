import { useEffect, useState } from 'react'

/** A phone-size screen, checked once: it gets smaller copies of the big videos and garden pictures. */
export const PHONE = matchMedia('(max-width: 600px)').matches

/** Data saver is on, or the connection is very slow (browsers that don't say count as fine). */
export function isSlow() {
  const c = navigator.connection
  return Boolean(c && (c.saveData || /2g|3g/.test(c.effectiveType)))
}

export function useOnline() {
  const [online, setOnline] = useState(navigator.onLine)
  useEffect(() => {
    const on = () => setOnline(navigator.onLine)
    addEventListener('online', on)
    addEventListener('offline', on)
    return () => {
      removeEventListener('online', on)
      removeEventListener('offline', on)
    }
  }, [])
  return online
}

/** False, then true once `ms` has gone by with the component still on the page. */
export function useLate(ms) {
  const [late, setLate] = useState(false)
  useEffect(() => {
    const id = setTimeout(() => setLate(true), ms)
    return () => clearTimeout(id)
  }, [ms])
  return late
}
