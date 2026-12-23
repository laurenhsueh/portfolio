import { useEffect } from 'react'

/** Makes the work harder to save: no right-click menu and no dragging off pictures and videos. Links keep
    their menu, so a project can still be opened in a new tab. (tokens.css does the same for long presses.) */
export function useImageGuard() {
  useEffect(() => {
    const guard = (e) => {
      if (e.target.closest?.('img, video, canvas') && !e.target.closest('a')) e.preventDefault()
    }
    const drag = (e) => e.target.closest?.('img, video') && e.preventDefault()
    addEventListener('contextmenu', guard)
    addEventListener('dragstart', drag)
    return () => {
      removeEventListener('contextmenu', guard)
      removeEventListener('dragstart', drag)
    }
  }, [])
}
