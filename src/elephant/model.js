// Shared data for the Elephant app: colours, styles, ids, dates and the sample elephants.

/** elephant/[color]/surface and elephant/[color]/accent from the Figma variables */
export const COLORS = {
  tan: { surface: '#d4c7b4', accent: '#a79a88', label: 'Tan' },
  pink: { surface: '#c8a5a5', accent: '#9b7a7a', label: 'Pink' },
  mustard: { surface: '#e8cd9c', accent: '#d1a369', label: 'Mustard' },
  mint: { surface: '#a4b38e', accent: '#8b9977', label: 'Mint' },
  periwinkle: { surface: '#b4bec7', accent: '#86909a', label: 'Periwinkle' },
}
export const COLOR_KEYS = Object.keys(COLORS)
export const STYLES = ['elephant', 'gorilla', 'bear']

/** avatar colours: the illustration palette */
export const AVATAR_COLORS = ['#b48954', '#6c7b58', '#5b4d45', '#852727', '#9b7a7a', '#86909a']

export const uid = () => Math.random().toString(36).slice(2, 10)

const DAY = 864e5
export { DAY }

function startOfDay(d) {
  const x = new Date(d)
  x.setHours(0, 0, 0, 0)
  return x
}

/** "Today", "Tomorrow, 3:30 PM", "Dec 14, 2:00 PM". `allDay` dues show no time. */
export function formatDue(due, now = new Date()) {
  if (!due) return 'No due date'
  const d = new Date(due.at)
  const days = Math.round((startOfDay(d) - startOfDay(now)) / DAY)
  const time = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
  let day
  if (days === 0) day = 'Today'
  else if (days === 1) day = 'Tomorrow'
  else if (days === -1) day = 'Yesterday'
  else day = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  return due.allDay ? day : `${day}, ${time}`
}

/** due within the next day (or overdue) reads in maroon, like the mockup */
export function dueIsSoon(due, now = new Date()) {
  if (!due) return false
  return new Date(due.at) - now < 2 * DAY
}

export function finishedLabel(at, now = new Date()) {
  const days = Math.round((startOfDay(now) - startOfDay(at)) / DAY)
  if (days <= 0) return 'Finished today'
  if (days === 1) return 'Finished yesterday'
  return `Finished ${new Date(at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`
}

/** a date `days` from today at hh:mm */
function at(days, h, m = 0) {
  const d = startOfDay(Date.now() + days * DAY)
  d.setHours(h, m)
  return d.toISOString()
}

export const bite = (text, done = false) => ({ id: uid(), text, done, doneAt: done ? Date.now() : null })

export function newElephant({
  name,
  due = null,
  color = 'tan',
  style = 'elephant',
  bites = [],
  details = null,
  pinned = false,
}) {
  return {
    id: uid(),
    name,
    due,
    color,
    style,
    bites,
    details,
    pinned,
    finishedAt: null,
    archived: null, // null on the plate; 'finished' | 'removed' in the archive
    archivedAt: null,
    createdAt: Date.now(),
  }
}

export const isFinished = (e) => e.bites.length > 0 && e.bites.every((b) => b.done)

/** the first elephant: two bites already eaten, one left (from the onboarding mockups) */
export function onboardingElephant() {
  return newElephant({
    name: 'Onboarding',
    due: { at: at(0, 23, 59), allDay: true },
    color: 'tan',
    bites: [bite('Create an account', true), bite('Choose a name', true), bite('Complete your first bite')],
  })
}

/** "More elephants are on your plate": the prototype's sample elephants, dated from today */
export function sampleElephants() {
  return [
    newElephant({
      name: 'Biology Proj',
      due: { at: at(5, 10) },
      color: 'mint',
      pinned: true,
      bites: [bite('Read chapter 4', true), bite('Label the cell diagram'), bite('Write the lab summary')],
    }),
    newElephant({
      name: 'English Essay',
      due: { at: at(1, 15, 30) },
      color: 'pink',
      bites: [
        bite('Pick a thesis', true),
        bite('Outline the argument', true),
        bite('Write the intro', true),
        bite('Body paragraphs'),
        bite('Conclusion'),
        bite('Proofread and submit'),
      ],
    }),
    newElephant({
      name: 'Python Proj',
      due: { at: at(3, 14) },
      color: 'periwinkle',
      bites: [bite('Set up the repo'), bite('Write the parser'), bite('Add tests'), bite('Write the README')],
    }),
    newElephant({
      name: 'Spanish Proj',
      due: { at: at(6, 23, 59) },
      color: 'mustard',
      bites: [bite('Pick a topic'), bite('Write the script'), bite('Record the video')],
    }),
    newElephant({
      name: 'Portfolio',
      due: { at: at(9, 12) },
      color: 'tan',
      bites: [bite('Choose three projects'), bite('Write the case studies'), bite('Make the site')],
    }),
  ]
}

/** Plate order: pinned first, then by due date (no date last), then newest */
export function byDue(a, b) {
  const da = a.due ? new Date(a.due.at).getTime() : Infinity
  const db = b.due ? new Date(b.due.at).getTime() : Infinity
  return da - db || b.createdAt - a.createdAt
}
