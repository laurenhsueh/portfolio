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

/** The tasks already on the home page when the app opens inside the case study */
export function sampleTasks() {
  const due = (days, hour) => {
    const d = new Date(Date.now() + days * DAY)
    d.setHours(hour, 0, 0, 0)
    return { at: d.toISOString(), allDay: false }
  }
  const steps = (done, ...left) => [...done.map((t) => bite(t, true)), ...left.map((t) => bite(t))]
  return [
    newElephant({
      name: 'English essay',
      due: due(1, 15),
      color: 'mustard',
      pinned: true,
      bites: steps(
        ['Find quotes', 'Write the thesis'],
        'Draft body paragraph 1',
        'Draft body paragraph 2',
        'Conclusion',
      ),
    }),
    newElephant({
      name: 'Python project',
      due: due(4, 14),
      color: 'periwinkle',
      bites: steps(['Pick a dataset'], 'Clean the data', 'Make two charts', 'Write the summary'),
    }),
    newElephant({
      name: 'Biology poster',
      due: due(7, 10),
      color: 'mint',
      bites: steps([], 'Choose a topic', 'Find 3 sources', 'Sketch the layout'),
    }),
    newElephant({
      name: 'Spanish presentation',
      due: due(9, 12),
      color: 'pink',
      bites: steps([], 'Write the script', 'Make the slides', 'Practice out loud'),
    }),
  ]
}

export const isFinished = (e) => e.bites.length > 0 && e.bites.every((b) => b.done)

/** Plate order: pinned first, then by due date (no date last), then newest */
export function byDue(a, b) {
  const da = a.due ? new Date(a.due.at).getTime() : Infinity
  const db = b.due ? new Date(b.due.at).getTime() : Infinity
  return da - db || b.createdAt - a.createdAt
}
