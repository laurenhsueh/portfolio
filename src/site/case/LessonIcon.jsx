// One small drawing per lesson in the Reflections, each about that lesson.
const ICONS = {
  // more tiles than the phone can hold
  crowded: (
    <>
      <rect x="4" y="3" width="16" height="26" rx="3" />
      <path d="M8 8h8v6H8zM8 18h8v6H8z" className="is-solid" />
      <path d="M24 8h5v6h-5M24 18h5v6h-5" />
    </>
  ),
  // two blocks standing on a wide one
  foundation: (
    <>
      <path d="M6 13h9v7H6zM17 13h9v7h-9z" />
      <path d="M3 20h26v7H3z" className="is-solid" />
      <path d="M11.5 6h9v7h-9z" />
    </>
  ),
  // the design, inside the code
  handoff: (
    <>
      <path d="m9 8-7 8 7 8M23 8l7 8-7 8" />
      <path d="M12 12h8v8h-8z" className="is-solid" />
    </>
  ),
  // the magnifying glass on one thing
  focus: (
    <>
      <circle cx="13" cy="13" r="9.5" />
      <path d="m20 20 8.5 8.5" />
      <circle cx="13" cy="13" r="3" className="is-solid" />
    </>
  ),
  // measuring before making
  measure: (
    <>
      <path d="m3 22 19-19 7 7-19 19z" className="is-solid" />
      <path d="m8 17 3 3M12 13l4 4M16 9l3 3M20 5l4 4" />
    </>
  ),
  // a parent and a kid
  people: (
    <>
      <circle cx="11" cy="8" r="4.5" />
      <path d="M3 28v-5a8 8 0 0 1 14.5-4.6" />
      <circle cx="22.5" cy="17" r="3.5" className="is-solid" />
      <path d="M16 28.5a6.5 6.5 0 0 1 13 0z" className="is-solid" />
    </>
  ),
}

export default function LessonIcon({ name }) {
  return (
    <svg className="k-icon" viewBox="0 0 32 32" width="40" height="40" aria-hidden="true">
      {ICONS[name]}
    </svg>
  )
}
