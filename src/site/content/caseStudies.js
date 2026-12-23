import { lazy } from 'react'

// Case study pages by id: '/work/<id>' opens one. Each is laid out by hand in ../case.
// Adding one: write the page, add it here, add its `href` in projects.js and its preview in pages.js.
export const CASE_STUDIES = {
  huddle: lazy(() => import('../case/Huddle')),
  qwesty: lazy(() => import('../case/Qwesty')),
  annenberg: lazy(() => import('../case/Annenberg')),
  beatmap: lazy(() => import('../case/BeatMap')),
  'record-player-lamp': lazy(() => import('../case/RecordPlayerLamp')),
  elephant: lazy(() => import('../case/Elephant')),
}
