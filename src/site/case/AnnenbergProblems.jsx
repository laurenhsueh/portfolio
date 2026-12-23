import { useEffect, useRef, useState } from 'react'

const IMG = '/case-studies/annenberg-media/'

// Each note, the screenshot it points at, and where on it (% across, % down). `bow` is how far the
// arrow bends, and to which side.
const NOTES = [
  ['a', 'top', 6, 24, 'Nothing says what this column is', -0.25],
  ['b', 'top', 88, 13, 'It’s not clear if these are trending or the latest', 0.25],
  ['c', 'top', 67, 77, 'The headline and summary fonts don’t match', -0.2],
  ['d', 'other', 7, 7, 'Most desks share one row called Other', -0.3],
  ['e', 'other', 87, 90, 'Nothing explains these info buttons', 0.3],
]
const note = (id) => NOTES.find((n) => n[0] === id)[4]

/** A loose, hand-drawn arrow from a note to a point: one bent stroke and an uneven head. */
function arrow(from, to, bow) {
  const dx = to[0] - from[0]
  const dy = to[1] - from[1]
  const c1 = [from[0] + dx * 0.3 - dy * bow, from[1] + dy * 0.3 + dx * bow]
  const c2 = [from[0] + dx * 0.72 - dy * bow * 0.9, from[1] + dy * 0.72 + dx * bow * 0.9]
  const a = Math.atan2(to[1] - c2[1], to[0] - c2[0])
  const barb = (turn, len, bend) => {
    const end = [to[0] - Math.cos(a + turn) * len, to[1] - Math.sin(a + turn) * len]
    const mid = [to[0] - Math.cos(a + turn * bend) * len * 0.5, to[1] - Math.sin(a + turn * bend) * len * 0.5]
    return `M${end} Q${mid} ${to}`
  }
  return `M${from} C${c1} ${c2} ${to} ${barb(0.6, 15, 0.7)} ${barb(-0.5, 13, 1.3)}`
}

/** The old homepage in the middle, with what's wrong typed around it and arrows drawn to each spot. */
export default function Problems() {
  const box = useRef(null)
  const [paths, setPaths] = useState([])
  useEffect(() => {
    const el = box.current
    const draw = () => {
      const o = el.getBoundingClientRect()
      const at = (n) => el.querySelector(`[data-at="${n}"]`).getBoundingClientRect()
      setPaths(
        NOTES.map(([id, shot, x, y, , bow]) => {
          const n = at(id)
          const s = at(shot)
          const to = [s.left + (s.width * x) / 100 - o.left, s.top + (s.height * y) / 100 - o.top]
          const mid = n.top + n.height / 2 - o.top
          let from
          if (n.right <= s.left) from = [n.right + 6 - o.left, mid]
          else if (n.left >= s.right) from = [n.left - 6 - o.left, mid]
          else from = [n.left + n.width / 2 - o.left, (n.top < s.top ? n.bottom + 4 : n.top - 4) - o.top]
          return arrow(from, to, bow)
        }),
      )
    }
    const ro = new ResizeObserver(draw)
    ro.observe(el)
    document.fonts?.ready.then(draw)
    return () => ro.disconnect()
  }, [])
  return (
    <div className="k-fig ann-now" ref={box}>
      <p data-at="a">{note('a')}</p>
      <p data-at="b">{note('b')}</p>
      <img
        data-at="top"
        src={`${IMG}now-top.webp`}
        alt="The top of the old homepage: three columns of stories with no labels"
        width="1720"
        height="996"
      />
      <p data-at="c">{note('c')}</p>
      <p data-at="d">{note('d')}</p>
      <img
        data-at="other"
        src={`${IMG}now-other.webp`}
        alt="Lower on the old homepage: a row of stories called Other"
        width="1720"
        height="561"
      />
      <p data-at="e">{note('e')}</p>
      <svg aria-hidden="true">
        {paths.map((d, i) => (
          <g key={NOTES[i][0]}>
            <path className="is-halo" d={d} />
            <path d={d} />
          </g>
        ))}
      </svg>
    </div>
  )
}
