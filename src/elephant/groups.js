// Study groups with simulated friends. There is no server: friends' bite counts come from a
// steady per-person rate since they joined, so they keep moving while you're away, and
// "joining" happens on a timer after you share the invite link.
import { AVATAR_COLORS, DAY, uid } from './model'

const FRIEND_NAMES = ['Timmy', 'Rachel', 'John', 'Sally', 'Priya', 'Marcus', 'Jun', 'Ava']

const slug = (s) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'group'

export const inviteLink = (g) => `laurenhsueh.com/elephant/g/${slug(g.name)}`

function friend(name, i, joinAt, rate) {
  return {
    id: uid(),
    name,
    color: AVATAR_COLORS[(i % (AVATAR_COLORS.length - 1)) + 1] /* [0] is yours */,
    joinAt,
    rate,
    bonus: 0,
  }
}

export function newGroup({ name, goal, color, style, per = 'week' }) {
  return { id: uid(), name, goal, per, color, style, weekStart: Date.now(), members: [], nudges: [], invited: false }
}

/** friends who'll join after you share: first one quickly so the board comes alive */
export function scheduleJoins(group, now = Date.now()) {
  const delays = [4e3, 15e3, 40e3, 90e3]
  const taken = new Set(group.members.map((m) => m.name))
  const names = FRIEND_NAMES.filter((n) => !taken.has(n)).slice(0, delays.length)
  const rate = () => +(1 + Math.random() * 2.2).toFixed(2) // bites a day
  return names.map((n, i) => friend(n, i, now + delays[i], rate()))
}

/** "Join with a link": an existing group, four days into its week */
export function joinedGroup(code, now = Date.now()) {
  const name =
    code
      .replace(/^.*\/g\//, '')
      .replace(/[-_]+/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase())
      .trim() || 'Study Buddies'
  const weekStart = now - 4 * DAY
  const g = { ...newGroup({ name, goal: 40, color: 'periwinkle', style: 'bear' }), weekStart, invited: true }
  g.members = [
    friend('Timmy', 1, weekStart, 2.5),
    friend('Rachel', 2, weekStart, 1.8),
    friend('John', 3, weekStart, 1.25),
    friend('Sally', 4, weekStart, 0.3),
  ]
  return g
}

export function memberBites(m, group, now = Date.now()) {
  if (now < m.joinAt) return 0
  const from = Math.max(group.weekStart, m.joinAt)
  const end = Math.min(now, group.weekStart + 7 * DAY)
  return Math.max(0, Math.floor((m.rate * (end - from)) / DAY) + (m.bonus || 0))
}

export function yourBites(eaten, group, now = Date.now()) {
  const end = group.weekStart + 7 * DAY
  return eaten.filter((e) => e.at >= group.weekStart && e.at < end && e.at <= now).length
}

/** everyone in the group, ranked; you're always in it */
export function board(group, eaten, now = Date.now()) {
  const you = { id: 'you', name: 'You', you: true, color: AVATAR_COLORS[0], bites: yourBites(eaten, group, now) }
  const others = group.members.filter((m) => now >= m.joinAt).map((m) => ({ ...m, bites: memberBites(m, group, now) }))
  return [you, ...others].sort((a, b) => b.bites - a.bites || (a.you ? -1 : b.you ? 1 : 0))
}

export function weekInfo(group, eaten, now = Date.now()) {
  const rows = board(group, eaten, now)
  const total = rows.reduce((s, r) => s + r.bites, 0)
  const end = group.weekStart + 7 * DAY
  const daysLeft = Math.max(0, Math.ceil((end - now) / DAY))
  return { rows, total, daysLeft, over: now >= end, hit: total >= group.goal }
}

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

/** "Tuesday carried the week. Timmy ate the most, with 12. Lauren was runner up." */
export function recapLine(group, eaten, userName, now = Date.now()) {
  const { rows } = weekInfo(group, eaten, now)
  const counts = Array(7).fill(0)
  eaten.filter((e) => e.at >= group.weekStart).forEach((e) => counts[new Date(e.at).getDay()]++)
  const best = counts.some(Boolean)
    ? DAYS[counts.indexOf(Math.max(...counts))]
    : DAYS[new Date(group.weekStart + DAY).getDay()]
  const nameOf = (r) => (r.you ? userName || 'You' : r.name)
  const [first, second] = rows
  let s = `${best} carried the week.`
  if (first) s += ` ${nameOf(first)} ate the most, with ${first.bites}.`
  if (second) s += ` ${nameOf(second)} was runner up.`
  return s
}

export function weekLabel(group) {
  return `Week of ${new Date(group.weekStart).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`
}
