import { useEffect, useState } from 'react'

/** Whether at least `threshold` of this element is on screen (0: any of it). Used to play and draw only what's in view. */
export function useOnScreen(ref, threshold = 0) {
  const [on, setOn] = useState(false)
  useEffect(() => {
    // an element that only touches the screen's edge counts as intersecting, with nothing of it showing
    const io = new IntersectionObserver(([e]) => setOn(e.isIntersecting && e.intersectionRatio > 0), {
      threshold: threshold || [0, 0.001],
    })
    io.observe(ref.current)
    return () => io.disconnect()
  }, [ref, threshold])
  return on
}
